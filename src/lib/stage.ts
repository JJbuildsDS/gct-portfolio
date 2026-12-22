/**
 * Small shared store for things several parts of the page need to agree on:
 * which hero is showing, whether the rooster has left the hero, and the
 * spice colour of the section in view. Plain module state with listeners,
 * read in React through useStage().
 */
import { useSyncExternalStore } from 'react'
import type { SpiceKey } from './brand'

export type HeroMode = 'pending' | 'live' | 'lite' | 'still'

export interface StageState
{
    /** pending until the device check has run on the client */
    mode: HeroMode
    /** true once the visitor has scrolled and the rooster has left the set */
    exited: boolean
    /** accent of the section in view */
    spice: SpiceKey
    /** true while the hero section is on screen */
    heroInView: boolean
    reducedMotion: boolean
}

/**
 * Where the rooster stood on screen when it left the filmed hero, in px from
 * the top left of the window. The follower jumps from there. Null when the
 * live scene plays the exit itself.
 */
export const leap: { from: { x: number, y: number } | null } = { from: null }

let state: StageState = {
    mode: 'pending',
    exited: false,
    spice: 'ghee',
    heroInView: true,
    reducedMotion: false,
}

const listeners = new Set<() => void>()

export function getStage(): StageState
{
    return state
}

export function setStage(patch: Partial<StageState>): void
{
    let changed = false
    for (const key of Object.keys(patch) as Array<keyof StageState>)
    {
        if (state[key] !== patch[key])
            changed = true
    }
    if (!changed)
        return
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void
{
    listeners.add(listener)
    return () => listeners.delete(listener)
}

export function useStage<T>(selector: (s: StageState) => T): T
{
    return useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
}

/**
 * Values that change every frame live here, outside React, and are read
 * inside animation loops.
 */
export const scrollState = {
    y: 0,
    velocity: 0, // px per second, signed
    limit: 1,
}
