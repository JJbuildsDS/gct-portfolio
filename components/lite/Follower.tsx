'use client'

import { useEffect, useRef } from 'react'
import sheet from '@/public/site/hero/sprites.json'

type Clip = { row: number; frames: number; fps: number }
const clips = sheet.clips as Record<'idle' | 'down' | 'up' | 'wave' | 'kick', Clip>

/** The rooster as a sprite sheet: runs while the page moves, stands when it stops. */
export function Follower() {
    const ref = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const el = ref.current
        const sprite = el?.firstElementChild as HTMLElement | null
        if (!el || !sprite) return
        let raf = 0
        let clip: keyof typeof clips = 'idle'
        let since = 0
        let lastY = scrollY
        let v = 0
        let last = performance.now()
        let idle = 0
        let shown = ''
        let swap = 0
        const bands = Array.from(document.querySelectorAll<HTMLElement>('.crossing'))
        const show = (now: number) => {
            const c = clips[clip]
            const i = Math.floor(((now - since) / 1000) * c.fps)
            const f = clip === 'wave' || clip === 'kick' ? Math.min(i, c.frames - 1) : i % c.frames
            const pos = `${(f / (sheet.cols - 1)) * 100}% ${(c.row / (sheet.rows - 1)) * 100}%`
            if (pos !== shown) sprite.style.backgroundPosition = shown = pos
            return i >= c.frames
        }
        const set = (next: keyof typeof clips, now: number) => {
            if (clip === next) return
            clip = next
            since = now
        }
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop)
            const dt = Math.max(1, now - last)
            last = now
            const y = scrollY
            v += (((y - lastY) / dt) * 1000 - v) * 0.2
            lastY = y
            const feet = innerHeight * 0.74
            let side = 'right'
            for (const b of bands) if (b.offsetParent && b.getBoundingClientRect().top < feet) side = b.dataset.to ?? side
            if (side !== el.dataset.side && !swap) {
                swap = now + 260 // steps out, then comes back on the other side of the path
            } else if (swap && now > swap) {
                swap = 0
                el.dataset.side = side
            }
            el.classList.toggle('is-out', y > innerHeight * 0.45 && !swap)
            const ended = show(now)
            if (Math.abs(v) > 60) {
                idle = 0
                set(v > 0 ? 'down' : 'up', now)
            } else if (clip === 'down' || clip === 'up') set('idle', now)
            else if ((clip === 'wave' || clip === 'kick') && ended) set('idle', now)
            else if (clip === 'idle') {
                idle += dt
                if (idle > 6000) {
                    idle = 0
                    set(Math.random() < 0.6 ? 'wave' : 'kick', now)
                }
            }
        }
        raf = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(raf)
    }, [])
    return (
        <div ref={ref} className="follower" data-side="right" aria-hidden="true">
            <span style={{ backgroundImage: 'url(/site/hero/sprites.webp)', backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%` }} />
        </div>
    )
}
