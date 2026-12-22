/**
 * Small shared state for the parts of the page that talk to each other:
 * which hero is showing, where the hero rooster is, and the media strips the
 * rooster can nudge. Plain module state with a subscribe function, so the 3D
 * loops can read it every frame without re-rendering React.
 */
export type HeroMode = 'pending' | 'live' | 'lite'
export type HeroRooster = 'home' | 'leaving' | 'away' | 'returning'

export type StripHandle = {
    element: HTMLElement
    /** Push the strip sideways. Positive pushes it to the right. */
    nudge: (velocity: number) => void
}

type Listener = () => void

const listeners = new Set<Listener>()

export const stage = {
    mode: 'pending' as HeroMode,
    modeReason: '',
    reducedMotion: false,
    capture: '' as '' | 'hero' | 'sprite',
    heroRooster: 'home' as HeroRooster,
    /** Where the hero rooster touched down, in page pixels. The follower starts from this spot. */
    landing: null as null | { x: number; y: number },
    strips: new Map<string, StripHandle>(),
}

export function setStage(patch: Partial<Pick<typeof stage, 'mode' | 'modeReason' | 'reducedMotion' | 'capture' | 'heroRooster'>>) {
    let changed = false
    for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
        if (stage[key] !== patch[key]) {
            // @ts-expect-error keys and values match by construction
            stage[key] = patch[key]
            changed = true
        }
    }
    if (changed) listeners.forEach((listener) => listener())
}

export function subscribeStage(listener: Listener) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

const SOFTWARE = /swiftshader|llvmpipe|software|basic render|microsoft basic/i

/**
 * Decide between the live 3D hero and the pre-rendered one.
 * Live needs a wide window, a fine pointer, motion allowed and a real GPU.
 * Add ?hero=live or ?hero=lite to the address to force either for testing.
 */
export function detectHero(): { mode: Exclude<HeroMode, 'pending'>; reason: string; reducedMotion: boolean; capture: '' | 'hero' | 'sprite' } {
    const params = new URLSearchParams(window.location.search)
    const forced = params.get('hero')
    const captureParam = params.get('capture')
    const capture = captureParam === 'hero' || captureParam === 'sprite' ? captureParam : ''
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !capture
    if (capture) return { mode: 'live', reason: 'capture', reducedMotion, capture }
    if (forced === 'live') return { mode: 'live', reason: 'forced by address', reducedMotion, capture }
    if (forced === 'lite') return { mode: 'lite', reason: 'forced by address', reducedMotion, capture }
    if (reducedMotion) return { mode: 'lite', reason: 'reduced motion', reducedMotion, capture }
    if (window.innerWidth < 1024) return { mode: 'lite', reason: 'narrow window', reducedMotion, capture }
    if (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches) {
        return { mode: 'lite', reason: 'touch device', reducedMotion, capture }
    }
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    if (nav.connection?.saveData) return { mode: 'lite', reason: 'data saver', reducedMotion, capture }
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return { mode: 'lite', reason: 'low memory', reducedMotion, capture }
    if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) return { mode: 'lite', reason: 'few processor cores', reducedMotion, capture }
    try {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null
        if (!gl) return { mode: 'lite', reason: 'no hardware WebGL2', reducedMotion, capture }
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
        gl.getExtension('WEBGL_lose_context')?.loseContext()
        if (SOFTWARE.test(renderer)) return { mode: 'lite', reason: `software graphics (${renderer})`, reducedMotion, capture }
    }
    catch {
        return { mode: 'lite', reason: 'WebGL error', reducedMotion, capture }
    }
    return { mode: 'live', reason: 'capable device', reducedMotion, capture }
}
