import { hitHeadline, strips, type StripHandle } from './bus'
import { DURATION, IMPACT, restPose, type Anim, type ClipName, type Pose } from './types'

// Decides where the rooster is and what it is doing. It knows nothing about how the
// rooster is drawn: the live 3D rig and the sprite player both read `pose`.
//
// Two places to be:
//   stage   in the hero. Positions are relative to the hero panel, so it scrolls with it.
//   page    beside the visitor for the rest of the page. Positions are viewport pixels.
//
// Behaviour is written as small generator scripts. Each `yield` waits one frame, and
// starting a new script drops the old one, so anything can be interrupted at once.

type Script = Generator<void, void, void>
type Side = 1 | -1 // 1 is the right edge of the window, -1 the left

const FACE_SIDE = 1.2 // yaw while running sideways
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt))

export class RoosterBrain
{
    readonly pose: Pose = restPose()

    private anim: Anim = { loop: () => {}, once: () => {} }
    private hasAnim = false
    private place: 'stage' | 'page' = 'stage'
    private script: Script | null = null
    private dt = 0

    // Stage position: x from the panel's left edge, depth 0 (front) to 1 (back).
    private sx = -9999
    private depth = 0
    private stage = { left: 0, top: 0, width: 1, height: 1 }

    // Page position.
    private side: Side = 1
    private px = 0
    private py = 0
    private ph = 100
    private tuck = 0 // 0 stands clear of the edge, 1 mostly hidden behind it
    private tuckTarget = 0
    private lag = 0 // vertical trail behind a fast scroll
    private busy = false

    private yawTarget = 0
    private pointer = { x: 0, y: 0, seen: false }
    private scrollY = 0
    private velocity = 0
    private movedAt = 0
    private time = 0
    private nextCheck = 0
    private nextSwap = 9
    private greeted = new Set<Element>()

    constructor(private panel: HTMLElement, private compact: boolean) {}

    setAnim(anim: Anim)
    {
        this.anim = anim
        this.hasAnim = true
        this.place = this.scrolledAway() ? 'page' : 'stage'
        this.scrollY = window.scrollY
        this.run(this.place === 'page' ? this.arrive() : this.compact ? this.opening(0) : this.opening(-1))
    }

    setPointer(x: number, y: number)
    {
        this.pointer = { x, y, seen: true }
    }

    /** On phones the companion is drawn above the nav pill, because it can sit in it. */
    get overNav()
    {
        return this.compact && this.place === 'page' && !this.leaving
    }

    hits(x: number, y: number)
    {
        const p = this.pose
        return p.visible && Math.abs(x - p.x) < p.height * 0.4 && y < p.y && y > p.y - p.height
    }

    /** A click on the rooster earns a karate move. Returns true when it was hit. */
    poke(x: number, y: number)
    {
        if(!this.hits(x, y) || this.busy)
            return false
        const clips: ClipName[] = ['Karate_Chop', 'Karate_Kick', 'Karate_Punch']
        const clip = clips[Math.floor(Math.random() * clips.length)]
        this.run(this.place === 'stage' ? this.chain(this.play(clip), this.show()) : this.chain(this.perform(clip), this.companion()))
        return true
    }

    // ---------------------------------------------------------------- frame

    update(dt: number)
    {
        if(!this.hasAnim)
            return
        this.dt = dt
        this.time += dt
        const rect = this.panel.getBoundingClientRect()
        this.stage = { left: rect.left, top: rect.top, width: rect.width, height: rect.height }

        const y = window.scrollY
        this.velocity = damp(this.velocity, (y - this.scrollY) / Math.max(dt, 0.001), 12, dt)
        if(Math.abs(y - this.scrollY) > 0.5)
            this.movedAt = this.time
        this.scrollY = y

        const away = this.scrolledAway()
        if(this.place === 'stage' && away && !this.leaving)
            this.run(this.exit())
        else if(this.place === 'page' && !away && !this.leaving)
            this.run(this.comeHome())

        if(this.script?.next().done)
            this.script = null

        this.write()
    }

    private leaving = false

    private run(script: Script)
    {
        this.script = script
        this.busy = false
        this.pose.hop = 0
    }

    private *chain(...scripts: Script[]): Script
    {
        for(const script of scripts)
            yield* script
    }

    private scrolledAway()
    {
        return window.scrollY > (this.place === 'stage' ? 60 : 20)
    }

