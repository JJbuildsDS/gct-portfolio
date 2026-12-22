/**
 * Decides what the rooster does as it follows the visitor down the page.
 *
 * While the page scrolls it runs along the bottom of the screen, side to
 * side, in step with the scroll. When the scroll stops it carries on to the
 * nearest edge, so it never stands in the middle of something being read.
 * There it may kick the image strip in view, wave or throw a karate move,
 * and then tuck itself half off screen and peek in. It hops over the nav.
 *
 * This file only works out numbers. Follower.tsx draws them, with the live
 * model on desktops or a sprite sheet on phones.
 */
import { leap, scrollState } from '@/lib/stage'
import type { RoosterClip } from './Rooster'

export interface FollowerFrame
{
    visible: boolean
    /** centre of the rooster, px from the left of the window */
    x: number
    /** height of the feet above the bottom of the window, px */
    lift: number
    clip: RoosterClip
    /** seconds into the clip */
    time: number
    /** where it faces: 1 right, -1 left, 0 the viewer */
    facing: number
    /** draw it flipped left to right (used to peek in from the right edge) */
    mirror: boolean
    speed: number
}

export interface FollowerWorld
{
    width: number
    height: number
    /** size of the square the rooster is drawn in, px */
    size: number
    nav: { centre: number, halfWidth: number, top: number }
    durations: Partial<Record<RoosterClip, number>>
    /** an image strip on screen that has not been kicked yet */
    findStrip: () => HTMLElement | null
}

type Mode = 'hidden' | 'leaping' | 'entering' | 'following' | 'resting' | 'acting' | 'tucking' | 'peeking' | 'leaving'

const MAX_SPEED = 1500
const ACTIONS: RoosterClip[] = ['Wave', 'Karate_Chop', 'Karate_Punch', 'Karate_Bow']

export class FollowerBrain
{
    frame: FollowerFrame = { visible: false, x: -400, lift: 0, clip: 'Run', time: 0, facing: 1, mirror: false, speed: 0 }

    private mode: Mode = 'hidden'
    private modeTime = 0
    private still = 0
    private stride = 0
    private lag = 0
    private side: -1 | 1 = -1
    private action: RoosterClip = 'Wave'
    private actionCount = 0
    private strip: HTMLElement | null = null
    private kicked = false
    private jump = { x: 0, lift: 0, to: 0 }

    private go(mode: Mode)
    {
        this.mode = mode
        this.modeTime = 0
    }

    /** Which point across the screen the scroll position asks for, 0 left to 1 right. */
    private across(world: FollowerWorld): number
    {
        const p = scrollState.y / (world.height * 1.15)
        const wrapped = ((p % 2) + 2) % 2
        return 1 - Math.abs(wrapped - 1)
    }

    private runTo(target: number, dt: number, world: FollowerWorld, maxSpeed = MAX_SPEED): boolean
    {
        const f = this.frame
        const dx = target - f.x
        const speed = Math.min(Math.abs(dx) * 7 + 40, maxSpeed)
        const step = Math.min(speed * dt, Math.abs(dx))
        f.x += Math.sign(dx) * step
        f.speed = step / Math.max(dt, 0.001)
        if (Math.abs(dx) > 6)
        {
            f.clip = 'Run'
            f.facing = Math.sign(dx)
            f.mirror = false
            const cycle = world.durations.Run ?? 0.6
            // legs keep a minimum pace so short moves still read as steps
            this.stride += Math.max(step / (world.size * 0.95), dt * 1.1) * cycle
            f.time = this.stride
            return false
        }
        f.x = target
        f.speed = 0
        return true
    }

