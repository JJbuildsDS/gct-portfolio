/**
 * The rooster's path down the page.
 *
 * It runs in the page margin beside each project, on alternate sides, and
 * crosses in the open lane between two projects. Position is a function of
 * scroll: `focus` is the page height the reader is looking at. Around each lane
 * the rooster holds its height and runs across; between lanes it runs down the
 * margin. It is never over text.
 */
export type Leg = { y: number; fromX: number; toX: number; start: number; end: number }

export type Path = { legs: Leg[]; startX: number; min: number; max: number }

export type Spot = { x: number; y: number; end: number }

const smooth = (t: number) => t * t * (3 - 2 * t)

export function buildPath(options: {
    lanes: number[]
    end: { x: number; y: number }
    left: number
    right: number
    startX: number
    window: number
    maxFocus: number
}): Path {
    const { lanes, end, left, right, startX, maxFocus } = options
    const legs: Leg[] = []
    let x = startX
    lanes.forEach((y, i) => {
        const toX = i % 2 === 0 ? right : left
        legs.push({ y, fromX: x, toX, start: y - options.window, end: y + options.window })
        x = toX
    })
    const endStop = Math.min(end.y + options.window, maxFocus - 8)
    legs.push({ y: end.y, fromX: x, toX: end.x, start: endStop - options.window * 1.4, end: endStop })
    // Neighbouring windows must not overlap, whatever the page height.
    for (let i = 1; i < legs.length; i++) {
        if (legs[i].start < legs[i - 1].end + 40) {
            const middle = (legs[i].start + legs[i - 1].end) / 2
            legs[i - 1].end = Math.max(legs[i - 1].start + 40, middle - 20)
            legs[i].start = Math.min(legs[i].end - 40, middle + 20)
        }
    }
    return { legs, startX, min: legs[0].start, max: legs[legs.length - 1].end }
}

export function spotAt(path: Path, focus: number, out: Spot): Spot {
    const { legs } = path
    out.end = 0
    if (focus <= legs[0].start) {
        out.x = legs[0].fromX
        out.y = legs[0].y
        return out
    }
    for (let i = 0; i < legs.length; i++) {
        const leg = legs[i]
        if (focus <= leg.end) {
            if (focus >= leg.start) {
                const t = smooth((focus - leg.start) / (leg.end - leg.start))
                out.x = leg.fromX + (leg.toX - leg.fromX) * t
                out.y = leg.y
                if (i === legs.length - 1) out.end = t
                return out
            }
            const before = legs[i - 1]
            const t = (focus - before.end) / Math.max(1, leg.start - before.end)
            out.x = leg.fromX
            out.y = before.y + (leg.y - before.y) * t
            return out
        }
    }
    const last = legs[legs.length - 1]
    out.x = last.toX
    out.y = last.y
    out.end = 1
    return out
}

export type Print = { x: number; y: number; angle: number; focus: number }

/** Footprints every `gap` pixels along the path, left and right foot in turn. */
export function footprints(path: Path, gap: number): Print[] {
    const prints: Print[] = []
    const spot: Spot = { x: 0, y: 0, end: 0 }
    let px = path.legs[0].fromX
    let py = path.legs[0].y
    let travelled = 0
    let foot = 1
    for (let focus = path.min; focus <= path.max; focus += 2) {
        spotAt(path, focus, spot)
        const dx = spot.x - px
        const dy = spot.y - py
        const step = Math.hypot(dx, dy)
        travelled += step
        if (travelled >= gap && step > 0.01) {
            travelled = 0
            const ux = dx / step
            const uy = dy / step
            prints.push({ x: spot.x - uy * 9 * foot, y: spot.y + ux * 9 * foot, angle: (Math.atan2(uy, ux) * 180) / Math.PI + 90, focus })
            foot = -foot
        }
        px = spot.x
        py = spot.y
    }
    return prints
}
