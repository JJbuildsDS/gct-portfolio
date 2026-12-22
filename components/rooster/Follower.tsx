'use client'

// The rooster that travels down the page with the visitor.
//
// The page marks places it may stand with [data-perch]: the rule above every
// project, the top edge of every media strip, the pill box in About and the
// big wordmark in the footer. None of them has text on it. Beside each section
// heading it leans in from the right edge of the window instead, larger. As the page scrolls
// the rooster runs along the perch it is on, and when that perch leaves the
// comfortable part of the window it leaps to the next one. It never catches
// clicks and never holds the scroll. With reduced motion it does not appear.
//
// It is placed in page coordinates, so while it stands still the browser's own
// scrolling carries it and it cannot lag behind the content.
import dynamic from 'next/dynamic'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { BOX_H, BOX_W, FOOT, follower } from '@/lib/follower'
import { useReducedMotion } from '@/lib/hooks'
import type { Clip } from '@/lib/roam'
import { shove, stage } from '@/lib/stage'
import { damp, dampAngle } from './math'
import SpriteBody from './SpriteBody'

const LiveBody = dynamic(() => import('./LiveBody'), { ssr: false })

const GAGS: { clip: Clip; dur: number; yaw: number }[] = [
    { clip: 'Wave', dur: 1.5, yaw: 0.35 },
    { clip: 'Karate_Chop', dur: 1.73, yaw: 0.9 },
]
const SIDE = 1.35
const LEAN = { tilt: -15, yaw: -0.45 }

type Mode = 'away' | 'leap' | 'stand' | 'leave'

