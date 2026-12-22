'use client'

import { useEffect, useRef } from 'react'
import type { Card, Media } from '@/content/types'
import mediaBg from '@/content/media-bg.json'

const bg = mediaBg as Record<string, string>
const DRIFT = 26 // px per second

function Tile({ m, hidden }: { m: Media; hidden?: boolean }) {
    const ratio = m.width / m.height
    // Small sources are never drawn far above their own size: tall and wide tiles are capped.
    const wide = ratio > 2.6
    return (
        <figure className="tile" aria-hidden={hidden || undefined}>
            <div className="tile-box" style={{ background: bg[m.src], padding: wide ? '0 20px' : 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={m.src}
                    alt={hidden ? '' : m.alt}
                    width={m.width}
                    height={m.height}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={{ height: wide ? 'calc(var(--h) * 0.62)' : 'var(--h)', width: 'auto', aspectRatio: `${m.width} / ${m.height}` }}
                />
            </div>
            {m.caption && <figcaption>{m.caption}</figcaption>}
        </figure>
    )
}

const tones: Record<Card['tone'], string> = {
    red: 'bg-red text-cream',
    cream: 'bg-cream-200 text-ink',
    ink: 'bg-ink text-cream',
}

function FactTile({ c }: { c: Card }) {
    return (
        <div className="tile">
            <div className={`tile-box ${tones[c.tone]}`} style={{ width: 'calc(var(--h) * 0.82)' }}>
                <div className="flex h-full w-full flex-col justify-between p-6">
                    <p className="font-body text-lg font-semibold leading-snug">{c.title}</p>
                    {c.swatches ? (
                        <div className="grid flex-1 grid-cols-2 gap-2 pt-5">
                            {c.swatches.map((s) => (
                                <span key={s} className="flex items-end rounded-xl p-3 font-tag text-[13px]" style={{ background: s, color: lum(s) > 0.5 ? 'var(--color-ink)' : 'var(--color-cream)' }}>
                                    {s}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <ul className="font-display text-[clamp(18px,1.55vw,23px)] font-bold leading-[1.35]">
                            {c.lines.map((l) => (
                                <li key={l}>{l}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    )
}
function lum(hex: string) {
    const n = parseInt(hex.slice(1), 16)
    return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255
}

export function Strip({ media, cards = [], label }: { media: Media[]; cards?: Card[]; label: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const push = useRef(0)
    const loop = media.length + cards.length >= 5

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches
        let raf = 0
        let last = 0
        let pos = el.scrollLeft
        let written = pos
        let visible = false
        let hold = false
        let drag: { x: number; start: number; moved: boolean; v: number; t: number } | null = null

        // Width of one full set of tiles, when the strip loops.
        const span = () => {
            const twin = el.querySelector<HTMLElement>('[data-twin]')
            const first = el.firstElementChild as HTMLElement | null
            return twin && first ? twin.offsetLeft - first.offsetLeft : 0
        }
        const step = (now: number) => {
            raf = requestAnimationFrame(step)
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            if (Math.abs(el.scrollLeft - written) > 2) pos = el.scrollLeft // moved by touch, wheel or keys
            if (!drag) {
                const drift = loop && mouse && !still && !hold ? DRIFT : 0
                if (!drift && Math.abs(push.current) < 4) return
                pos += (drift + push.current) * dt
                push.current *= Math.exp(-dt * 2.6)
            }
            const s = loop ? span() : 0
            if (s && mouse) pos = ((pos % s) + s) % s
            pos = Math.max(0, Math.min(pos, el.scrollWidth - el.clientWidth))
            el.scrollLeft = pos
            written = el.scrollLeft
        }
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting === visible) return
            visible = e.isIntersecting
            cancelAnimationFrame(raf)
            if (visible) {
                last = performance.now()
                raf = requestAnimationFrame(step)
            }
        })
        io.observe(el)

        const down = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return
            pos = el.scrollLeft
            drag = { x: e.clientX, start: pos, moved: false, v: 0, t: performance.now() }
            push.current = 0
            el.setPointerCapture(e.pointerId)
            el.classList.add('is-drag')
        }
        const move = (e: PointerEvent) => {
            if (!drag) return
            const dx = e.clientX - drag.x
            const now = performance.now()
            drag.v = drag.v * 0.7 + ((-dx / Math.max(8, now - drag.t)) * 1000) * 0.3
            drag.x = e.clientX
            drag.t = now
            pos -= dx
        }
        const up = () => {
            if (!drag) return
            push.current = performance.now() - drag.t < 80 ? drag.v : 0
            drag = null
            el.classList.remove('is-drag')
        }
        const enter = () => (hold = true)
        const leave = () => (hold = false)
        const kick = () => {
            push.current = 1500
        }
        el.addEventListener('pointerdown', down)
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerup', up)
        el.addEventListener('pointercancel', up)
        el.addEventListener('pointerenter', enter)
        el.addEventListener('pointerleave', leave)
        el.addEventListener('focusin', enter)
        el.addEventListener('focusout', leave)
        const zone = el.closest('[data-rooster="strip"]')
        zone?.addEventListener('rooster:kick', kick)
        return () => {
            cancelAnimationFrame(raf)
            io.disconnect()
            el.removeEventListener('pointerdown', down)
            el.removeEventListener('pointermove', move)
            el.removeEventListener('pointerup', up)
            el.removeEventListener('pointercancel', up)
            el.removeEventListener('pointerenter', enter)
            el.removeEventListener('pointerleave', leave)
            el.removeEventListener('focusin', enter)
            el.removeEventListener('focusout', leave)
            zone?.removeEventListener('rooster:kick', kick)
        }
    }, [loop])

    const go = (dir: number) => {
        const el = ref.current
        if (!el) return
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.scrollLeft += dir * 380
        else push.current = dir * 1050
    }

    const tiles = (
        <>
            {media.map((m) => <Tile key={m.src} m={m} />)}
            {cards.map((c) => <FactTile key={c.title} c={c} />)}
        </>
    )
    return (
        <div data-rooster="strip" role="group" aria-label={label}>
            <div ref={ref} className="strip" tabIndex={0} aria-label={`${label}, scrolls sideways`}>
                {tiles}
                {loop && (
                    <div data-twin className="hidden gap-3 lg:flex" aria-hidden="true">
                        {media.map((m) => <Tile key={m.src} m={m} hidden />)}
                        {cards.map((c) => <FactTile key={c.title} c={c} />)}
                    </div>
                )}
            </div>
            {media.length + cards.length > 2 && (
                <div className="wrap mt-4 hidden justify-end gap-2 lg:flex">
                    <button type="button" className="round" onClick={() => go(-1)} aria-label={`Previous, ${label}`}><Arrow flip /></button>
                    <button type="button" className="round" onClick={() => go(1)} aria-label={`Next, ${label}`}><Arrow /></button>
                </div>
            )}
        </div>
    )
}

function Arrow({ flip }: { flip?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    )
}
