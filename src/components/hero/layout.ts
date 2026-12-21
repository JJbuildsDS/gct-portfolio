/**
 * Where everything sits on the counter. Units are metres at the rooster's
 * scale: the rooster is 0.5 tall, so a spice bowl a metre wide is "oversized".
 * x runs left to right, z runs from the back wall (negative) to the front
 * edge (positive), and the counter top is y = 0.
 */
import type { SpiceKey } from '@/lib/brand'

export const COUNTER = { halfWidth: 4.75, halfDepth: 2.55, thickness: 0.34, baseHeight: 1.45 }

export const TIN = { x: -0.9, z: -0.45, radius: 1.4, height: 0.58 }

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
    { x: 1.75, z: 0.35, radius: 0.55, fill: 'ghee' },
    { x: 3.5, z: -1.0, radius: 0.5, fill: 'tandoor' },
    { x: 3.5, z: 1.6, radius: 0.5, fill: 'chutney' },
    { x: 0.75, z: 1.2, radius: 0.36, fill: 'masala' },
] = [
    { x: 1.9, z: 0.6, radius: 0.55, fill: 'ghee' },
    { x: 3.2, z: -0.9, radius: 0.5, fill: 'tandoor' },
    { x: -3.3, z: 1.6, radius: 0.5, fill: 'chutney' },
    { x: 0.4, z: 1.75, radius: 0.4, fill: 'masala' },
]

/** The seven small bowls inside the big tin: one in the middle, six around it. */
export const TIN_FILLS: BowlSpec['fill'][] = ['red', 'ghee', 'tandoor', 'chutney', 'lassi', 'masala', 'cream']

export const GARLIC = { x: -0.9, z: 2.2 }
export const PLATE = { x: -3.5, z: 1.6, radius: 0.78 }
export const MORTAR = { x: -3.75, z: -0.75, radius: 0.55 }
export const TRIPOD = { x: 4.2, z: -1.7 }

/**
 * The rooster's lap of the counter, as points on a closed curve. It runs
 * along the front, cuts between the loose bowls, goes behind the big tin
 * (where the tin hides it for a moment) and comes back down the left side.
 */
export const LAP: Array<[number, number]> = [
    [-1.6, 1.75],
    [-0.75, 1.55],
    [0.15, 1.85],
    [0.95, 2.1],
    [1.8, 1.7],
    [2.75, 0.75],
    [2.45, -0.45],
    [1.7, -1.45],
    [0.4, -2.1],
    [-1.3, -2.2],
    [-2.55, -1.35],
    [-2.75, 0.0],
    [-2.3, 1.2],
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
    { at: 5, clip: 'Wave', face: 'camera' },
    { at: 11, clip: 'Peek', face: [TIN.x, TIN.z] },
]

/** Direction from the set to the camera, on the ground plane (x, z). */
export const CAMERA_DIRECTION = { x: 0.38, y: 0.42, z: 0.82 }

/** The rooster model is 0.5 tall. In the hero it is drawn this many times larger. */
export const ROOSTER_SCALE = 2.1