export default function Follower({ body }: { body: 'live' | 'sprite' | null }) {
    const reduced = useReducedMotion()
    const layer = useRef<HTMLDivElement>(null)
    const box = useRef<HTMLDivElement>(null)
    const shadow = useRef<HTMLDivElement>(null)
    const [running, setRunning] = useState(false)

    useEffect(() => {
        if (reduced || !body) return
        const el = box.current!
        const sh = shadow.current!
        const perches = Array.from(document.querySelectorAll<HTMLElement>('[data-perch]'))
        const hero = document.getElementById('top')

        const s = {
            mode: 'away' as Mode,
            perch: null as HTMLElement | null,
            x: 0,
            y: 0, // feet, window coordinates
            fromX: 0,
            fromY: 0,
            t: 0,
            dur: 0.6,
            yaw: 0,
            vx: 0,
            settled: 0,
            gag: -1,
            gags: 0,
            lift: 0,
            lean: 0, // 0 standing on the page, 1 leaning in from the edge
        }
        let size = 0
        let big = 1.9 // how much larger it is while leaning in
        const measure = () => {
            const w = window.innerWidth
            size = w >= 1024 ? 150 : w >= 768 ? 116 : 84
            big = w >= 768 && w < 1024 ? 1.5 : 1.9
            el.style.width = `${size * BOX_W}px`
            el.style.height = `${size * BOX_H}px`
        }
        measure()
        window.addEventListener('resize', measure)

        const leans = (p: HTMLElement | null) => p?.dataset.perch === 'lean'
        const spot = (p: HTMLElement) => {
            const r = p.getBoundingClientRect()
            if (leans(p)) return { y: r.top, x: document.documentElement.clientWidth - size * 0.1 }
            const vh = window.innerHeight
            const k = Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.72)))
            const pad = Math.min(size * 0.5, r.width / 2)
            const a = r.left + pad
            const b = r.right - pad
            return { y: r.top, x: p.dataset.dir === '-1' ? b + (a - b) * k : a + (b - a) * k }
        }

        const tick = (_: number, deltaMs: number) => {
            const dt = Math.min(0.05, deltaMs / 1000)
            const vh = window.innerHeight
            const vw = document.documentElement.clientWidth
            const gone = stage.heroIsStill ? window.scrollY > (hero?.offsetHeight ?? vh) * 0.45 : stage.exited && stage.heroRoosterGone

            // Choose the perch nearest to a little below the middle.
            let best: HTMLElement | null = null
            let score = Infinity
            if (gone) {
                for (const p of perches) {
                    const y = p.getBoundingClientRect().top
                    if (y < size * (leans(p) ? big : 1) + 12 || y > vh - 24) continue
                    const d = Math.abs(y - vh * 0.6) - (p === s.perch ? vh * 0.16 : 0) - (leans(p) ? vh * 0.2 : 0)
                    if (d < score) {
                        score = d
                        best = p
                    }
                }
            }

            const leapTo = (p: HTMLElement) => {
                const to = spot(p)
                if (s.mode === 'away') {
                    // Come in from the side the hero rooster left by, or the nearest edge.
                    const side = leans(p) ? 1 : s.gags === 0 ? stage.exitSide : to.x > vw / 2 ? 1 : -1
                    s.x = side > 0 ? vw + size * (leans(p) ? 2 : 1) : -size
                    s.lean = leans(p) ? 1 : 0
                    s.y = to.y
                    s.yaw = -side * SIDE
                }
                s.fromX = s.x
                s.fromY = s.y
                s.dur = Math.min(0.85, Math.max(0.45, Math.hypot(to.x - s.x, to.y - s.y) / 1300))
                s.t = 0
                s.mode = 'leap'
                s.perch = p
                s.gag = -1
            }

            if (best && best !== s.perch) leapTo(best)
            else if (!best && (s.mode === 'stand' || s.mode === 'leap')) {
                s.mode = 'leave'
                s.perch = null
                s.t = 0
            }

            let clip: Clip = 'Idle'
            let clipTime: number | null = null
            let rate = 1
            let yaw = 0.35
            s.lift = 0

            if (s.mode === 'leap' && s.perch) {
                s.t += dt
                const p = Math.min(1, s.t / s.dur)
                const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
                const to = spot(s.perch)
                const far = Math.hypot(to.x - s.fromX, to.y - s.fromY)
                s.lift = Math.sin(Math.PI * p) * Math.min(150, 34 + far * 0.14)
                s.x = s.fromX + (to.x - s.fromX) * e
                s.y = s.fromY + (to.y - s.fromY) * e
                clip = 'Run'
                rate = 1.7
                yaw = to.x >= s.fromX ? SIDE : -SIDE
                if (p >= 1) {
                    s.mode = 'stand'
                    s.settled = 0
                    s.vx = 0
                    const strip = s.perch.dataset.strip
                    if (strip) shove(strip, to.x >= s.fromX ? 1 : -1)
                }
            } else if (s.mode === 'stand' && s.perch) {
                const to = spot(s.perch)
                const before = s.x
                s.x = damp(s.x, to.x, 9, dt)
                s.y = to.y
                s.vx = damp(s.vx, dt ? (s.x - before) / dt : 0, 14, dt)
                if (Math.abs(s.vx) > 22) {
                    clip = 'Run'
                    rate = Math.min(2.2, Math.max(0.75, Math.abs(s.vx) / 260))
                    yaw = s.vx > 0 ? SIDE : -SIDE
                    s.settled = 0
                    s.gag = -1
                } else {
                    // Caught up with the visitor: a wave or a chop, then idle.
                    s.settled += dt
                    if (s.gag < 0 && s.settled > 0.7 && s.settled < 1) {
                        s.gag = leans(s.perch) ? 0 : s.gags++ % GAGS.length
                        s.settled = 1
                    }
                    if (s.gag >= 0) {
                        const g = GAGS[s.gag]
                        const at = s.settled - 1
                        if (at < g.dur) {
                            clip = g.clip
                            clipTime = at
                            yaw = g.yaw
                        } else if (s.settled > 1 + g.dur + 6) {
                            s.gag = leans(s.perch) ? 0 : s.gags++ % GAGS.length
                            s.settled = 1
                        }
                    }
                }
            } else if (s.mode === 'leave') {
                s.t += dt
                const side = gone ? (s.x > vw / 2 ? 1 : -1) : stage.exitSide
                s.x += side * (500 + 2200 * s.t) * dt
                s.lift = Math.sin(Math.min(1, s.t / 0.3) * Math.PI) * 26
                clip = 'Run'
                rate = 1.8
                yaw = side * SIDE
                if (s.x < -size * 1.2 || s.x > vw + size * 1.2) s.mode = 'away'
            }

            if (s.mode === 'stand' && leans(s.perch)) yaw = LEAN.yaw
            s.lean = damp(s.lean, leans(s.perch) ? 1 : 0, 9, dt)
            s.yaw = dampAngle(s.yaw, yaw, 13, dt)
            follower.yaw = s.yaw
            follower.clip = clip
            follower.clipTime = clipTime
            follower.runRate = rate
            const visible = s.mode !== 'away'
            if (visible !== follower.visible) {
                follower.visible = visible
                el.style.visibility = visible ? 'visible' : 'hidden'
                setRunning(visible)
            }
            if (visible) {
                const py = s.y + window.scrollY - layer.current!.offsetTop
                el.style.transform = `translate3d(${(s.x - (size * BOX_W) / 2).toFixed(1)}px,${(py - size * (BOX_H - FOOT) + size * 0.02 - s.lift).toFixed(1)}px,0) rotate(${(LEAN.tilt * s.lean).toFixed(2)}deg) scale(${(1 + (big - 1) * s.lean).toFixed(3)})`
                const k = Math.max(0, 1 - s.lift / 90)
                sh.style.transform = `translate(-50%, ${(s.lift).toFixed(1)}px) scale(${(0.5 + 0.5 * k).toFixed(3)})`
                sh.style.opacity = `${(0.2 * k * (1 - s.lean)).toFixed(3)}`
            }
        }
        gsap.ticker.add(tick)
        return () => {
            gsap.ticker.remove(tick)
            window.removeEventListener('resize', measure)
            follower.visible = false
            el.style.visibility = 'hidden'
        }
    }, [reduced, body])

    if (reduced || !body) return null
    return (
        <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-clip">
            <div ref={box} id="follower" className="absolute top-0 left-0 will-change-transform" style={{ visibility: 'hidden', transformOrigin: `50% ${((BOX_H - FOOT) / BOX_H) * 100}%` }}>
                <div ref={shadow} className="absolute left-1/2 h-[5%] w-[34%] rounded-[50%] bg-ink opacity-20" style={{ bottom: `${(FOOT / BOX_H) * 100 - 2.5}%` }} />
                <div className="absolute inset-0">{body === 'live' ? <LiveBody running={running} /> : <SpriteBody />}</div>
            </div>
        </div>
    )
}
