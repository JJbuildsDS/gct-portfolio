'use client'

/**
 * Sideways media strip. On desktop it drifts by itself, pauses under the
 * pointer or keyboard focus, and can be dragged, wheeled sideways or moved
 * with the two buttons. On phones, and with reduced motion on, it is a plain
 * swipe row with snap.
 *
 * The rooster can kick it: a `rooster-kick` event on the strip gives the row
 * a shove that dies away in under a second.
 */
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { tileSize, type Tile } from '@/data/projects'

const DRIFT = 26 // px per second

export function Strip({ name, tiles, size = 'regular' }: { name: string, tiles: Tile[], size?: 'regular' | 'small' | 'large' })
{
    const stripRef = useRef<HTMLDivElement>(null)
    const trackRef = useRef<HTMLDivElement>(null)
    const push = useRef<(direction: number) => void>(() => {})

    useEffect(() =>
    {
        const strip = stripRef.current!
        const track = trackRef.current!
        const native = window.matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)')

        let position = 0
        let velocity = 0 // extra speed from drags, buttons and kicks
        let setWidth = 1 // width of one copy of the tiles
        let loops = false
        let hovering = false
        let focused = false
        let dragging = false
        let onScreen = false
        let glide: gsap.core.Tween | null = null

        const measure = () =>
        {
            const first = track.querySelector<HTMLElement>('[data-copy="0"]')
            const second = track.querySelector<HTMLElement>('[data-copy="1"]')
            if (!first || !second)
                return
            const wasLooping = loops
            setWidth = second.offsetLeft - first.offsetLeft
            loops = setWidth > strip.clientWidth * 0.98 && !native.matches
            strip.dataset.loops = String(loops)
            if (!loops && wasLooping)
                position = 0
            if (!loops)
                track.style.transform = ''
        }
        const render = () =>
        {
            if (!loops)
                return
            position = ((position % setWidth) + setWidth) % setWidth
            track.style.transform = `translate3d(${-position}px, 0, 0)`
        }
        const tick = (_: number, deltaMs: number) =>
        {
            if (!loops || !onScreen)
                return
            const dt = Math.min(deltaMs / 1000, 0.05)
            const drift = hovering || focused || dragging ? 0 : DRIFT
            position += (drift + velocity) * dt
            velocity *= Math.exp(-dt * 3.4)
            render()
        }

        const onDown = (event: PointerEvent) =>
        {
            if (!loops || event.button !== 0)
                return
            dragging = true
            glide?.kill()
            velocity = 0
            let lastX = event.clientX
            let lastTime = performance.now()
            strip.classList.add('is-dragging')
            const onMove = (move: PointerEvent) =>
            {
                const now = performance.now()
                const dx = move.clientX - lastX
                position -= dx
                velocity = velocity * 0.6 + (-dx / Math.max(now - lastTime, 1)) * 1000 * 0.4
                lastX = move.clientX
                lastTime = now
                render()
            }
            const onUp = () =>
            {
                dragging = false
                if (performance.now() - lastTime > 80)
                    velocity = 0
                velocity = gsap.utils.clamp(-2600, 2600, velocity)
                strip.classList.remove('is-dragging')
                window.removeEventListener('pointermove', onMove)
                window.removeEventListener('pointerup', onUp)
                window.removeEventListener('pointercancel', onUp)
            }
            window.addEventListener('pointermove', onMove)
            window.addEventListener('pointerup', onUp)
            window.addEventListener('pointercancel', onUp)
        }
        const onWheel = (event: WheelEvent) =>
        {
            if (!loops || Math.abs(event.deltaX) <= Math.abs(event.deltaY))
                return
            event.preventDefault()
            position += event.deltaX
            render()
        }
        const onKick = (event: Event) =>
        {
            velocity += (event as CustomEvent<number>).detail * 1500
        }
        push.current = (direction) =>
        {
            const step = Math.min(strip.clientWidth * 0.6, 520)
            if (!loops)
            {
                strip.scrollBy({ left: direction * step, behavior: 'smooth' })
                return
            }
            glide?.kill()
            const proxy = { value: position }
            let last = position
            glide = gsap.to(proxy, {
                value: position + direction * step,
                duration: 0.6,
                ease: 'power3.out',
                onUpdate: () =>
                {
                    position += proxy.value - last
                    last = proxy.value
                    render()
                },
            })
        }

        const enter = () => { hovering = true }
        const leave = () => { hovering = false }
        const focusIn = () => { focused = true }
        const focusOut = () => { focused = false }
        const wrapper = strip.parentElement!
        const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting }, { rootMargin: '120px' })
        const resize = new ResizeObserver(measure)
        measure()
        observer.observe(strip)
        resize.observe(strip)
        resize.observe(track)
        native.addEventListener('change', measure)
        strip.addEventListener('pointerdown', onDown)
        strip.addEventListener('wheel', onWheel, { passive: false })
        strip.addEventListener('rooster-kick', onKick)
        strip.addEventListener('pointerenter', enter)
        strip.addEventListener('pointerleave', leave)
        wrapper.addEventListener('focusin', focusIn)
        wrapper.addEventListener('focusout', focusOut)
        gsap.ticker.add(tick)
        return () =>
        {
            glide?.kill()
            gsap.ticker.remove(tick)
            observer.disconnect()
            resize.disconnect()
            native.removeEventListener('change', measure)
            strip.removeEventListener('pointerdown', onDown)
            strip.removeEventListener('wheel', onWheel)
            strip.removeEventListener('rooster-kick', onKick)
            strip.removeEventListener('pointerenter', enter)
            strip.removeEventListener('pointerleave', leave)
            wrapper.removeEventListener('focusin', focusIn)
            wrapper.removeEventListener('focusout', focusOut)
        }
    }, [])

    const several = tiles.length > 1
    return (
        <div>
            <div className={`strip ${size === 'regular' ? '' : `is-${size}`} ${several ? '' : 'is-single'}`} ref={stripRef} role="group" aria-label={`${name}, images`}>
                <div className="strip-track" ref={trackRef}>
                    {(several ? [0, 1] : [0]).flatMap((copy) => tiles.map((tile, i) =>
                    {
                        const { width, height } = tileSize(tile.image)
                        return (
                            <figure
                                key={`${copy}-${tile.image}`}
                                className="tile"
                                data-copy={i === 0 ? copy : undefined}
                                aria-hidden={copy === 1 ? true : undefined}
                                style={{ aspectRatio: `${width} / ${height}` }}
                            >
                                {/* Plain img: the files are already sized and compressed, and the strip needs the exact tile width. */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`/site/work/${tile.image}.webp`} alt={copy === 1 ? '' : tile.alt} width={width} height={height} loading="lazy" decoding="async" draggable={false} />
                                {tile.caption && <figcaption>{tile.caption}</figcaption>}
                            </figure>
                        )
                    }))}
                </div>
            </div>
            {several && (
                <div className="wrap">
                    <div className="strip-buttons">
                        <button type="button" className="strip-button" onClick={() => push.current(-1)} aria-label={`${name}: previous images`}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
                        </button>
                        <button type="button" className="strip-button" onClick={() => push.current(1)} aria-label={`${name}: next images`}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
