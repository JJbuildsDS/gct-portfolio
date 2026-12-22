'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import type { Tile } from '@/content/types'
import { strips, type StripHandle } from '@/rooster/bus'

// The sideways media strip. A native horizontal scroller, so touch, trackpads and
// keyboards work without help. On desktop it drifts slowly, loops, drags with the
// mouse and pauses on hover and focus. On phones it is a plain swipe row with snap.

const DRIFT = 26 // px per second

function TileFigure({ tile, dark, hidden }: { tile: Tile; dark?: boolean; hidden?: boolean })
{
    const image = (
        <div className="tile" style={{ aspectRatio: `${tile.width} / ${tile.height}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tile.src} alt={hidden ? '' : tile.alt} width={tile.width} height={tile.height} loading="lazy" decoding="async" draggable={false} />
        </div>
    )
    return (
        <figure className="flex-none" aria-hidden={hidden || undefined}>
            {tile.href
                ? <a href={tile.href} target="_blank" rel="noopener noreferrer" tabIndex={hidden ? -1 : undefined} className="block rounded-[24px]" aria-label={`${tile.caption ?? tile.alt}. Opens on YouTube`}>{image}</a>
                : image}
            {(tile.caption || tile.meta) && (
                <figcaption className={`t-caption mt-2.5 flex max-w-full flex-wrap gap-x-2 pl-1 ${dark ? 'text-grey-300' : 'text-grey-600'}`}>
                    {tile.caption && <span>{tile.caption}</span>}
                    {tile.meta && <span className={`t-tag ${dark ? 'text-cream' : 'text-ink'}`} style={{ fontSize: 11 }}>{tile.meta}</span>}
                </figcaption>
            )}
        </figure>
    )
}

export function MediaStrip({ tiles, pending, label, dark }: { tiles: Tile[]; pending?: string; label: string; dark?: boolean })
{
    const scroller = useRef<HTMLDivElement>(null)
    const track = useRef<HTMLDivElement>(null)
    const [loop, setLoop] = useState(false)

    useEffect(() =>
    {
        const el = scroller.current
        const trackEl = track.current
        if(!el || !trackEl)
            return

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const fine = window.matchMedia('(pointer: fine)').matches
        const canLoop = fine && !reduced && tiles.length >= 5
        setLoop(canLoop)

        let position = el.scrollLeft
        let velocity = 0 // extra px per second from a rooster hit
        let inView = false
        let hovered = false
        let focused = false
        let dragging = false
        let dragMoved = 0
        let startX = 0
        let startScroll = 0
        let raf = 0
        let last = performance.now()

        const half = () => trackEl.scrollWidth / 2

        const frame = (now: number) =>
        {
            const dt = Math.min((now - last) / 1000, 0.05)
            last = now
            if(inView && !dragging)
            {
                const drift = canLoop && !hovered && !focused ? DRIFT : 0
                if(drift !== 0 || Math.abs(velocity) > 1)
                {
                    // Pick up anything the user scrolled by hand since the last frame.
                    if(Math.abs(el.scrollLeft - position) > 2)
                        position = el.scrollLeft
                    position += (drift + velocity) * dt
                    velocity *= Math.exp(-dt * 2.6)
                    if(canLoop)
                    {
                        if(position >= half())
                            position -= half()
                        else if(position < 0)
                            position += half()
                    }
                    else
                    {
                        position = Math.max(0, Math.min(position, el.scrollWidth - el.clientWidth))
                    }
                    el.scrollLeft = position
                }
            }
            raf = requestAnimationFrame(frame)
        }
        raf = requestAnimationFrame(frame)

        const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting }, { rootMargin: '100px' })
        observer.observe(el)

        const onEnter = () => { hovered = true }
        const onLeave = () => { hovered = false }
        const onFocusIn = () => { focused = true }
        const onFocusOut = () => { focused = false }

        const onPointerDown = (event: PointerEvent) =>
        {
            if(event.pointerType !== 'mouse' || event.button !== 0)
                return
            dragging = true
            dragMoved = 0
            startX = event.clientX
            startScroll = el.scrollLeft
            el.classList.add('is-dragging')
        }
        const onPointerMove = (event: PointerEvent) =>
        {
            if(!dragging)
                return
            const dx = event.clientX - startX
            dragMoved = Math.max(dragMoved, Math.abs(dx))
            let next = startScroll - dx
            if(canLoop)
            {
                const h = half()
                next = ((next % h) + h) % h
            }
            el.scrollLeft = next
            position = next
        }
        const onPointerUp = () =>
        {
            if(!dragging)
                return
            dragging = false
            el.classList.remove('is-dragging')
        }
        const onClick = (event: MouseEvent) =>
        {
            // A drag that ends on a linked tile is not a click.
            if(dragMoved > 6)
            {
                event.preventDefault()
                event.stopPropagation()
            }
            dragMoved = 0
        }

        el.addEventListener('mouseenter', onEnter)
        el.addEventListener('mouseleave', onLeave)
        el.addEventListener('focusin', onFocusIn)
        el.addEventListener('focusout', onFocusOut)
        el.addEventListener('pointerdown', onPointerDown)
        window.addEventListener('pointermove', onPointerMove)
        window.addEventListener('pointerup', onPointerUp)
        el.addEventListener('click', onClick, true)

        const handle: StripHandle = {
            el,
            lastKick: -Infinity,
            boost(direction)
            {
                if(reduced)
                    return
                if(fine)
                {
                    velocity += 1500 * direction
                    gsap.fromTo(trackEl, { skewX: -5 * direction }, { skewX: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)', overwrite: true })
                }
                else
                {
                    el.scrollBy({ left: direction * Math.min(el.clientWidth * 0.7, 300), behavior: 'smooth' })
                }
            },
        }
        strips.add(handle)

        return () =>
        {
            cancelAnimationFrame(raf)
            observer.disconnect()
            strips.delete(handle)
            el.removeEventListener('mouseenter', onEnter)
            el.removeEventListener('mouseleave', onLeave)
            el.removeEventListener('focusin', onFocusIn)
            el.removeEventListener('focusout', onFocusOut)
            el.removeEventListener('pointerdown', onPointerDown)
            window.removeEventListener('pointermove', onPointerMove)
            window.removeEventListener('pointerup', onPointerUp)
            el.removeEventListener('click', onClick, true)
        }
    }, [tiles.length])

    const step = (direction: number) =>
    {
        const el = scroller.current
        if(!el)
            return
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el.scrollBy({ left: direction * Math.min(el.clientWidth * 0.6, 520), behavior: reduced ? 'auto' : 'smooth' })
    }

    const pendingTile = pending && (
        <figure className="flex-none">
            <div className={`tile flex w-[240px] items-end p-5 md:w-[280px] ${dark ? '!bg-grey-800 text-grey-300' : 'text-grey-600'}`}>
                <p className="text-[15px] leading-snug">{pending}</p>
            </div>
        </figure>
    )

    const button = `sticker flex h-11 w-11 items-center justify-center rounded-full bg-cream-50 text-ink transition-transform duration-[120ms] hover:-translate-y-px active:translate-y-0.5 active:shadow-none ${dark ? '!border-cream !shadow-[0_4px_0_0_var(--color-cream)] !bg-ink !text-cream' : ''}`

    return (
        <div className="relative" data-rooster-strip>
            <div ref={scroller} className={`strip ${loop ? '' : 'is-snap'}`} role="group" aria-label={label} tabIndex={0}>
                <div ref={track} className="strip-track" style={loop ? { paddingInline: 0 } : undefined}>
                    <div className={`flex gap-3 ${loop ? 'pr-3' : ''}`}>
                        {tiles.map((tile) => <TileFigure key={tile.src} tile={tile} dark={dark} />)}
                        {pendingTile}
                    </div>
                    {loop && (
                        <div className="flex gap-3 pr-3">
                            {tiles.map((tile) => <TileFigure key={tile.src} tile={tile} dark={dark} hidden />)}
                            {pending && <div aria-hidden="true">{pendingTile}</div>}
                        </div>
                    )}
                </div>
            </div>
            {tiles.length > 2 && (
                <div className="wrap mt-4 flex justify-end gap-2">
                    <button type="button" className={button} onClick={() => step(-1)} aria-label={`Previous in ${label}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
                    </button>
                    <button type="button" className={button} onClick={() => step(1)} aria-label={`Next in ${label}`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
                    </button>
                </div>
            )}
        </div>
    )
}
