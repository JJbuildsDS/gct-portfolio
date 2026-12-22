// Where the travelling rooster is and what it is doing. Written once per frame
// by components/rooster/Follower.tsx and read by whichever body is showing:
// the live 3D one on desktops or the sprite sheet on phones.
import type { Clip } from './roam'

export const follower = {
    visible: false,
    /** 0 faces the visitor, positive turns to the right. */
    yaw: 0,
    clip: 'Idle' as Clip,
    clipTime: null as number | null,
    runRate: 1,
}

/** The box around the rooster, in multiples of its height. Feet sit at FOOT. */
export const BOX_W = 2
export const BOX_H = 1.7
export const FOOT = 0.2

/** Sprite sheet layout, shared by the capture script and the player. */
export const sheet = {
    cols: 7,
    rows: 6,
    cellW: 300,
    cellH: 255,
    clips: {
        Run: { start: 0, frames: 10, dur: 0.4, yaw: 1.35 },
        Idle: { start: 10, frames: 8, dur: 3, yaw: 0.35 },
        Wave: { start: 18, frames: 12, dur: 1.5, yaw: 0.35 },
        Karate_Chop: { start: 30, frames: 12, dur: 1.7333, yaw: 0.9 },
    },
} as const
