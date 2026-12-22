/** Layout of the pre-rendered rooster sheet made by tools/site/render_hero.mjs. */
export type SpriteRow = 'side' | 'front' | 'back' | 'idle' | 'wave' | 'kick'

export const SPRITE = {
    cellW: 240,
    cellH: 280,
    columns: 10,
    /** Height of the rooster, and where its feet stand, as parts of the cell height. */
    bodyH: 0.62,
    feetY: 0.86,
    rows: {
        side: { row: 0, frames: 8, seconds: 0.4 },
        front: { row: 1, frames: 8, seconds: 0.4 },
        back: { row: 2, frames: 8, seconds: 0.4 },
        idle: { row: 3, frames: 8, seconds: 3 },
        wave: { row: 4, frames: 10, seconds: 1.5 },
        kick: { row: 5, frames: 10, seconds: 1.667 },
    } satisfies Record<SpriteRow, { row: number; frames: number; seconds: number }>,
    rowCount: 6,
}

export function drawSprite(node: HTMLElement, row: SpriteRow, time: number, flip: boolean, width: number, height: number) {
    const { rows } = SPRITE
    const info = rows[row]
    const looping = row !== 'wave' && row !== 'kick'
    const raw = Math.floor((time / info.seconds) * info.frames)
    const frame = looping ? ((raw % info.frames) + info.frames) % info.frames : Math.min(info.frames - 1, Math.max(0, raw))
    node.style.backgroundPosition = `${-frame * width}px ${-info.row * height}px`
    node.style.transform = flip ? 'scaleX(-1)' : ''
}
