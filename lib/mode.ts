import { useSyncExternalStore } from 'react'

// How the hero is shown on this device:
// live   3D scene in the browser (desktop with a capable GPU)
// lite   pre-rendered loop and a sprite rooster (phones, tablets, weak GPUs)
// still  one finished frame, nothing moves (reduced motion)
export type StageMode = 'live' | 'lite' | 'still'

let decided: StageMode | null = null
let pending: Promise<void> | null = null
const listeners = new Set<(m: StageMode) => void>()

function set(m: StageMode) {
    if (decided === m) return
    decided = m
    listeners.forEach((fn) => fn(m))
}
export function setMode(m: StageMode) {
    set(m)
}

async function decide() {
    const forced = new URLSearchParams(location.search).get('stage')
    if (forced === 'live' || forced === 'lite' || forced === 'still') return set(forced)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set('still')
    if (innerWidth < 1024 || matchMedia('(pointer: coarse)').matches) return set('lite')
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData) return set('lite')
    try {
        const { getGPUTier } = await import('detect-gpu')
        const gpu = await getGPUTier({ benchmarksURL: '/site/gpu' })
        // Tier 0 is blocked or software graphics, tier 1 is under 30 fps in its benchmark.
        const known = gpu.type === 'BENCHMARK'
        set(gpu.type === 'WEBGL_UNSUPPORTED' || gpu.type === 'BLOCKLISTED' || gpu.tier === 0 || (known && gpu.tier < 2) ? 'lite' : 'live')
    } catch {
        set('live')
    }
}

export function onMode(fn: (m: StageMode) => void) {
    listeners.add(fn)
    if (decided) fn(decided)
    else pending ??= decide()
    return () => {
        listeners.delete(fn)
    }
}
export function useMode() {
    return useSyncExternalStore(
        (cb) => onMode(cb),
        () => decided,
        () => null,
    )
}
