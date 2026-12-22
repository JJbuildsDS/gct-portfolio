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
type Segment = Run | Hop | Act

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

const T = TABLE_Y
const plate = v(-0.3, T, 0.38)
const peek = v(1.5, 0, -1.15)
export const WAVE_POINT = v(1.2, 0, 1.45)

const segments: Segment[] = [
    act(plate, FACE_CAMERA, 'Idle', 1.8),
    act(plate, 1.2, 'Karate_Chop', 1.73),
    run([plate, v(-0.8, T, 0.38), v(-1.38, T, 0.38)], 1.4),
    hop(v(-1.38, T, 0.38), v(-2.3, 0, 0.7), 0.3, 0.5),
    run([v(-2.3, 0, 0.7), v(-2.65, 0, 0), v(-2.55, 0, -0.9), v(-2.2, 0, -1.75), v(-1.0, 0, -1.7), v(0.4, 0, -1.6), peek], 2.9),
    act(peek, FACE_CAMERA, 'Peek', 1.3),
    run([peek, v(1.95, 0, -0.6), v(2.4, 0, 0.3), v(2.1, 0, 1.2), WAVE_POINT], 2.0),
    act(WAVE_POINT, FACE_CAMERA, 'Wave', 1.5),
    run([WAVE_POINT, v(1.9, 0, 1.3), v(2.3, 0, 0.6)], 1.8),
    hop(v(2.3, 0, 0.6), v(1.42, T, 0.36), 0.45, 0.55),
    run([v(1.42, T, 0.36), v(0.6, T, 0.38), plate], 1.4),
]

const starts: number[] = []
let total = 0
for (const s of segments) {
    starts.push(total)
    total += s.dur
}

export const ROAM_LENGTH = total
/** Time at which the rooster greets the visitor after running back in. */
export const WAVE_TIME = starts[7]
/** Where the lap starts on load, and what the poster shows: waiting at the plate. */
export const ROAM_START = 0.6

const yawOf = (d: THREE.Vector3) => Math.atan2(d.x, d.z)
const tangent = new THREE.Vector3()

export function sampleRoam(time: number, out: RoamSample): RoamSample {
    const t = ((time % total) + total) % total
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
