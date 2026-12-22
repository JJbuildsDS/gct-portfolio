'use client'

// The sideways media strip. With a mouse it drifts, loops, drags with a little
// inertia and stops under the pointer. On touch it is a plain swipe row with
// snap. Previous and next buttons work for everyone. The rooster can shove it.
import { useEffect, useRef } from 'react'
import type { Tile } from '@/content/projects'
import { useMedia, useReducedMotion } from '@/lib/hooks'
import { onShove } from '@/lib/stage'
import TileView from './TileView'

const DRIFT = 26 // px per second

export default function Strip({ id, name, tiles, dark, landscape }: { id: string; name: string; tiles: Tile[]; dark?: boolean; landscape?: boolean }) {
    const fine = useMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)')
    const reduced = useReducedMotion()
    const still = tiles.length < 4
    const loop = fine && !still
    const view = useRef<HTMLDivElement>(null)
    const track = useRef<HTMLDivElement>(null)
    const motion = useRef({ x: 0, v: 0, goal: null as number | null, set: 0, hold: false, drag: false })

    useEffect(() => {
        const v = view.current
        const tr = track.current
        if (!loop || !v || !tr) return
        const m = motion.current
        v.scrollLeft = 0
        const measure = () => {
            const first = tr.children[0] as HTMLElement
            const second = tr.children[tiles.length] as HTMLElement
            m.set = second.offsetLeft - first.offsetLeft
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(tr)

        let raf = 0
        let last = performance.now()
        const frame = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            if (m.goal !== null) {
                const step = (m.goal - m.x) * (1 - Math.exp(-8 * dt))
                m.x += step
                if (Math.abs(m.goal - m.x) < 0.5) m.goal = null
            } else if (!m.drag) {
                m.v *= Math.exp(-3 * dt)
                m.x += m.v * dt
                if (!m.hold && !reduced) m.x -= DRIFT * dt
            }
            if (m.set) {
                const wrapped = (((m.x % m.set) + m.set) % m.set) - m.set
                if (m.goal !== null) m.goal += wrapped - m.x
                m.x = wrapped
            }
            tr.style.transform = `translate3d(${m.x.toFixed(2)}px,0,0)`
            raf = requestAnimationFrame(frame)
        }
        const io = new IntersectionObserver(([e]) => {
            cancelAnimationFrame(raf)
            if (e.isIntersecting) {
                last = performance.now()
                raf = requestAnimationFrame(frame)
            }
        })
        io.observe(v)

        let px = 0
        let pt = 0
        const down = (e: PointerEvent) => {
            if (e.button) return
            m.drag = true
            m.goal = null
            m.v = 0
            px = e.clientX
            pt = e.timeStamp
            v.setPointerCapture(e.pointerId)
        }
        const move = (e: PointerEvent) => {
            if (!m.drag) return
            const dx = e.clientX - px
            m.x += dx
            m.v = m.v * 0.6 + ((dx / Math.max(1, e.timeStamp - pt)) * 1000) * 0.4
            px = e.clientX
            pt = e.timeStamp
        }
        const up = () => {
            m.drag = false
        }
        const enter = () => (m.hold = true)
        const leave = () => (m.hold = v.contains(document.activeElement))
        const focus = () => (m.hold = true)
        const wheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
            e.preventDefault()
            m.goal = null
            m.x -= e.deltaX
        }
        v.addEventListener('pointerdown', down)
        v.addEventListener('pointermove', move)
        v.addEventListener('pointerup', up)
        v.addEventListener('pointercancel', up)
        v.addEventListener('pointerenter', enter)
        v.addEventListener('pointerleave', leave)
        v.addEventListener('focusin', focus)
        v.addEventListener('focusout', leave)
        v.addEventListener('wheel', wheel, { passive: false })
        const offShove = onShove(id, (dir) => {
            m.goal = null
            m.v = dir * 900
        })
        return () => {
            cancelAnimationFrame(raf)
            io.disconnect()
            ro.disconnect()
            offShove()
            tr.style.transform = ''
            v.removeEventListener('pointerdown', down)
            v.removeEventListener('pointermove', move)
            v.removeEventListener('pointerup', up)
            v.removeEventListener('pointercancel', up)
            v.removeEventListener('pointerenter', enter)
            v.removeEventListener('pointerleave', leave)
            v.removeEventListener('focusin', focus)
            v.removeEventListener('focusout', leave)
            v.removeEventListener('wheel', wheel)
        }
    }, [loop, reduced, id, tiles.length])

    const step = (dir: 1 | -1) => {
        const tr = track.current
        const v = view.current
        if (!tr || !v) return
        const tileW = (tr.children[0] as HTMLElement).offsetWidth + 12
        if (loop) {
            const m = motion.current
            m.v = 0
            m.goal = (m.goal ?? m.x) - dir * tileW
        } else {
            v.scrollBy({ left: dir * Math.min(tileW, v.clientWidth * 0.8), behavior: reduced ? 'auto' : 'smooth' })
        }
    }

    const cols = loop ? [0, 1, 2] : [0]
    const button = `grid size-11 place-items-center rounded-full border-2 transition-colors duration-200 ${dark ? 'border-cream text-cream hover:bg-cream hover:text-ink' : 'border-ink text-ink hover:bg-ink hover:text-cream'}`
    return (
        <div>
            <div
                ref={view}
                role="group"
                aria-label={`${name}, project images`}
                tabIndex={still ? undefined : 0}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                        e.preventDefault()
                        step(e.key === 'ArrowRight' ? 1 : -1)
                    }
                }}
                className={`strip ${landscape ? 'strip-low' : ''} ${loop ? 'cursor-grab overflow-hidden active:cursor-grabbing' : 'overflow-x-auto'}`}
            >
                <div ref={track} className="flex h-[var(--strip)] w-max gap-3 px-[var(--gutter)] will-change-transform select-none">
                    {cols.map((c) =>
                        tiles.map((tile, i) => (
                            <div key={`${c}-${i}`} className="strip-tile h-full shrink-0" aria-hidden={c > 0 || undefined}>
                                <TileView tile={tile} dark={dark} />
                            </div>
                        )),
                    )}
                </div>
            </div>
            {!still && (
                <div className="wrap mt-4 flex gap-2">
                    <button type="button" aria-label={`Previous images, ${name}`} onClick={() => step(-1)} className={button}>
                        <Arrow flip />
                    </button>
                    <button type="button" aria-label={`Next images, ${name}`} onClick={() => step(1)} className={button}>
                        <Arrow />
                    </button>
                </div>
            )}
        </div>
    )
}

function Arrow({ flip }: { flip?: boolean }) {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={flip ? 'rotate-180' : undefined}>
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    )
}
