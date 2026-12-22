import { useSyncExternalStore } from 'react'

// How the hero is shown on this device:
// live   3D scene in the browser (desktop with a capable GPU)
// lite   pre-rendered loop and a sprite rooster (phones, tablets, weak GPUs)
// still  one finished frame, nothing moves (reduced motion)
export type StageMode = 'live' | 'lite' | 'still'

let decided: StageMode | null = null
let pending: Promise<void> | null = null
/** True when the address asks for a mode, so the speed check leaves it alone. */
export let forcedMode = false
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
    if (forced === 'live' || forced === 'lite' || forced === 'still') {
        forcedMode = true
        return set(forced)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set('still')
    if (innerWidth < 1024 || matchMedia('(pointer: coarse)').matches) return set('lite')
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData) return set('lite')
    // The browser itself says when 3D would run without a graphics card.
    const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!probe) return set('lite')
    const card = probe.getExtension('WEBGL_debug_renderer_info')
    const software = card && /swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(probe.getParameter(card.UNMASKED_RENDERER_WEBGL)))
    if (software) return set('lite')
    probe.getExtension('WEBGL_lose_context')?.loseContext()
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