    private write()
    {
        const p = this.pose
        const dt = this.dt
        if(this.place === 'stage')
        {
            const base = this.stageHeight()
            const back = this.depth > 0.5 ? 'back' : 'front'
            if(this.panel.dataset.rooster !== back)
                this.panel.dataset.rooster = back
            p.height = base * (1 - this.depth * 0.3)
            p.x = this.stage.left + this.sx
            p.y = this.stage.top + this.stage.height - this.floor() - this.depth * base * 0.34
            p.roundel = damp(p.roundel, 0, 14, dt)
        }
        else
        {
            p.height = this.ph
            p.x = this.px
            p.y = this.py + this.lag
        }
        p.visible = true
        p.yaw = damp(p.yaw, this.yawTarget, 13, dt)

        // The head follows the pointer while the rooster faces the viewer.
        let headYaw = 0
        let headPitch = 0
        if(this.pointer.seen && Math.abs(this.yawTarget) < 0.7 && !this.busy)
        {
            headYaw = clamp((this.pointer.x - p.x) / 700, -0.6, 0.6)
            headPitch = clamp((this.pointer.y - (p.y - p.height * 0.75)) / 1600, -0.18, 0.25)
        }
        p.headYaw = damp(p.headYaw, headYaw, 7, dt)
        p.headPitch = damp(p.headPitch, headPitch, 7, dt)
    }

    // ---------------------------------------------------------------- stage

    /** The space between the headline and the nav decides how big the rooster can be. */
    private stageHeight()
    {
        const headline = this.panel.querySelector('[data-headline]')?.getBoundingClientRect()
        const note = this.panel.querySelector('[data-hero-note]')?.getBoundingClientRect()
        const top = headline ? Math.max(headline.bottom, note?.bottom ?? 0) - this.stage.top : this.stage.height * 0.4
        const free = this.stage.height - this.floor() - top
        return clamp(free * 0.88, 120, this.compact ? this.stage.width * 0.96 : 620)
    }

    private floor()
    {
        return this.compact ? 108 : 104
    }

    private face(yaw: number, mirror?: boolean)
    {
        this.yawTarget = yaw
        if(mirror !== undefined)
            this.pose.mirror = mirror
    }

    private *wait(seconds: number): Script
    {
        for(let t = 0; t < seconds; t += this.dt)
            yield
    }

    private *play(clip: ClipName, speed = 1): Script
    {
        this.anim.once(clip, speed)
        yield* this.wait(DURATION[clip] / speed)
        this.anim.loop('Idle')
    }

    /** A bow from the side, so the head stays in view. */
    private *bow(): Script
    {
        this.face((this.place === 'page' && this.side === 1 && !this.compact ? -1 : 1) * 0.95)
        yield* this.wait(0.2)
        yield* this.perform('Karate_Bow')
    }

    private *greet(): Script
    {
        this.face(0)
        yield* this.wait(0.15)
        yield* this.perform('Wave')
    }

    /** Like play, but beside the page it stops the moment text scrolls under the rooster. */
    private *perform(clip: ClipName): Script
    {
        this.anim.once(clip)
        for(let t = 0; t < DURATION[clip]; t += this.dt)
        {
            if(this.place === 'page' && this.time > this.nextCheck)
            {
                this.nextCheck = this.time + 0.1
                if(this.textNear())
                    break
            }
            yield
        }
        this.anim.loop('Idle')
    }

    private *stageRun(x: number, depth: number, speed = 1): Script
    {
        const fromX = this.sx
        const fromDepth = this.depth
        const size = this.stageHeight()
        const distance = Math.hypot(x - fromX, (depth - fromDepth) * size * 0.8)
        const seconds = Math.max(distance / (size * 2.1 * speed), 0.12)
        this.face(Math.sign(x - fromX || 1) * FACE_SIDE)
        this.anim.loop('Run', 1.05 * speed)
        for(let t = 0; t < seconds; t += this.dt)
        {
            const k = t / seconds
            this.sx = lerp(fromX, x, k)
            this.depth = lerp(fromDepth, depth, easeInOut(k))
            yield
        }
        this.sx = x
        this.depth = depth
    }

    private *settle(yaw = 0): Script
    {
        this.anim.loop('Idle')
        this.face(yaw)
        yield* this.wait(0.35)
    }

