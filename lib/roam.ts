// The rooster's route around the hero table, as a pure function of time.
// The live scene and the pre-rendered mobile loop both read it, so the two
// always show the same lap.
import * as THREE from 'three'

export const TABLE_Y = 0.78
export const FACE_CAMERA = 0.5

export type Clip = 'Idle' | 'Run' | 'Peek' | 'Wave' | 'Karate_Chop' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'

type Run = { kind: 'run'; curve: THREE.CatmullRomCurve3; speed: number; dur: number }
type Hop = { kind: 'hop'; from: THREE.Vector3; to: THREE.Vector3; height: number; dur: number }
type Act = { kind: 'act'; pos: THREE.Vector3; yaw: number; clip: Clip; dur: number }
type Pop = { kind: 'pop'; pos: THREE.Vector3; height: number; dur: number }
type Segment = Run | Hop | Act | Pop

export type RoamSample = {
    pos: THREE.Vector3
    yaw: number
    clip: Clip
    /** Seconds into a one-shot clip, or null for clips that loop freely. */
    clipTime: number | null
    /** Playback rate of the run cycle. */
    runRate: number
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const run = (points: THREE.Vector3[], speed: number): Run => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    return { kind: 'run', curve, speed, dur: curve.getLength() / speed }
}
const hop = (from: THREE.Vector3, to: THREE.Vector3, height: number, dur: number): Hop => ({ kind: 'hop', from, to, height, dur })
const act = (pos: THREE.Vector3, yaw: number, clip: Clip, dur: number): Act => ({ kind: 'act', pos, yaw, clip, dur })

/** Straight up from behind something, a look over the top, and down again. */
const pop = (pos: THREE.Vector3, height: number, dur: number): Pop => ({ kind: 'pop', pos, height, dur })
const easeOutBack = (p: number) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2)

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

const opening = (): Segment[] => [
    act(plate, FACE_CAMERA, 'Idle', 1.8),
    act(plate, 1.2, 'Karate_Chop', 1.73),
    run([plate, v(-0.8, T, 0.38), v(-1.38, T, 0.38)], 1.4),
    hop(v(-1.38, T, 0.38), v(-2.3, 0, 0.7), 0.3, 0.5),
    run([v(-2.3, 0, 0.7), v(-2.65, 0, 0), v(-2.55, 0, -0.9), v(-2.2, 0, -1.7), v(-1.0, 0, -1.5), behind], 3.2),
    pop(behind, 1.44, 1.5),
    run([behind, v(0.7, 0, -1.5), peek], 3.2),
    act(peek, FACE_CAMERA, 'Peek', 1.3),
]
const land = v(1.42, T, 0.36)

function lap(segments: Segment[], enterAt: number, enterPoint: THREE.Vector3): Lap {
    const starts: number[] = []
    let length = 0
    for (const s of segments) {
        starts.push(length)
        length += s.dur
    }
    return { segments, starts, length, enterPoint, enterTime: starts[enterAt] }
}

// Tall screens have floor in front of the table, so the rooster waves there.
const front = v(1.2, 0, 1.45)
const side = v(2.3, 0, 0.6)
const tall = lap(
    [
        ...opening(),
        run([peek, v(1.95, 0, -0.6), v(2.4, 0, 0.3), v(2.1, 0, 1.2), front], 2.0),
        act(front, FACE_CAMERA, 'Wave', 1.5),
        run([front, v(1.9, 0, 1.3), side], 1.8),
        hop(side, land, 0.45, 0.55),
        run([land, v(0.6, T, 0.38), plate], 1.4),
    ],
    9,
    front,
)

// Wide screens crop that floor, so it jumps back on the table first and waves there.
const corner = v(2.45, 0, 0.1)
const wide = lap(
    [
        ...opening(),
        run([peek, v(1.95, 0, -0.75), v(2.4, 0, -0.4), corner], 1.8),
        hop(corner, land, 0.45, 0.6),
        run([land, v(0.6, T, 0.38), plate], 1.4),
        act(plate, FACE_CAMERA, 'Wave', 1.5),
    ],
    9,
    corner,
)

export const lapFor = (aspect: number): Lap => (aspect > 1.2 ? wide : tall)
/** Where the lap starts on load, and what the poster shows: waiting at the plate. */
export const ROAM_START = 0.6

const yawOf = (d: THREE.Vector3) => Math.atan2(d.x, d.z)
const tangent = new THREE.Vector3()

export function sampleRoam({ segments, starts, length }: Lap, time: number, out: RoamSample): RoamSample {
    const t = ((time % length) + length) % length
    let i = segments.length - 1
    while (starts[i] > t) i--
    const seg = segments[i]
    const local = t - starts[i]
    const s = Math.min(1, local / seg.dur)

    if (seg.kind === 'act') {
        out.pos.copy(seg.pos)
        out.yaw = seg.yaw
        out.clip = seg.clip
        out.clipTime = seg.clip === 'Idle' ? null : local
        out.runRate = 1
    } else if (seg.kind === 'run') {
        seg.curve.getPointAt(s, out.pos)
        seg.curve.getTangentAt(s, tangent)
        out.yaw = yawOf(tangent)
        out.clip = 'Run'
        out.clipTime = null
        out.runRate = seg.speed / 1.8
    } else if (seg.kind === 'pop') {
        const up = easeOutBack(Math.min(1, local / 0.32))
        const down = Math.max(0, (local - (seg.dur - 0.26)) / 0.26)
        out.pos.copy(seg.pos)
        out.pos.y += seg.height * up * (1 - down * down)
        out.yaw = FACE_CAMERA
        out.clip = 'Idle'
        out.clipTime = null
        out.runRate = 1
    } else {
        out.pos.lerpVectors(seg.from, seg.to, s)
        out.pos.y += 4 * seg.height * s * (1 - s)
        out.yaw = yawOf(tangent.subVectors(seg.to, seg.from))
        out.clip = 'Run'
        out.clipTime = null
        out.runRate = 0.6
    }
    return out
}

export const newSample = (): RoamSample => ({ pos: new THREE.Vector3(), yaw: 0, clip: 'Idle', clipTime: null, runRate: 1 })
