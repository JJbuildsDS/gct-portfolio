// A small meeting point between the rooster and the page.
// The page registers things the rooster can act on. The rooster announces hits.

export type HitKind = 'kick' | 'chop' | 'punch'

export type StripHandle = {
    el: HTMLElement
    /** Push the strip along. Called at the moment a karate move lands. */
    boost: () => void
    lastKick: number
}

export const strips = new Set<StripHandle>()

type HitListener = (kind: HitKind) => void
const hitListeners = new Set<HitListener>()

export function onHeadlineHit(listener: HitListener)
{
    hitListeners.add(listener)
    return () => { hitListeners.delete(listener) }
}

export function hitHeadline(kind: HitKind)
{
    hitListeners.forEach((listener) => listener(kind))
}

/** Frame geometry shared by the live rooster, the poster and every sprite. */
export const FRAME = {
    /** Frame width and height as multiples of the rooster's height. */
    width: 1.6,
    height: 1.35,
    /** Where the feet sit inside the frame, as fractions of the frame. */
    feetX: 0.5,
    feetY: 0.9,
} as const