    /** Runs in from a side, or starts in the middle where the phone poster stands. */
    private *opening(from: Side | 0): Script
    {
        const size = this.stageHeight()
        this.pose.roundel = 0
        this.sx = from === -1 ? -size : this.stage.width + size
        this.depth = 0
        if(from === 0)
            this.sx = this.stage.width * 0.5
        else
            yield* this.stageRun(this.stage.width * 0.5, 0, 1.1)
        yield* this.settle(0)
        yield* this.play('Wave')
        yield* this.show()
    }

    /** The loop in the hero: laps around the set, hits on the headline, a bow. */
    private *show(): Script
    {
        for(let round = 0; ; round++)
        {
            yield* this.settle(0)
            yield* this.wait(round === 0 ? 0.6 : 1.6)
            yield* this.hitWord(round)
            yield* this.settle(0)
            yield* this.wait(1.4)
            yield* this.lap(round % 2 ? 1 : -1)
            yield* this.settle(0.2)
            yield* round % 2 ? this.bow() : this.play('Karate_Kick')
        }
    }

    /** Once around the whole set: out past the props, back across behind them, and in again. */
    private *lap(direction: Side): Script
    {
        const out = this.stageHeight() * 0.6
        const near = direction === 1 ? this.stage.width + out : -out
        const far = direction === 1 ? -out : this.stage.width + out
        yield* this.stageRun(near, 0)
        this.depth = 1 // out of sight, so the props can swap to the front
        yield* this.stageRun(far, 1, 0.9)
        this.depth = 0
        yield* this.stageRun(this.stage.width * 0.5, 0)
    }

    /** Runs under a word of the headline, jumps, and knocks it. */
    private *hitWord(round: number): Script
    {
        const words = [...this.panel.querySelectorAll<HTMLElement>('[data-headline-word]')]
        if(!words.length)
            return
        // Only the last line can be reached from below.
        const bottom = Math.max(...words.map((word) => word.getBoundingClientRect().bottom))
        const reachable = words.filter((word) => word.getBoundingClientRect().bottom > bottom - 12)
        const target = reachable[(reachable.length - 1 + round) % reachable.length]
        const rect = target.getBoundingClientRect()
        const margin = Math.min(this.stageHeight() * 0.42, this.stage.width / 2)
        const x = clamp(rect.left + rect.width / 2 - this.stage.left, margin, this.stage.width - margin)

        yield* this.stageRun(x, 0)
        yield* this.settle(0)
        this.busy = true
        this.face(0.25)
        const clip = round % 2 ? 'Karate_Punch' : 'Karate_Chop'
        const speed = 1.15
        this.anim.once(clip, speed)
        const impact = IMPACT[clip] / speed
        const gap = this.pose.y - this.pose.height - target.getBoundingClientRect().bottom
        const hop = clamp(gap + this.pose.height * 0.05, this.pose.height * 0.12, this.pose.height * 0.5)
        const airtime = 0.26
        let landed = false
        for(let t = 0; t < DURATION[clip] / speed; t += this.dt)
        {
            const k = (t - (impact - airtime)) / (airtime * 2)
            this.pose.hop = k > 0 && k < 1 ? hop * 4 * k * (1 - k) : 0
            if(!landed && t >= impact)
            {
                landed = true
                hitHeadline(words.indexOf(target))
            }
            yield
        }
        this.pose.hop = 0
        this.busy = false
    }

    // ---------------------------------------------------------------- between the two

    /** First scroll: straight off the nearest edge, then back as a companion. */
    private *exit(): Script
    {
        this.leaving = true
        const size = this.stageHeight()
        const right = this.sx >= this.stage.width / 2
        // A startled jump, then off.
        this.face((right ? 1 : -1) * FACE_SIDE)
        this.anim.loop('Run', 1.6)
        for(let t = 0; t < 0.24; t += this.dt)
        {
            const k = t / 0.24
            this.pose.hop = size * 0.9 * k * (1 - k)
            yield
        }
        this.pose.hop = 0
        yield* this.stageRun(right ? this.stage.width + size : -size, this.depth, 2.6)
        this.side = 1
        this.place = 'page'
        this.leaving = false
        yield* this.arrive()
    }

    private *comeHome(): Script
    {
        this.leaving = true
        yield* this.pageRun(this.side === 1 ? window.innerWidth + this.ph : -this.ph, this.py, 0.3)
        this.leaving = false
        this.place = 'stage'
        yield* this.opening(this.side)
    }

