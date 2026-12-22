'use client'

import { useEffect, useRef, useState } from 'react'
import type { Tile } from '@/content/types'
import { stage } from '@/lib/stage'

const DRIFT = 22 // px a second

function TileView({ tile, hidden }: { tile: Tile; hidden?: boolean }) {
    const framed = tile.fit === 'frame'
    return (
        <figure className="strip-tile" aria-hidden={hidden || undefined} data-fit={tile.fit ?? 'cover'} style={{ ['--ratio' as string]: tile.w / tile.h, ['--h' as string]: `${tile.h}px`, background: framed ? tile.ground : undefined }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={`/gct/work/${tile.src}.webp`}
                alt={hidden ? '' : tile.alt}
                width={tile.w}
                height={tile.h}
                loading="lazy"
                decoding="async"
                draggable={false}
            />
        </figure>
    )
}

function Arrow({ flip }: { flip?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    )
}

/**
 * The sideways media strip. With a mouse it drifts on its own, stops under the
 * pointer or keyboard focus, drags, and takes a push from the rooster. On touch
 * screens it is a plain swipe row that snaps to each tile.
 */
export function Strip({ id, tiles, label }: { id: string; tiles: Tile[]; label: string }) {
    const root = useRef<HTMLDivElement>(null)
    const viewport = useRef<HTMLDivElement>(null)
    const track = useRef<HTMLDivElement>(null)
    const [copies, setCopies] = useState(1)
    const [desktop, setDesktop] = useState(false)
    const motion = useRef({ x: 0, v: 0, set: 0, hover: false, drag: false, lastX: 0, lastT: 0, goal: null as number | null, visible: false })

    useEffect(() => {
        const query = window.matchMedia('(min-width: 1024px) and (any-pointer: fine)')
        const update = () => setDesktop(query.matches)
        update()
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
    }, [])

    // Loop only when one set of tiles is wide enough to need it.
    useEffect(() => {
        const node = track.current
        if (!node) return
        const measure = () => {
            const first = node.querySelector<HTMLElement>('[data-set="0"]')
            if (!first) return
            motion.current.set = first.offsetWidth
            setCopies(desktop && first.offsetWidth > window.innerWidth * 0.8 ? Math.ceil(window.innerWidth / first.offsetWidth) + 1 : 1)
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        window.addEventListener('resize', measure)
        return () => {
            observer.disconnect()
            window.removeEventListener('resize', measure)
        }
    }, [desktop])

    useEffect(() => {
        const area = viewport.current
        const node = track.current
        const m = motion.current
        if (!area || !node || !desktop || copies < 2) {
            if (node) node.style.transform = ''
            m.x = 0
            return
        }
        let frame = 0
        let previous = performance.now()
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick)
            const dt = Math.min(0.05, (now - previous) / 1000)
            previous = now
            if (!m.visible) return
            if (!m.drag) {
                if (m.goal !== null) {
                    const step = (m.goal - m.x) * (1 - Math.exp(-dt * 9))
                    m.x += step
                    if (Math.abs(m.goal - m.x) < 0.5) m.goal = null
                }
                else {
                    const drift = m.hover || stage.reducedMotion ? 0 : -DRIFT
                    m.v += (0 - m.v) * (1 - Math.exp(-dt * 2.6))
                    m.x += (m.v + drift) * dt
                }
            }
            if (m.set > 0) {
                const wrap = m.x <= -m.set ? m.set : m.x > 0 ? -m.set : 0
                m.x += wrap
                if (m.goal !== null) m.goal += wrap
            }
            node.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`
        }
        frame = requestAnimationFrame(tick)

        const observer = new IntersectionObserver(([entry]) => { m.visible = entry.isIntersecting })
        observer.observe(area)

        const down = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return
            m.drag = true
            m.goal = null
            m.lastX = event.clientX
            m.lastT = performance.now()
            m.v = 0
            area.setPointerCapture(event.pointerId)
            area.style.cursor = 'grabbing'
        }
        const move = (event: PointerEvent) => {
            if (!m.drag) return
            const now = performance.now()
            const dx = event.clientX - m.lastX
            m.x += dx
            m.v = 0.7 * m.v + 0.3 * (dx / Math.max(0.004, (now - m.lastT) / 1000))
            m.lastX = event.clientX
            m.lastT = now
        }
        const up = () => {
            m.drag = false
            area.style.cursor = ''
        }
        const wheel = (event: WheelEvent) => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
            event.preventDefault()
            m.goal = null
            m.x -= event.deltaX
        }
        const enter = () => { m.hover = true }
        const leave = () => { m.hover = false }
        area.addEventListener('pointerdown', down)
        area.addEventListener('pointermove', move)
        area.addEventListener('pointerup', up)
        area.addEventListener('pointercancel', up)
        area.addEventListener('wheel', wheel, { passive: false })
        area.addEventListener('mouseenter', enter)
        area.addEventListener('mouseleave', leave)
        stage.strips.set(id, { element: area, nudge: (velocity) => { m.goal = null; m.v += velocity } })
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            area.removeEventListener('pointerdown', down)
            area.removeEventListener('pointermove', move)
            area.removeEventListener('pointerup', up)
            area.removeEventListener('pointercancel', up)
            area.removeEventListener('wheel', wheel)
            area.removeEventListener('mouseenter', enter)
            area.removeEventListener('mouseleave', leave)
            stage.strips.delete(id)
        }
    }, [desktop, copies, id])

    const go = (direction: 1 | -1) => {
        const node = track.current
        const area = viewport.current
        if (!node || !area) return
        const step = Math.min(area.clientWidth * 0.6, 520)
        if (desktop && copies > 1) {
            const m = motion.current
            m.v = 0
            m.goal = (m.goal ?? m.x) - direction * step
        }
        else area.scrollBy({ left: direction * step, behavior: stage.reducedMotion ? 'auto' : 'smooth' })
    }

    const looping = desktop && copies > 1
    const single = tiles.length < 2

    return (
        <div ref={root} role="group" aria-roledescription="carousel" aria-label={label} className="relative z-[1]" onFocus={() => { motion.current.hover = true }} onBlur={() => { motion.current.hover = false }}>
            <div ref={viewport} className={`strip-viewport no-scrollbar ${looping ? 'is-looping' : ''}`}>
                <div ref={track} className="strip-track">
                    {Array.from({ length: copies }, (_, copy) => (
                        <div key={copy} data-set={copy} className="strip-set">
                            {tiles.map((tile) => <TileView key={`${copy}-${tile.src}`} tile={tile} hidden={copy > 0} />)}
                        </div>
                    ))}
                </div>
            </div>
            {!single && (
                <div className={`wrap mt-4 justify-end gap-2 ${looping ? 'flex' : 'hidden md:flex'}`}>
                    <button type="button" className="strip-button" aria-label={`Previous, ${label}`} onClick={() => go(-1)}><Arrow flip /></button>
                    <button type="button" className="strip-button" aria-label={`Next, ${label}`} onClick={() => go(1)}><Arrow /></button>
                </div>
            )}
        </div>
    )
}
