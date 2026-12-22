/** The sprite sheet phones use. Written by scripts/capture.mjs; keep the two in step. */
import type { RoosterClip } from './Rooster'

export const SPRITE_URL = '/site/hero/rooster-sprites.webp'
export const SPRITE_COLUMNS = 10
export const SPRITE_ROWS = 5


/** One row per clip. The clips that are not here fall back to the wave. */
export const SPRITE_CLIPS: Partial<Record<RoosterClip, number>> = {
    Run: 0,
    Idle: 1,
    Karate_Kick: 2,
    Wave: 3,
    Peek: 4,
}
/** Turn of the model in each row, radians. */
export const SPRITE_YAW = [1.2, 0.5, 1.1, 0.3, 0]
