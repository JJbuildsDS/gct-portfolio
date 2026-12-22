/**
 * Where everything sits on the counter, in scene units. The rooster is the
 * star, so it is drawn large and the props leave a clear lane around the tin.
 * x runs left to right, z runs from the back wall (negative) to the front
 * edge (positive), and the counter top is y = 0.
 */
import type { SpiceKey } from '@/lib/brand'

export const COUNTER = { halfWidth: 4.5, halfDepth: 2.75, thickness: 0.34, baseHeight: 1.05 }

export const TIN = { x: 0, z: -0.05, radius: 1.3, height: 0.5 }

export interface BowlSpec
{
    x: number
    z: number
    radius: number
    /** a brand accent, or one of the three core colours */
    fill: SpiceKey | 'red' | 'cream'
}

/** Loose bowls on the counter, the ones the rooster weaves between. */
export const BOWLS: BowlSpec[] = [
    { x: 3.55, z: 0.15, radius: 0.6, fill: 'ghee' },
    { x: 3.1, z: 1.75, radius: 0.48, fill: 'chutney' },
    { x: -3.6, z: 0.35, radius: 0.5, fill: 'tandoor' },
]

/** The seven small bowls inside the big tin: one in the middle, six around it. */
export const TIN_FILLS: BowlSpec['fill'][] = ['red', 'ghee', 'tandoor', 'chutney', 'lassi', 'masala', 'cream']

export const GARLIC = { x: -2.0, z: 2.4 }
export const PLATE = { x: 0.15, z: 2.14, radius: 0.6 }
export const MORTAR = { x: -3.55, z: -1.15, radius: 0.56 }
export const TRIPOD = { x: 3.65, z: -1.75 }

/**
 * The rooster's lap of the counter, as points on a closed curve: along the
 * front of the big tin, between the tin and the loose bowls, and round the
 * back. It is taller than the tin, so it stays in view the whole way.
 */
export const LAP: Array<[number, number]> = [
    [-1.75, 1.5],
    [-0.5, 1.55],
    [0.9, 1.45],
    [2.05, 0.95],
    [2.3, -0.2],
    [1.75, -1.4],
    [0.5, -1.92],
    [-0.9, -1.92],
    [-2.0, -1.35],
    [-2.4, -0.1],
    [-2.3, 0.9],
]

export interface Stop
{
    /** index into LAP where the rooster stops */
    at: number
    clip: 'Karate_Chop' | 'Wave' | 'Peek' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'
    /** what it turns to face: the camera, or a point on the counter */
    face: 'camera' | [number, number]
}

/** Stops on the lap, in the order they are reached. */
export const STOPS: Stop[] = [
    { at: 0, clip: 'Karate_Chop', face: [GARLIC.x, GARLIC.z] },
    { at: 3, clip: 'Wave', face: 'camera' },
    { at: 7, clip: 'Peek', face: [TIN.x, TIN.z] },
]

/** The moment of the routine the posters show: the wave. Same value in scripts/capture.mjs. */
export const STILL_TIME = 5

/** Yellow footprints on its lane: it has walked through the ghee bowl's spill. [x, z, heading, strength] */
export const FOOTPRINTS: Array<[number, number, number, number]> = [
    [2.72, 0.95, -1.0, 1],
    [2.3, 0.98, -1.15, 0.94],
    [1.98, 1.36, -1.25, 0.88],
    [1.5, 1.28, -1.45, 0.8],
    [1.08, 1.58, -1.5, 0.72],
    [-0.62, 1.42, -1.6, 0.6],
    [-1.0, 1.72, -1.6, 0.52],
]

/** Direction from the set to the camera, on the ground plane (x, z). */
export const CAMERA_DIRECTION = { x: 0.36, y: 0.38, z: 0.85 }
/** Phones look down on the set more squarely, so all of it fits a tall screen. */
export const CAMERA_DIRECTION_TIGHT = { x: 0.16, y: 0.62, z: 0.85 }

/** The rooster model is 0.5 tall. In the hero it is drawn this many times larger. */
export const ROOSTER_SCALE = 4
