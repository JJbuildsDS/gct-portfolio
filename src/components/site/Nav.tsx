'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SPRITE, drawSprite } from '@/components/rooster/sprite'
import { useReducedMotion } from '@/lib/useStage'
import { studio } from '@/content/studio'

const LINKS = [
    { id: 'work', label: 'Work' },
    { id: 'about', label: 'About' },
]

const PERCH_H = 92
const DUCK = PERCH_H * SPRITE.bodyH * 0.5
const PERCH_W = Math.round((PERCH_H * SPRITE.cellW) / SPRITE.cellH)

/**
 * Phones and tablets have no margin to run in, so there the rooster follows by
 * running along the top of the nav pill. Its place on the pill is how far down
 * the page the reader is. When the reader stops he ducks behind the pill, so
 * only his comb and shades show and he covers as little text as possible.
 */
function Perch({ width }: { width: number }) {
    const node = useRef<HTMLDivElement>(null)
    const art = useRef<HTMLDivElement>(null)
    useEffect(() => {
        let frame = 0
        let last = performance.now()
        let x = 0
        let time = 0
        let still = 1
        let left = false
        let shown = -1
        let waved = false
        let duck = DUCK
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick)
            const dt = Math.min(0.05, (now - last) / 1000)
            last = now
            const el = node.current
            const sprite = art.current
            if (!el || !sprite) return
            const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
            const goal = Math.min(1, Math.max(0, window.scrollY / max)) * Math.max(0, width - PERCH_W * 0.5)
            const before = x
            x += (goal - x) * (1 - Math.exp(-dt * 7))
            const speed = Math.abs(x - before) / Math.max(dt, 0.001)
            const wasStill = still > 0.12
            still = speed > 1.2 ? 0 : still + dt
            if (still === 0) left = x < before
            if (wasStill !== still > 0.12) time = 0
            time += dt
            const atEnd = goal / Math.max(1, width - PERCH_W * 0.5) > 0.985
            if (!atEnd) waved = false
            if (still <= 0.12) drawSprite(sprite, 'side', time, left, PERCH_W, PERCH_H)
            else if (atEnd && !waved) {
                drawSprite(sprite, 'wave', time, false, PERCH_W, PERCH_H)
                if (time > 1.5) { waved = true; time = 0 }
            }
            else drawSprite(sprite, 'idle', time, false, PERCH_W, PERCH_H)
            const ducked = still > 0.9 && !(atEnd && !waved)
            duck += ((ducked ? DUCK : 0) - duck) * (1 - Math.exp(-dt * (ducked ? 6 : 16)))
            el.style.transform = `translate3d(${(x - PERCH_W * 0.25).toFixed(1)}px,${duck.toFixed(1)}px,0)`
            // The hero has its own rooster, so this one arrives once the hero has gone.
            const show = window.scrollY > window.innerHeight * 0.55 ? 1 : 0
            if (show !== shown) {
                shown = show
                el.dataset.on = String(show)
            }
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
    }, [width])
    return (
        <div ref={node} className="perch" style={{ width: PERCH_W, height: PERCH_H, top: -PERCH_H * SPRITE.feetY + 1 }} data-on="0" aria-hidden="true">
            <div ref={art} className="perch-sprite" style={{ backgroundSize: `${PERCH_W * SPRITE.columns}px ${PERCH_H * SPRITE.rowCount}px` }} />
        </div>
    )
}

export function Nav() {
    const [active, setActive] = useState('')
    const [small, setSmall] = useState(false)
    const [width, setWidth] = useState(0)
    const bar = useRef<HTMLDivElement>(null)
    const reduced = useReducedMotion()

    useEffect(() => {
        const query = window.matchMedia('(max-width: 1023px)')
        const update = () => {
            setSmall(query.matches)
            setWidth(bar.current?.offsetWidth ?? 0)
        }
        update()
        query.addEventListener('change', update)
        window.addEventListener('resize', update)
        document.fonts?.ready.then(update)
        return () => {
            query.removeEventListener('change', update)
            window.removeEventListener('resize', update)
        }
    }, [])

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger)
        const triggers = ['work', 'about', 'contact'].map((id) => ScrollTrigger.create({
            trigger: `#${id}`,
            start: 'top 55%',
            end: 'bottom 55%',
            onToggle: (self) => setActive((current) => (self.isActive ? id : current === id ? '' : current)),
        }))
        return () => triggers.forEach((trigger) => trigger.kill())
    }, [])

    return (
        <nav className="nav" aria-label="Main">
            <div ref={bar} className="nav-bar">
                {small && !reduced && width > 0 && <Perch width={width} />}
                <a href="#top" className="nav-mark" aria-label={`${studio.name}, back to top`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/gct/brand/roundel.svg" alt="" width={36} height={36} />
                </a>
                <div className="nav-links">
                    {LINKS.map((link) => (
                        <a key={link.id} href={`#${link.id}`} aria-current={active === link.id ? 'true' : undefined}>{link.label}</a>
                    ))}
                </div>
                <a href="#contact" className="nav-action">Contact</a>
            </div>
        </nav>
    )
}
