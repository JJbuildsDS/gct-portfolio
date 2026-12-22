import { camYawDeg, laneWidth, roosterSize, stage } from '@/lib/stage'

export type Clip = 'Idle' | 'Run' | 'Peek' | 'Wave' | 'Karate_Chop' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'

export const CLIP_LENGTH: Record<Clip, number> = {
    Idle: 3,
    Run: 0.4,
    Peek: 1.3,
    Wave: 1.5,
    Karate_Chop: 1.73,
    Karate_Kick: 1.67,
    Karate_Punch: 1.77,
    Karate_Bow: 1.83,
}

const CAM_YAW = (camYawDeg * Math.PI) / 180
const RUN_SPEED = 1.45 // metres per second in the stall
const HOP = 0.8 // seconds for the hop off and the hop back

/** Middle of the table the rooster laps, as x and z. */
export const TABLE: [number, number] = [0.3, 0.42]
const RX = 1.02
const RZ = 0.84

// The lap, as angles around the table. 0 is the front, 90 the right, 180 behind it.
type Seg = { kind: 'move'; a0: number; a1: number; dur: number } | { kind: 'act'; a: number; yaw: number; clip: Clip; dur: number }

const rad = (d: number) => (d * Math.PI) / 180
const at = (a: number): [number, number] => [TABLE[0] + Math.sin(a) * RX, TABLE[1] + Math.cos(a) * RZ]
const tangent = (a: number) => Math.atan2(Math.cos(a) * RX, -Math.sin(a) * RZ)

function move(d0: number, d1: number): Seg {
    const a0 = rad(d0)
    const a1 = rad(d1)
    return { kind: 'move', a0, a1, dur: (Math.abs(a1 - a0) * (RX + RZ)) / 2 / RUN_SPEED }
}
function act(d: number, yaw: number, clip: Clip, dur = CLIP_LENGTH[clip]): Seg {
    return { kind: 'act', a: rad(d), yaw, clip, dur }
}

export const LOOP: Seg[] = [
    act(8, CAM_YAW, 'Idle', 1.6),
    move(8, 100),
    act(100, CAM_YAW, 'Karate_Kick'),
    move(100, 182),
    act(182, CAM_YAW, 'Idle', 1.9), // behind the plate, watching the pointer
    move(182, 292),
    act(292, -Math.PI / 2 + 0.5, 'Peek'), // a look at the tandoor
    move(292, 368),
    act(368, CAM_YAW, 'Wave'),
]
export const LOOP_LENGTH = LOOP.reduce((s, seg) => s + seg.dur, 0)
const WAVE_START = LOOP_LENGTH - LOOP[LOOP.length - 1].dur
const A = at(rad(8))