    // ---------------------------------------------------------------- page

    /** As tall as the free lane beside the text allows. The lane is --lane in globals.css. */
    private companionSize()
    {
        const w = window.innerWidth
        const lane = w >= 1440 ? 230 + (w - 1440) / 2 : 174
        return Math.min(clamp(window.innerHeight * 0.21, 130, 210), lane / 1.34)
    }

    private home()
    {
        const w = window.innerWidth
        const h = window.innerHeight
        if(this.compact)
        {
            // On phones it stands on the nav pill. When text comes near, it hops down into
            // the pill and becomes the logo, so it is always in view and covers nothing new.
            const pill = document.querySelector('nav[data-nav] [data-nav-pill]')?.getBoundingClientRect()
            const top = pill?.top ?? h - 76
            const bottom = pill?.bottom ?? h - 16
            const left = pill?.left ?? 20
            const height = lerp(w < 768 ? 84 : 104, 62, this.tuck)
            return { x: lerp(left + height * 0.55, left + 30, this.tuck), y: lerp(top + 5, bottom - 6, this.tuck), height }
        }
        const height = this.companionSize()
        // When tucked, only a wing and half a pair of sunglasses show.
        const inset = lerp(height * 0.7, height * 0.05, this.tuck)
        return { x: this.side === 1 ? w - inset : inset, y: h - 34, height }
    }

    private *arrive(): Script
    {
        this.tuck = this.tuckTarget = 0
        const home = this.home()
        this.ph = home.height
        this.lag = 0
        this.py = this.compact ? home.y + 90 : home.y
        this.px = this.compact ? home.x : (this.side === 1 ? window.innerWidth + home.height : -home.height)
        this.pose.roundel = this.compact ? 0 : 1
        yield* this.pageRun(home.x, home.y, 0.45)
        yield* this.companion()
    }

    private *pageRun(x: number, y: number, seconds: number): Script
    {
        const fromX = this.px
        const fromY = this.py
        if(Math.abs(x - fromX) > 8)
            this.face(Math.sign(x - fromX) * FACE_SIDE)
        this.anim.loop('Run', 1.25)
        for(let t = 0; t < seconds; t += this.dt)
        {
            const k = easeOut(t / seconds)
            this.px = lerp(fromX, x, k)
            this.py = lerp(fromY, y, k)
            yield
        }
        this.px = x
        this.py = y
    }

    /** Keeps the visitor company: runs while the page moves, ducks when text is near. */
    private *companion(): Script
    {
        let running = false
        this.busy = false
        for(;;)
        {
            const dt = this.dt
            const moving = this.time - this.movedAt < 0.16
            if(moving !== running)
            {
                running = moving
                this.anim.loop(running ? 'Run' : 'Idle', running ? 1.15 : 1)
            }
            const lean = this.compact ? 0.45 : -this.side * 0.45
            this.face(running ? lean * 1.5 : lean, this.side === 1 && !this.compact)

            if(this.time > this.nextCheck)
            {
                this.nextCheck = this.time + 0.1
                this.tuckTarget = this.textNear() ? 1 : 0
            }
            this.tuck = damp(this.tuck, this.tuckTarget, 11, dt)
            this.lag = damp(this.lag, this.compact ? 0 : clamp(-this.velocity * 0.05, -120, 26), 7, dt)
            const home = this.home()
            this.ph = home.height
            this.px = damp(this.px, home.x, 14, dt)
            this.py = damp(this.py, home.y, 14, dt)
            this.pose.roundel = this.compact ? this.tuck * 0.64 : damp(this.pose.roundel, 1, 10, dt)
            yield

            // Text on this side: run back to the free side.
            if(!this.compact && this.side === -1 && (this.tuckTarget === 1 || this.time > this.nextSwap))
            {
                this.nextSwap = this.time + 14
                yield* this.swapSides()
                running = false
                continue
            }
            if(moving)
                continue
            const strip = this.stripToKick()
            if(strip)
            {
                yield* this.kickStrip(strip)
                running = false
                continue
            }
            const cue = this.cue()
            if(cue && this.tuckTarget === 0)
            {
                this.greeted.add(cue.el)
                yield* cue.clip === 'Karate_Bow' ? this.bow() : this.greet()
                running = false
                continue
            }
            if(!this.compact && this.time > this.nextSwap && this.tuckTarget === 0 && this.lowerBandClear())
            {
                this.nextSwap = this.time + 3.5
                yield* this.swapSides()
                running = false
            }
        }
    }

