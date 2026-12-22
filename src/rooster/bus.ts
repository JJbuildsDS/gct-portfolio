// A small meeting point between the rooster and the page.
// The page registers things the rooster can act on. The rooster announces hits.

export type StripHandle = {
    el: HTMLElement
    /** Push the strip along: 1 moves on to later tiles, -1 goes back. Called when a kick lands. */
    boost: (direction: 1 | -1) => void
    lastKick: number
}

export const strips = new Set<StripHandle>()

/** The word of the headline that was hit, counted from 0. */
type HitListener = (word: number) => void
const hitListeners = new Set<HitListener>()

export function onHeadlineHit(listener: HitListener)
{
    hitListeners.add(listener)
    return () => { hitListeners.delete(listener) }
}

export function hitHeadline(word: number)
{
    hitListeners.forEach((listener) => listener(word))
}
