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
const RUN_SPEED = 1.15 // metres per second in the stall
const HOP = 0.8 // seconds for the hop off and the hop back

type Seg =
    | { kind: 'move'; from: [number, number]; to: [number, number]; dur: number; yaw: number }
    | { kind: 'act'; at: [number, number]; yaw: number; clip: Clip; dur: number }

// The loop around the stall. x is left to right, z is back to front.
const A: [number, number] = [0.25, 0.86]
const B: [number, number] = [1.36, 0.86]
const C: [number, number] = [1.36, -0.39]
const D: [number, number] = [0.8, -0.39]
const E: [number, number] = [0.25, -0.39]
const F: [number, number] = [-0.3, -0.39]
const G: [number, number] = [-0.84, -0.39]
const H: [number, number] = [-0.84, 0.66]

function move(from: [number, number], to: [number, number]): Seg {
    const dx = to[0] - from[0]
    const dz = to[1] - from[1]
    return { kind: 'move', from, to, dur: Math.hypot(dx, dz) / RUN_SPEED, yaw: Math.atan2(dx, dz) }
}
function act(at: [number, number], yaw: number, clip: Clip, dur = CLIP_LENGTH[clip]): Seg {
    return { kind: 'act', at, yaw, clip, dur }
}

export const LOOP: Seg[] = [
    move(A, B),
    move(B, C),
    move(C, D),
    act(D, 0.15, 'Karate_Punch'), // rings the bell on the counter
    move(D, E),
    act(E, CAM_YAW, 'Idle', 2.2), // stops behind the plate
    move(E, F),
    act(F, 0, 'Karate_Chop'), // at the chopping board
    move(F, G),
    move(G, H),
    act(H, -Math.PI / 2, 'Peek'), // looks into the tandoor
    move(H, A),
    act(A, CAM_YAW, 'Wave'),
]
export const LOOP_LENGTH = LOOP.reduce((s, seg) => s + seg.dur, 0)
const WAVE_START = LOOP_LENGTH - LOOP[LOOP.length - 1].dur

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

    /** fixed: 'stall' keeps the loop running forever, 'follow' pins the follower (used for pre-rendering). */
    constructor(private fixed: 'stall' | 'follow' | null = null, private plays = true) {
        if (fixed === 'follow') {
            this.mode = 'follow'
            this.detach = 1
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

    update(dt: number, vw: number, vh: number) {
        const size = roosterSize(vh)
        const laneX = vw - laneWidth(vw) / 2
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
                const u = t / seg.dur
                this.x = seg.from[0] + (seg.to[0] - seg.from[0]) * u
                this.z = seg.from[1] + (seg.to[1] - seg.from[1]) * u
                this.yaw = turn(this.yaw, seg.yaw, 1 - Math.exp(-dt * 14))
            } else {
                this.x = seg.at[0]
                this.z = seg.at[1]
                this.yaw = turn(this.yaw, seg.yaw, 1 - Math.exp(-dt * 12))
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

        let targetX = laneX
        let targetY = restY
        let targetYaw = CAM_YAW - 0.25
        const lagGoal = clamp(vel * 0.045, -70, 90)
        this.lag += (lagGoal - this.lag) * (1 - Math.exp(-dt * 6))
        let offGoal = 0

        if (this.play && speed > 1500) this.play = null // never fight a fast scroll

        if (this.play) {
            const p = this.play
            p.t += dt
            if (p.name === 'kick') {
                targetYaw = CAM_YAW - 1.25
                this.setClip('Karate_Kick')
                if (!p.fired && p.t > 0.62) {
                    p.fired = true
                    p.el?.dispatchEvent(new CustomEvent('rooster:kick'))
                }
            } else if (p.name === 'chop') {
                targetYaw = CAM_YAW - 1.05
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
                offGoal = edge ? laneWidth(vw) / 2 + size * 0.22 : 0
                targetYaw = CAM_YAW - 0.9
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