    /** Runs over to a media strip, kicks it along and runs back. */
    private *kickStrip(strip: StripHandle): Script
    {
        strip.lastKick = this.time
        this.busy = true
        const speed = 1.7
        const rect = () => strip.el.getBoundingClientRect()
        const reach = this.compact ? this.ph * 0.7 : this.ph * 1.15
        const spotX = this.side === 1 && !this.compact ? window.innerWidth - reach : reach
        const spotY = () => rect().top + Math.min(rect().height, this.compact ? 300 : 360) - 14
        const size = this.compact ? 110 : this.ph
        this.lag = 0

        yield* this.pageRun(spotX, spotY(), 0.26)
        this.ph = size
        this.pose.roundel = this.compact ? 0 : 1
        const toLeft = this.side === 1 && !this.compact
        this.face(toLeft ? -0.95 : 0.95, toLeft)
        this.anim.once('Karate_Kick', speed)
        const impact = IMPACT.Karate_Kick / speed
        let landed = false
        for(let t = 0; t < 0.86; t += this.dt)
        {
            this.px = spotX
            this.py = spotY()
            if(!landed && t >= impact)
            {
                landed = true
                strip.boost(toLeft || this.compact ? 1 : -1)
            }
            yield
        }
        const home = this.home()
        yield* this.pageRun(home.x, home.y, 0.26)
        this.busy = false
        this.anim.loop('Idle')
    }

    private *swapSides(): Script
    {
        this.busy = true
        this.side = this.side === 1 ? -1 : 1
        const home = this.home()
        yield* this.pageRun(home.x, home.y, 0.95)
        this.busy = false
        this.anim.loop('Idle')
    }

    // ---------------------------------------------------------------- what is on screen

    private stripToKick()
    {
        const h = window.innerHeight
        for(const strip of strips)
        {
            if(this.time - strip.lastKick < 25)
                continue
            const rect = strip.el.getBoundingClientRect()
            const middle = rect.top + rect.height / 2
            if(rect.top > 0 && middle > h * 0.25 && middle < h * 0.68 && !strip.el.matches(':hover, :focus-within'))
                return strip
        }
        return null
    }

    private cue()
    {
        for(const el of document.querySelectorAll<HTMLElement>('[data-rooster-cue]'))
        {
            if(this.greeted.has(el))
                continue
            const rect = el.getBoundingClientRect()
            if(rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.4)
                return { el, clip: (el.dataset.roosterCue === 'bow' ? 'Karate_Bow' : 'Wave') as ClipName }
        }
        return null
    }

    /** Is there text or a button where the rooster stands when it is not tucked? */
    private textNear()
    {
        const w = window.innerWidth
        const h = window.innerHeight
        if(this.compact)
        {
            const pill = document.querySelector('nav[data-nav] [data-nav-pill]')?.getBoundingClientRect()
            return pill ? textIn(pill.left, pill.top - 92, pill.left + 100, pill.top) : false
        }
        const size = this.companionSize()
        const reach = size * 1.28
        return this.side === 1
            ? textIn(w - reach, h - 34 - size * 1.14, w, h)
            : textIn(0, h - 34 - size * 1.14, reach, h)
    }

    private lowerBandClear()
    {
        return !textIn(0, window.innerHeight - 220, window.innerWidth, window.innerHeight)
    }
}

const TEXT = 'main h2, main h3, main p, main li, main dt, main dd, main a, main button, footer h2, footer p, footer a, footer span'

/** True when a line of text or a button falls inside the box (viewport pixels). */
function textIn(left: number, top: number, right: number, bottom: number)
{
    const range = document.createRange()
    for(const el of document.querySelectorAll<HTMLElement>(TEXT))
    {
        const box = el.getBoundingClientRect()
        if(box.width === 0 || box.bottom < top || box.top > bottom || box.right < left || box.left > right)
            continue
        if(el.tagName === 'BUTTON')
            return true
        if(!el.textContent?.trim())
            continue
        range.selectNodeContents(el)
        for(const line of range.getClientRects())
        {
            // Skip boxes that are images or whole blocks and not lines of text.
            if(line.height > 110 || line.width < 2)
                continue
            if(line.bottom > top && line.top < bottom && line.right > left && line.left < right)
                return true
        }
    }
    return false
}
