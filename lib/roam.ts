// The rooster's route around the hero table, as a pure function of time.
// The live scene and the pre-rendered mobile loop both read it, so the two
// always show the same lap.
import * as THREE from 'three'
import { STRIDE_SPEED } from '@/components/rooster/runCycle'

export const TABLE_Y = 0.78
export const FACE_CAMERA = 0.5

export type Clip = 'Idle' | 'Run' | 'Peek' | 'Wave' | 'Karate_Chop' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'

type Run = { kind: 'run'; curve: THREE.CatmullRomCurve3; length: number; from: number; to: number; top: number; dur: number; lands: boolean }
type Hop = { kind: 'hop'; from: THREE.Vector3; to: THREE.Vector3; height: number; dur: number; yawIn: number; yawOut: number }
type Turn = { kind: 'turn'; pos: THREE.Vector3; from: number; to: number; dur: number; crouch: boolean }
type Act = { kind: 'act'; pos: THREE.Vector3; yaw: number; clip: Clip; dur: number }
type Pop = { kind: 'pop'; pos: THREE.Vector3; height: number; dur: number }
type Segment = Run | Hop | Turn | Act | Pop

export type RoamSample = {
    pos: THREE.Vector3
    yaw: number
    clip: Clip
    /** Seconds into a one-shot clip, or null for clips that loop freely. */
    clipTime: number | null
    /** Playback rate of the run cycle, matched to the ground speed. */
    runRate: number
    /** 0 on the ground, 1 in the middle of a jump. */
    air: number
    /** Positive presses the rooster down before a jump and on landing. */
    squash: number
}

/** The rooster's size in the hero. */
export const SCALE = 1.4
/** Playback rate for a ground speed, so that the feet do not slide. */
export const rateFor = (speed: number) => speed / (SCALE * STRIDE_SPEED)

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const yawOf = (d: THREE.Vector3) => Math.atan2(d.x, d.z)
const angle = (d: number) => Math.atan2(Math.sin(d), Math.cos(d))
const smooth = (k: number) => k * k * (3 - 2 * k)

const GAIN = 6.5 // how hard it speeds up and slows down
const BRAKE = 7.5
/** Runs along the points, from one speed to another, as fast as `top` between. `lands` if it starts out of a jump. */
const run = (points: THREE.Vector3[], top: number, from = 0, to = 0, lands = false): Run => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    const length = curve.getLength()
    // A short stretch may never reach top speed.
    const peak = Math.min(top, Math.sqrt((2 * GAIN * BRAKE * length + BRAKE * from * from + GAIN * to * to) / (GAIN + BRAKE)))
    const up = (peak * peak - from * from) / (2 * GAIN)
    const down = (peak * peak - to * to) / (2 * BRAKE)
    const dur = (peak - from) / GAIN + (length - up - down) / peak + (peak - to) / BRAKE
    return { kind: 'run', curve, length, from, to, top: peak, dur, lands }
}
/** Distance and speed at a moment of a run. */
const ride = (r: Run, t: number): [number, number] => {
    const up = (r.top - r.from) / GAIN
    if (t < up) return [r.from * t + (GAIN * t * t) / 2, r.from + GAIN * t]
    const left = Math.max(0, r.dur - t)
    if (left < (r.top - r.to) / BRAKE) return [r.length - r.to * left - (BRAKE * left * left) / 2, r.to + BRAKE * left]
    return [(r.top * r.top - r.from * r.from) / (2 * GAIN) + r.top * (t - up), r.top]
}
/** A jump that leaves and lands along the way it is running. */
const hop = (from: THREE.Vector3, to: THREE.Vector3, height: number, dur: number, yawIn: number, yawOut: number): Hop => ({ kind: 'hop', from, to, height, dur, yawIn, yawOut })
/** Turns on the spot with small steps, so it always faces where it runs. */
const turn = (pos: THREE.Vector3, from: number, to: number, crouch = false): Turn => ({ kind: 'turn', pos, from, to, dur: 0.16 + 0.11 * Math.abs(angle(to - from)) + (crouch ? 0.14 : 0), crouch })
const act = (pos: THREE.Vector3, yaw: number, clip: Clip, dur: number): Act => ({ kind: 'act', pos, yaw, clip, dur })

