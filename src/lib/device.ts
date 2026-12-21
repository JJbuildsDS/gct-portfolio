/**
 * Decides which hero a visitor gets.
 *
 *  live   the real-time 3D set (desktop with a capable graphics card)
 *  lite   a pre-rendered loop of the same set (phones, tablets, weak graphics)
 *  still  the poster only (reduced motion, or no video support)
 *
 * `?hero=live`, `?hero=lite` or `?hero=still` in the address forces a mode,
 * for testing.
 */
import type { HeroMode } from './stage'

export const DESKTOP_MIN_WIDTH = 1024

export function prefersReducedMotion(): boolean
{
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function forcedMode(): HeroMode | null
{
    const value = new URLSearchParams(window.location.search).get('hero')
    return value === 'live' || value === 'lite' || value === 'still' ? value : null
}

function hasWebGL(): boolean
{
    try
    {
        const canvas = document.createElement('canvas')
        return Boolean(canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }))
    }
    catch
    {
        return false
    }
}

export async function chooseHeroMode(): Promise<HeroMode>
{
    const forced = forcedMode()
    if (forced)
        return forced
    if (prefersReducedMotion())
        return 'still'

    const small = window.innerWidth < DESKTOP_MIN_WIDTH
    const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    if (small || touchOnly)
        return 'lite'

    if (!hasWebGL())
        return 'lite'

    try
    {
        const { getGPUTier } = await import('detect-gpu')
        const gpu = await getGPUTier({ benchmarksURL: '/site/gpu', failIfMajorPerformanceCaveat: true })
        // Tier 0 and 1 are blocklisted or under 15 fps on the benchmark set.
        if (gpu.isMobile || gpu.tier < 2)
            return 'lite'
    }
    catch
    {
        // If the check itself fails, the frame-rate watchdog in the hero still protects slow machines.
    }
    return 'live'
}