function loopAt(time: number) {
    let t = ((time % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH
    for (let i = 0; i < LOOP.length; i++) {
        const seg = LOOP[i]
        if (t < seg.dur || i === LOOP.length - 1) return { seg, t, i }
        t -= seg.dur
    }
    return { seg: LOOP[0], t: 0, i: 0 }
}

const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
function turn(from: number, to: number, amount: number) {
    let d = (to - from) % (Math.PI * 2)
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    return from + d * amount
}

type Play = {
    name: 'kick' | 'chop' | 'bow' | 'wave' | 'peek' | 'punch'
    t: number
    dur: number
    el?: HTMLElement
    fired?: boolean
}

export type Mode = 'stall' | 'leaving' | 'follow' | 'returning'

export class RoosterBrain {
    mode: Mode = 'stall'
    /** 0 while the rooster belongs to the stall, 1 while it belongs to the screen. */
    detach = 0
    x = A[0]
    y = 0
    z = A[1]
    yaw = CAM_YAW
    clip: Clip = 'Idle'
    clipSpeed = 1
    /** Bumps whenever a one-shot clip should restart. */
    clipKey = 0
    lookAtPointer = false
    /** Screen target of the rooster's middle, in px, while it follows. */
    tx = 0
    ty = 0

    private loopTime = 0
    private segIndex = -1
    private hop = 0
    private from = { x: 0, z: 0, yaw: 0 }
    private play: Play | null = null
    private idleFor = 0
    private nextBeat = 5
    private lag = 0
    private offX = 0
    private zoneClock = 0
    private zones: HTMLElement[] = []
    private done = new WeakSet<HTMLElement>()
    private inFilm = false
    private pokes = 0
    private waveClock = 0
    private seeded = false
    /** 1 while the path runs down the right side of the page, -1 on the left. */
    side: 1 | -1 = 1
    private crossing: HTMLElement | null = null
    private bands: HTMLElement[] = []

    /** fixed: 'stall' keeps the loop running forever, 'follow' pins the follower (used for pre-rendering). */
    constructor(private fixed: 'stall' | 'follow' | null = null, private plays = true) {
        if (fixed === 'follow') {
            this.mode = 'follow'
            this.detach = 1
            this.x = 0
            this.z = 0
        }
    }

    setClip(clip: Clip, speed = 1, restart = false) {
        if (this.clip !== clip || restart) this.clipKey++
        this.clip = clip
        this.clipSpeed = speed
    }

    private startPlay(name: Play['name'], dur: number, el?: HTMLElement) {
        this.play = { name, t: 0, dur, el }
        this.idleFor = 0
    }

    private readZones(dt: number, vh: number) {
        this.zoneClock -= dt
        if (this.zoneClock > 0) return
        this.zoneClock = 0.12
        if (!this.zones.length || Math.random() < 0.05) {
            this.zones = Array.from(document.querySelectorAll<HTMLElement>('[data-rooster]'))
        }
        const speed = Math.abs(stage.velocity)
        let film = false
        let contact = false
        for (const el of this.zones) {
            const kind = el.dataset.rooster
            const r = el.getBoundingClientRect()
            if (r.bottom < -40 || r.top > vh + 40) {
                if (kind !== 'divider') this.done.delete(el)
                continue
            }
            if (kind === 'film') film = r.top < vh * 0.55 && r.bottom > vh * 0.6
            if (kind === 'contact') contact = r.top < vh * 0.6
            if (this.play || this.mode !== 'follow') continue
            if (kind === 'strip' && !this.done.has(el) && speed < 500 && r.top < this.ty - 10 && r.bottom > this.ty + 10) {
                this.done.add(el)
                this.startPlay('kick', CLIP_LENGTH.Karate_Kick, el)
            } else if (kind === 'divider' && !this.done.has(el) && speed < 260 && r.top > vh * 0.42 && r.top < vh * 0.8) {
                this.done.add(el)
                this.startPlay('chop', CLIP_LENGTH.Karate_Chop, el)
            }
        }
        if (film && !this.inFilm && this.mode === 'follow' && !this.play) this.startPlay('bow', CLIP_LENGTH.Karate_Bow)
        this.inFilm = film
        if (contact && this.mode === 'follow' && !this.play && speed < 60) {
            this.waveClock -= 0.12
            if (this.waveClock <= 0) {
                this.waveClock = 4.5
                this.startPlay('wave', CLIP_LENGTH.Wave)
            }
        }
    }

    /**
     * Where the red path crosses the page the rooster runs across on it, standing on
     * the band the whole way so it never passes over text. If the band has already
     * scrolled out of sight it leaves with the band and runs back in on the new side.
     */
    private cross(dt: number, vw: number, vh: number, size: number, lane: number, restY: number) {
        if (!this.bands.length) this.bands = Array.from(document.querySelectorAll<HTMLElement>('.crossing'))
        const feet = restY + size * 0.4
        let want: 1 | -1 = 1
        let via: HTMLElement | null = null
        let nearest = Infinity
        for (const el of this.bands) {
            const b = el.getBoundingClientRect()
            const before = el.dataset.to === 'left' ? 1 : -1
            // Cross on whichever band is nearest: the last one passed or the next one up.
            const gap = Math.abs(b.top + b.height / 2 - feet)
            if (gap < nearest) {
                nearest = gap
                via = el
            }
            if (b.top + b.height * 0.35 < feet) want = before > 0 ? -1 : 1
            else break
        }
        if (want === this.side && !this.crossing) return false
        if (want !== this.side) {
            this.side = want
            this.crossing = via
            this.play = null
            this.offX = 0
            this.lag = 0
        }
        const goalX = this.side > 0 ? vw - lane : lane
        const b = this.crossing?.getBoundingClientRect()
        const bandY = b ? b.top + b.height / 2 - size * 0.4 : restY
        const y = clamp(bandY, -size * 1.5, vh + size * 1.5)
        this.ty += (y - this.ty) * (1 - Math.exp(-dt * 26))
        if (!b || bandY < -size * 0.7 || bandY > vh + size * 0.4) {
            // Out of sight: change sides there.
            if (this.ty < -size * 0.6 || this.ty > vh + size * 0.4) {
                this.tx = goalX
                this.crossing = null
            }
        } else {
            const pace = Math.max(1500, vw * 1.25)
            const d = goalX - this.tx
            this.tx += Math.sign(d) * Math.min(Math.abs(d), pace * dt)
            if (Math.abs(goalX - this.tx) < 2) this.crossing = null
        }
        this.setClip('Run', 1.9)
        this.yaw = turn(this.yaw, CAM_YAW + (goalX > this.tx ? 1 : -1) * 1.35, 1 - Math.exp(-dt * 16))
        return true
    }

    update(dt: number, vw: number, vh: number) {
        const size = roosterSize(vh)
        const lane = laneWidth(vw) / 2
        const laneX = this.side > 0 ? vw - lane : lane
        const restY = vh * 0.66
        if (!this.seeded) {
            this.tx = laneX
            this.ty = restY
            this.seeded = true
        }
        const y = stage.scrollY
        const vel = stage.velocity
        const speed = Math.abs(vel)

        // Mode changes
        if (!this.fixed) {
            if (this.mode === 'stall' && y > 28) {
                this.mode = 'leaving'
                this.hop = 0
                this.from = { x: this.x, z: this.z, yaw: this.yaw }
                this.setClip('Run', 1.6, true)
            } else if (this.mode === 'follow' && y < 10) {
                this.mode = 'returning'
                this.hop = 0
                this.play = null
                this.setClip('Run', 1.6, true)
            }
        }

        this.lookAtPointer = false

        if (this.mode === 'stall') {
            this.detach = 0
            this.loopTime += dt
            const { seg, t, i } = loopAt(this.loopTime)
            if (i !== this.segIndex) {
                this.segIndex = i
                if (seg.kind === 'move') this.setClip('Run', 1, true)
                else this.setClip(seg.clip, 1, true)
            }
            if (seg.kind === 'move') {
                const a = seg.a0 + (seg.a1 - seg.a0) * (t / seg.dur)
                ;[this.x, this.z] = at(a)
                this.yaw = turn(this.yaw, tangent(a), 1 - Math.exp(-dt * 14))
            } else {
                ;[this.x, this.z] = at(seg.a)
                this.yaw = turn(this.yaw, seg.yaw, 1 - Math.exp(-dt * 9))
                this.lookAtPointer = seg.clip === 'Idle'
            }
            this.y = 0
            return
        }

        if (this.mode === 'leaving' || this.mode === 'returning') {
            this.hop = Math.min(1, this.hop + dt / HOP)
            const u = ease(this.hop)
            const out = this.mode === 'leaving'
            this.detach = out ? u : 1 - u
            const ax = out ? this.from.x : A[0]
            const az = out ? this.from.z : A[1]
            // The follower stands on the camera axis at the stall centre (see Stage).
            this.x = ax * (1 - this.detach)
            this.z = az * (1 - this.detach)
            this.y = Math.sin(Math.PI * this.hop) * 0.42
            this.yaw = turn(this.yaw, CAM_YAW, 1 - Math.exp(-dt * 10))
            this.tx += (laneX - this.tx) * (1 - Math.exp(-dt * 8))
            this.ty += (restY - this.ty) * (1 - Math.exp(-dt * 8))
            if (this.hop >= 1) {
                if (out) {
                    this.mode = 'follow'
                    this.idleFor = 0
                } else {
                    this.mode = 'stall'
                    this.loopTime = WAVE_START
                    this.segIndex = -1
                }
            }
            return
        }

        // Follow
        this.detach = 1
        this.x = 0
        this.z = 0
        this.y = 0
        if (this.plays) this.readZones(dt, vh)
        if (stage.pokes !== this.pokes) {
            this.pokes = stage.pokes
            if (this.plays) this.startPlay('punch', CLIP_LENGTH.Karate_Punch)
        }

        if (this.plays && this.cross(dt, vw, vh, size, lane, restY)) return

        const s = this.side
        let targetX = laneX
        let targetY = restY
        let targetYaw = CAM_YAW - 0.25 * s
        const lagGoal = clamp(vel * 0.045, -70, 90)
        this.lag += (lagGoal - this.lag) * (1 - Math.exp(-dt * 6))
        let offGoal = 0

        if (this.play && speed > 1500) this.play = null // never fight a fast scroll

        if (this.play) {
            const p = this.play
            p.t += dt
            if (p.name === 'kick') {
                targetYaw = CAM_YAW - 1.25 * s
                this.setClip('Karate_Kick')
                if (!p.fired && p.t > 0.62) {
                    p.fired = true
                    p.el?.dispatchEvent(new CustomEvent('rooster:kick'))
                }
            } else if (p.name === 'chop') {
                targetYaw = CAM_YAW - 1.05 * s
                this.setClip('Karate_Chop')
                const r = p.el?.getBoundingClientRect()
                if (r && r.top > vh * 0.2 && r.top < vh * 0.92) targetY = r.top - size * 0.42
                else p.t = p.dur
                if (!p.fired && p.t > 0.78 && p.el) {
                    p.fired = true
                    p.el.dataset.chopped = '1'
                }
            } else if (p.name === 'bow') {
                targetYaw = CAM_YAW
                this.setClip('Karate_Bow')
            } else if (p.name === 'wave') {
                targetYaw = CAM_YAW
                this.setClip('Wave')
            } else if (p.name === 'punch') {
                targetYaw = CAM_YAW
                this.setClip('Karate_Punch')
            } else if (p.name === 'peek') {
                // Slides to the edge, peeks back in, returns. 1.45 s in all.
                const edge = p.t < 1.12
                offGoal = edge ? s * (lane + size * 0.22) : 0
                targetYaw = CAM_YAW - 0.9 * s
                if (p.t > 0.16) this.setClip('Peek')
                else this.setClip('Run', 1.6)
            }
            if (p.t >= p.dur) this.play = null
        } else if (speed > 45) {
            this.setClip('Run', clamp(speed / 900, 0.85, 2.1))
            targetYaw = vel > 0 ? CAM_YAW : CAM_YAW + Math.PI
            this.idleFor = 0
        } else {
            this.setClip('Idle')
            this.lookAtPointer = true
            this.idleFor += dt
            if (this.plays && this.idleFor > this.nextBeat) {
                this.nextBeat = 6 + Math.random() * 5
                const pick = Math.random()
                if (pick < 0.4) this.startPlay('peek', 1.45)
                else if (pick < 0.75) this.startPlay('wave', CLIP_LENGTH.Wave)
                else this.startPlay('punch', CLIP_LENGTH.Karate_Punch)
            }
        }

        this.offX += (offGoal - this.offX) * (1 - Math.exp(-dt * 12))
        this.tx += (targetX + this.offX - this.tx) * (1 - Math.exp(-dt * 12))
        this.ty += (targetY + this.lag - this.ty) * (1 - Math.exp(-dt * 9))
        this.yaw = turn(this.yaw, targetYaw, 1 - Math.exp(-dt * 11))
    }
}
