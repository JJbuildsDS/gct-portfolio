'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { RoosterBrain } from './brain'
import { SpriteRooster } from './SpriteRooster'

const Live = dynamic(() => import('./Live'), { ssr: false })

type Mode = 'live' | 'sprite' | 'still'

/** Live 3D on desktop with a working GPU, pre-rendered frames everywhere else. */
function pickMode(): Mode
{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        return 'still'
    const forced = new URLSearchParams(window.location.search).get('rooster')
    if(forced === 'live' || forced === 'sprite')
        return forced
    if(window.matchMedia('(pointer: coarse), (max-width: 1023px)').matches)
        return 'sprite'
    const gl = document.createElement('canvas').getContext('webgl2')
    if(!gl)
        return 'sprite'
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|software|basic render/i.test(name) ? 'sprite' : 'live'
}

export function Rooster()
{
    const [state, setState] = useState<{ mode: Mode; brain: RoosterBrain | null } | null>(null)

    useEffect(() =>
    {
        const start = () =>
        {
            const mode = pickMode()
            const panel = document.querySelector<HTMLElement>('[data-hero-panel]')
            const compact = window.matchMedia('(max-width: 1023px)').matches
            setState({ mode, brain: mode !== 'still' && panel ? new RoosterBrain(panel, compact) : null })
        }
        start()
        // Turning a phone or crossing a breakpoint starts the rooster again in the right mode.
        const queries = ['(prefers-reduced-motion: reduce)', '(max-width: 1023px)'].map((query) => window.matchMedia(query))
        queries.forEach((query) => query.addEventListener('change', start))
        return () => queries.forEach((query) => query.removeEventListener('change', start))
    }, [])

    const brain = state?.brain ?? null
    useEffect(() =>
    {
        if(!brain)
            return
        const onMove = (event: PointerEvent) =>
        {
            if(event.pointerType !== 'mouse')
                return
            brain.setPointer(event.clientX, event.clientY)
            const over = brain.hits(event.clientX, event.clientY)
            document.body.style.cursor = over ? 'pointer' : ''
        }
        const onClick = (event: MouseEvent) =>
        {
            if(!(event.target as Element).closest('a, button'))
                brain.poke(event.clientX, event.clientY)
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('click', onClick)
        return () =>
        {
            document.body.style.cursor = ''
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('click', onClick)
        }
    }, [brain])

    if(!state || !brain)
        return null
    if(state.mode === 'live')
    {
        const forced = new URLSearchParams(window.location.search).has('rooster')
        return <Live brain={brain} onSlow={forced ? undefined : () => setState({ mode: 'sprite', brain })} />
    }
    return <SpriteRooster brain={brain} />
}