    update(dt: number, exited: boolean, world: FollowerWorld): FollowerFrame
    {
        const f = this.frame
        const { width, size, nav } = world
        // close to the side, so it stands in the page margin and not on the text
        const edge = size * 0.24
        const left = edge
        const right = width - edge
        const edgeX = () => (this.side < 0 ? left : right)
        const atEnd = scrollState.limit - scrollState.y < 60
        const moving = Math.abs(scrollState.velocity) > 45
        this.still = moving ? 0 : this.still + dt
        this.modeTime += dt

        if (!exited && this.mode !== 'hidden' && this.mode !== 'leaving')
            this.go('leaving')

        switch (this.mode)
        {
            case 'hidden':
                f.visible = false
                if (!exited)
                {
                    this.modeTime = 0
                    break
                }
                if (leap.from)
                {
                    // Out of the filmed set in one jump, towards the nearer side of the nav.
                    const { x, y } = leap.from
                    leap.from = null
                    this.side = x < width / 2 ? -1 : 1
                    this.jump = { x, lift: Math.max(world.height - y, 0), to: this.side < 0 ? left : right }
                    f.x = x
                    f.lift = this.jump.lift
                    f.visible = true
                    this.go('leaping')
                    return f
                }
                // Let the hero rooster clear the set first.
                if (this.modeTime > 0.78)
                {
                    f.x = -size
                    f.visible = true
                    this.go('entering')
                }
                break

            case 'leaping':
            {
                const p = Math.min(this.modeTime / 0.75, 1)
                f.x = this.jump.x + (this.jump.to - this.jump.x) * p
                f.lift = this.jump.lift * (1 - p * p) + Math.sin(p * Math.PI) * world.size * 0.9
                f.clip = 'Run'
                f.facing = this.side
                f.mirror = false
                f.speed = 0
                this.stride += dt * 1.8
                f.time = this.stride
                if (p >= 1)
                    this.go('following')
                return f
            }

            case 'entering':
            case 'following':
            {
                const p = this.across(world)
                if (this.still > 0.16)
                {
                    this.side = atEnd ? 1 : p < 0.5 ? -1 : 1
                    if (this.runTo(edgeX(), dt, world))
                        this.go('resting')
                }
                else
                {
                    this.runTo(left + (right - left) * p, dt, world)
                }
                break
            }

            case 'resting':
                f.speed = 0
                f.clip = 'Idle'
                f.time = this.modeTime
                f.facing = -this.side * 0.45
                f.mirror = false
                if (moving)
                    this.go('following')
                else if (this.modeTime > 0.5 && this.actionCount >= 0)
                {
                    this.strip = world.findStrip()
                    this.kicked = false
                    this.action = atEnd ? 'Wave' : this.strip ? 'Karate_Kick' : ACTIONS[this.actionCount % ACTIONS.length]
                    // On a phone it stands over the text, so without a strip to kick it just steps aside.
                    const quiet = width < 768 && !this.strip && !atEnd && this.actionCount > 0
                    this.actionCount++
                    this.go(quiet ? 'tucking' : 'acting')
                }
                break

            case 'acting':
            {
                const duration = world.durations[this.action] ?? 1.4
                f.speed = 0
                f.clip = this.action
                f.time = this.modeTime
                f.mirror = false
                f.facing = this.action === 'Karate_Kick' ? -this.side * 0.95 : -this.side * 0.3
                if (this.action === 'Karate_Kick' && !this.kicked && this.modeTime > duration * 0.42)
                {
                    this.kicked = true
                    this.strip?.dispatchEvent(new CustomEvent('rooster-kick', { detail: this.side }))
                }
                if (moving && this.modeTime > 0.25)
                    this.go('following')
                else if (this.modeTime >= duration)
                    this.go(atEnd ? 'resting' : 'tucking')
                break
            }

            case 'tucking':
            {
                // Stand a moment, then slip out of sight before peeking.
                if (moving)
                {
                    this.go('following')
                    break
                }
                if (this.modeTime < (width < 768 ? 0.3 : 1.1))
                {
                    f.clip = 'Idle'
                    f.time = this.modeTime
                    f.facing = -this.side * 0.45
                    break
                }
                const hidden = this.side < 0 ? -size * 0.4 : width + size * 0.4
                if (this.runTo(hidden, dt, world, 420))
                    this.go('peeking')
                break
            }

            case 'peeking':
            {
                const duration = world.durations.Peek ?? 1.6
                const cycle = this.modeTime % (duration + 3.2)
                const out = this.side < 0 ? -size * 0.4 : width + size * 0.4
                const inside = this.side < 0 ? size * 0.13 : width - size * 0.13
                const show = smooth((cycle - 0.7) / 0.35) * (1 - smooth((cycle - duration - 0.9) / 0.35))
                f.x = out + (inside - out) * show
                f.speed = 0
                f.clip = 'Peek'
                f.time = Math.min(Math.max(cycle - 0.7, 0), duration)
                f.facing = 0
                f.mirror = this.side > 0 // the clip leans one way only
                if (moving)
                    this.go('following')
                break
            }

            case 'leaving':
                if (this.runTo(-size * 0.7, dt, world, 2200))
                {
                    f.visible = false
                    this.go('hidden')
                }
                else if (exited && this.modeTime > 0.2)
                    this.go('following')
                break
        }

        // A hop over the nav, and a little float while the page rushes past.
        const reach = nav.halfWidth + size * 0.3
        const d = Math.abs(f.x - nav.centre) / reach
        const hop = d < 1 ? (world.height - nav.top + 2) * Math.pow(1 - d * d, 0.55) : 0
        const lagTarget = Math.min(Math.abs(scrollState.velocity) * 0.008, 22)
        this.lag += (lagTarget - this.lag) * Math.min(dt * 9, 1)
        f.lift = hop + (this.mode === 'following' ? this.lag * Math.abs(Math.sin(this.stride * 6)) : 0)
        return f
    }
}

function smooth(t: number): number
{
    const c = Math.min(Math.max(t, 0), 1)
    return c * c * (3 - 2 * c)
}
