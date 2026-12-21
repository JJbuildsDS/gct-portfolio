/**
 * The rooster's routine in the hero, as a pure function of time. Given a
 * time in seconds it returns where the rooster is, which way it faces and
 * which clips to blend. Because nothing depends on frame timing, the live
 * scene and the pre-rendered phone loop show exactly the same routine, and
 * the loop joins up with itself.
 */
import * as THREE from 'three'
import type { ClipLayer, RoosterClip } from '../rooster/Rooster'
import { CAMERA_DIRECTION, LAP, STOPS } from './layout'

const RUN_SPEED = 2.5 // metres per second on the counter
const BLEND = 0.2 // seconds to cross-fade between clips
const TURN = 0.28 // seconds to turn at a stop
const RUN_CYCLES_PER_METRE = 1.15

export interface RoosterFrame
{
    x: number
    z: number
    yaw: number
    layers: ClipLayer[]
    /** true while the rooster is running */
    running: boolean
}

interface Beat
{
    kind: 'run' | 'stop'
    start: number
    duration: number
    // run
    u0: number
    u1: number
    // stop
    clip: RoosterClip
    yaw: number
}

export interface Director
{
    /** length of one full routine in seconds */
    period: number
    sample: (time: number) => RoosterFrame
    /** the point where the routine begins, used when the rooster comes back */
    home: { x: number, z: number, yaw: number }
}

const shortestTurn = (from: number, to: number) =>
{
    let d = (to - from) % (Math.PI * 2)
    if (d > Math.PI)
        d -= Math.PI * 2
    if (d < -Math.PI)
        d += Math.PI * 2
    return d
}
const smooth = (t: number) =>
{
    const c = Math.min(Math.max(t, 0), 1)
    return c * c * (3 - 2 * c)
}

export function createDirector(durations: Record<RoosterClip, number>): Director
{
    const curve = new THREE.CatmullRomCurve3(
        LAP.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        true,
        'centripetal'
    )
    curve.arcLengthDivisions = 400
    const length = curve.getLength()

    // Where along the curve (0 to 1, by distance) each lap point falls.
    const stopU = (index: number) =>
    {
        const target = new THREE.Vector3(LAP[index][0], 0, LAP[index][1])
        let best = 0
        let bestDistance = Infinity
        for (let i = 0; i <= 800; i++)
        {
            const u = i / 800
            const d = curve.getPointAt(u).distanceToSquared(target)
            if (d < bestDistance)
            {
                bestDistance = d
                best = u
            }
        }
        return best
    }

    const tangentYaw = (u: number) =>
    {
        const t = curve.getTangentAt(((u % 1) + 1) % 1)
        return Math.atan2(t.x, t.z)
    }

    const stops = STOPS.map((stop) => ({ ...stop, u: stopU(stop.at) })).sort((a, b) => a.u - b.u)

    const beats: Beat[] = []
    let clock = 0
    stops.forEach((stop, i) =>
    {
        const point = curve.getPointAt(stop.u)
        const yaw = stop.face === 'camera'
            ? Math.atan2(CAMERA_DIRECTION.x, CAMERA_DIRECTION.z)
            : Math.atan2(stop.face[0] - point.x, stop.face[1] - point.z)
        const stopDuration = durations[stop.clip] + 0.25
        beats.push({ kind: 'stop', start: clock, duration: stopDuration, u0: stop.u, u1: stop.u, clip: stop.clip, yaw })
        clock += stopDuration

        const next = stops[(i + 1) % stops.length]
        const u1 = next.u > stop.u ? next.u : next.u + 1
        const runDuration = ((u1 - stop.u) * length) / RUN_SPEED + 0.35 // a little extra for speeding up and slowing down
        beats.push({ kind: 'run', start: clock, duration: runDuration, u0: stop.u, u1, clip: 'Run', yaw: 0 })
        clock += runDuration
    })
    const period = clock

    const runEase = (p: number) =>
    {
        // Mostly constant speed, with a short ease at each end.
        const e = smooth(p)
        return p + (e - p) * 0.55
    }

    /** State of a beat at a local time, with no blending. */
    const evaluate = (beat: Beat, local: number) =>
    {
        if (beat.kind === 'run')
        {
            const p = Math.min(Math.max(local / beat.duration, 0), 1)
            const u = beat.u0 + (beat.u1 - beat.u0) * runEase(p)
            const point = curve.getPointAt(((u % 1) + 1) % 1)
            const metres = (u - beat.u0) * length
            return {
                x: point.x,
                z: point.z,
                yaw: tangentYaw(u),
                clip: 'Run' as RoosterClip,
                clipTime: metres * RUN_CYCLES_PER_METRE * durations.Run,
            }
        }
        const point = curve.getPointAt(beat.u0)
        return { x: point.x, z: point.z, yaw: beat.yaw, clip: beat.clip, clipTime: Math.max(local - 0.12, 0) }
    }

    const sample = (time: number): RoosterFrame =>
    {
        const t = ((time % period) + period) % period
        let index = beats.findIndex((beat) => t >= beat.start && t < beat.start + beat.duration)
        if (index < 0)
            index = beats.length - 1
        const beat = beats[index]
        const previous = beats[(index - 1 + beats.length) % beats.length]
        const local = t - beat.start

        const now = evaluate(beat, local)
        const before = evaluate(previous, previous.duration + local)

        const blend = smooth(local / BLEND)
        const turn = smooth(local / TURN)
        const yaw = before.yaw + shortestTurn(before.yaw, now.yaw) * turn

        const layers: ClipLayer[] = [{ clip: now.clip, time: now.clipTime, weight: blend }]
        if (blend < 1)
            layers.push({ clip: before.clip, time: before.clipTime, weight: 1 - blend })

        return { x: now.x, z: now.z, yaw, layers, running: beat.kind === 'run' }
    }

    const first = sample(0)
    return { period, sample, home: { x: first.x, z: first.z, yaw: first.yaw } }
}