/** Straight up from behind something, a look over the top, and down again. */
const pop = (pos: THREE.Vector3, height: number, dur: number): Pop => ({ kind: 'pop', pos, height, dur })
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3)

const startYaw = (r: Run) => yawOf(r.curve.getTangentAt(0))
const endYaw = (r: Run) => yawOf(r.curve.getTangentAt(1))

const T = TABLE_Y
const plate = v(-0.3, T, 0.38)
const peek = v(1.5, 0, -1.15)
const behind = v(-0.2, 0, -1.4) // the middle of the board

export type Lap = {
    segments: Segment[]
    starts: number[]
    length: number
    /** Where the rooster runs in to when the visitor returns, and the time it picks the lap up from. */
    enterPoint: THREE.Vector3
    enterTime: number
}

// Off the left end of the table, down on the rug behind the auto, then wide
// round the light stand and in behind the pinboard.
const edge = v(-1.6, T, 0.36)
const down = v(-2.55, 0, -0.06)
const alongTable = run([plate, v(-0.95, T, 0.45), edge], 2.1, 0, 2.1)
const hidden = v(-1.6, 0, -1.8)
const roundBack = run([down, v(-2.9, 0, -0.5), v(-2.95, 0, -1.2), v(-2.5, 0, -1.75), hidden], 2.4, 1.6, 2.4, true)
const toMiddle = run([hidden, v(-0.8, 0, -1.55), behind], 3.6, 2.4, 1.5) // out of sight, so quick
const toPeek = run([behind, v(0.7, 0, -1.5), peek], 2.4)
const CHOP_YAW = 1.2

const opening = (): Segment[] => [
    act(plate, FACE_CAMERA, 'Idle', 1.8),
    act(plate, CHOP_YAW, 'Karate_Chop', 1.73),
    turn(plate, CHOP_YAW, startYaw(alongTable)),
    alongTable,
    hop(edge, down, 0.26, 0.5, endYaw(alongTable), startYaw(roundBack)),
    roundBack,
    toMiddle,
    pop(behind, 1.35, 1.5),
    toPeek,
    act(peek, FACE_CAMERA, 'Peek', 1.3),
]
const land = v(1.42, T, 0.36)
const toPlate = run([land, v(0.6, T, 0.4), plate], 1.9, 1.3, 0, true)

/** `back` is where in `rest` the rooster joins the lap when the visitor returns. */
function lap(rest: Segment[], back: number, enterPoint: THREE.Vector3): Lap {
    const first = opening()
    const segments = [...first, ...rest]
    const starts: number[] = []
    let length = 0
    for (const s of segments) {
        starts.push(length)
        length += s.dur
    }
    return { segments, starts, length, enterPoint, enterTime: starts[first.length + back] }
}
/** From a standstill on the floor: turn to the table, crouch, jump, run to the plate. */
const backUp = (from: THREE.Vector3, facing: number): Segment[] => {
    const to = yawOf(v(land.x - from.x, 0, land.z - from.z))
    return [turn(from, facing, to, true), hop(from, land, 0.42, 0.6, to, startYaw(toPlate)), toPlate]
}

// Tall screens have floor in front of the table, so the rooster waves there.
const front = v(1.2, 0, 1.45)
const side = v(2.3, 0, 0.6)
const toFront = run([peek, v(2.0, 0, -0.6), v(2.45, 0, 0.3), v(2.1, 0, 1.2), front], 2.3)
const toSide = run([front, v(1.9, 0, 1.3), side], 2)
const tall = lap(
    [
        turn(peek, FACE_CAMERA, startYaw(toFront)),
        toFront,
        act(front, FACE_CAMERA, 'Wave', 1.5),
        turn(front, FACE_CAMERA, startYaw(toSide)),
        toSide,
        ...backUp(side, endYaw(toSide)),
        turn(plate, endYaw(toPlate), FACE_CAMERA),
    ],
    2,
    front,
)

