'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { stage } from '@/lib/stage'
import { setMode, useMode } from '@/lib/mode'
import { Follower } from '../lite/Follower'

const Stage = dynamic(() => import('./Stage'), { ssr: false })

export function StageHost() {
    const mode = useMode()

    useEffect(() => {
        if (mode !== 'live') return
        const root = document.documentElement
        const size = () => {
            stage.heroH = document.getElementById('top')?.offsetHeight ?? innerHeight
            if (innerWidth < 1024) setMode('lite')
        }
        const pointer = (e: PointerEvent) => {
            stage.pointerX = e.clientX / innerWidth
            stage.pointerY = e.clientY / innerHeight
            const near = Math.hypot(e.clientX - stage.rooster.x, e.clientY - stage.rooster.y) < stage.rooster.r
            root.style.cursor = near ? 'pointer' : ''
        }
        const click = (e: MouseEvent) => {
            if ((e.target as HTMLElement).closest('a, button')) return
            if (Math.hypot(e.clientX - stage.rooster.x, e.clientY - stage.rooster.y) < stage.rooster.r) stage.pokes++
        }
        const live = () => (root.dataset.stage = 'live')
        size()
        addEventListener('resize', size)
        addEventListener('pointermove', pointer, { passive: true })
        addEventListener('click', click)
        addEventListener('gct:stage-live', live)
        if (stage.live) live()

        // Smooth scroll runs on the stage's own frame so the page and the scene never drift apart.
        let stop = () => {}
        let gone = false
        import('lenis').then(({ default: Lenis }) => {
            if (gone) return
            const lenis = new Lenis({ autoRaf: false, lerp: 0.12, anchors: true })
            let raf = 0
            const fallback = (t: number) => {
                raf = requestAnimationFrame(fallback)
                if (!stage.live) lenis.raf(t)
            }
            raf = requestAnimationFrame(fallback)
            stage.tick = (t) => stage.live && lenis.raf(t)
            stop = () => {
                cancelAnimationFrame(raf)
                stage.tick = null
                lenis.destroy()
            }
        })
        return () => {
            gone = true
            stop()
            delete root.dataset.stage
            root.style.cursor = ''
            removeEventListener('resize', size)
            removeEventListener('pointermove', pointer)
            removeEventListener('click', click)
            removeEventListener('gct:stage-live', live)
        }
    }, [mode])

    if (mode === 'live') return <div className="stage" aria-hidden="true"><Stage /></div>
    if (mode === 'lite') return <Follower />
    return null
}
