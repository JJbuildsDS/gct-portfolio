// Shared, mutable state between the page (DOM) and the 3D stage. Nothing here
// triggers React renders: both sides read and write it inside their own loops.

export const stage = {
    /** Seconds the kitchen has been cooking. Drives the steam. */
    time: 0,
    scrollY: 0,
    /** Smoothed scroll speed in px per second. Positive is down the page. */
    velocity: 0,
    pointerX: 0.5,
    pointerY: 0.5,
    /** Height of the hero section in px. */
    heroH: 900,
    /** Rooster position on screen, written by the stage each frame. */
    rooster: { x: -999, y: -999, r: 0 },
    /** Bumped when the visitor clicks the rooster. */
    pokes: 0,
    /** True once the stage has drawn its first frame. */
    live: false,
    /** Smooth scroll step. The stage calls it each frame once it is live. */
    tick: null as null | ((timeMs: number) => void),
}

export const camYawDeg = 28
export const camPitchDeg = 18

/** Width in px of the lane kept clear for the rooster on the right. Mirrors --lane in globals.css. */
export function laneWidth(vw: number) {
    return Math.min(176, Math.max(120, vw * 0.11))
}

export function roosterSize(vh: number) {
    return Math.min(160, Math.max(112, vh * 0.17))
}

/** Where the stall sits in the first screen, and how wide it is drawn. Mirrors --stall-* in globals.css (desktop). */
export function stallFrame(vw: number, vh: number) {
    const width = Math.min(vw * 0.74, vh * 1.16, 1320)
    return { cx: vw * 0.5, cy: vh * 0.585, width }
}