// Wide screens crop that floor, so it jumps back on the table first and waves there.
const corner = v(2.4, 0, 0.25)
const toCorner = run([peek, v(2.0, 0, -0.62), v(2.38, 0, -0.25), corner], 2.1)
const wide = lap(
    [
        turn(peek, FACE_CAMERA, startYaw(toCorner)),
        toCorner,
        ...backUp(corner, endYaw(toCorner)),
        turn(plate, endYaw(toPlate), FACE_CAMERA),
        act(plate, FACE_CAMERA, 'Wave', 1.5),
    ],
    2,
    corner,
)

export const lapFor = (aspect: number): Lap => (aspect > 1.2 ? wide : tall)
/** Where the lap starts on load, and what the poster shows: waiting at the plate. */
export const ROAM_START = 0.6

const tangent = new THREE.Vector3()

export function sampleRoam({ segments, starts, length }: Lap, time: number, out: RoamSample): RoamSample {
    const t = ((time % length) + length) % length
    let i = segments.length - 1
    while (starts[i] > t) i--
    const seg = segments[i]
    const local = t - starts[i]
    const s = Math.min(1, local / seg.dur)
    out.runRate = 1
    out.air = 0
    out.squash = 0

    if (seg.kind === 'act') {
        out.pos.copy(seg.pos)
        out.yaw = seg.yaw
        out.clip = seg.clip
        out.clipTime = seg.clip === 'Idle' ? null : local
    } else if (seg.kind === 'run') {
        const [dist, speed] = ride(seg, local)
        const u = Math.min(1, Math.max(0, dist / seg.length))
        seg.curve.getPointAt(u, out.pos)
        seg.curve.getTangentAt(u, tangent)
        out.yaw = yawOf(tangent)
        out.clip = 'Run'
        out.clipTime = null
        out.runRate = rateFor(speed)
        // Running into a jump it sinks a little, and gives on landing.
        const last = seg.dur - local
        if (seg.to > 0 && last < 0.12) out.squash = 0.1 * (1 - last / 0.12)
        if (seg.lands && local < 0.22) out.squash = 0.2 * Math.sin(Math.PI * Math.pow(local / 0.22, 0.6))
    } else if (seg.kind === 'turn') {
        out.pos.copy(seg.pos)
        const part = seg.crouch ? 0.14 / seg.dur : 0
        const k = Math.min(1, s / (1 - part))
        out.yaw = seg.from + angle(seg.to - seg.from) * smooth(k)
        out.clip = 'Run'
        out.clipTime = null
        out.runRate = 0.45
        if (seg.crouch) out.squash = 0.2 * smooth(Math.max(0, (s - 0.45) / 0.55))
    } else if (seg.kind === 'pop') {
        const up = easeOut(Math.min(1, local / 0.32))
        const down = Math.max(0, (local - (seg.dur - 0.26)) / 0.26)
        out.pos.copy(seg.pos)
        out.pos.y += seg.height * up * (1 - down * down)
        out.yaw = FACE_CAMERA
        out.clip = 'Idle'
        out.clipTime = null
    } else {
        out.pos.lerpVectors(seg.from, seg.to, s)
        out.pos.y += 4 * seg.height * s * (1 - s)
        out.yaw = seg.yawIn + angle(seg.yawOut - seg.yawIn) * smooth(s)
        out.clip = 'Run'
        out.clipTime = null
        out.air = Math.min(1, s / 0.22, (1 - s) / 0.16)
        // Stretched on the way up.
        out.squash = -0.1 * Math.sin(Math.PI * Math.min(1, s * 1.3))
    }
    return out
}

export const newSample = (): RoamSample => ({ pos: new THREE.Vector3(), yaw: 0, clip: 'Idle', clipTime: null, runRate: 1, air: 0, squash: 0 })
