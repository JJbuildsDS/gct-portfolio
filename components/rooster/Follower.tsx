'use client'

// The rooster that travels down the page with the visitor.
//
// The page marks places it may stand with [data-perch]: the rule above every
// project, the top edge of every media strip, the pill box in About and the
// big wordmark in the footer. None of them has text on it. Beside each section
// heading it leans in from the right edge of the window instead, larger.
//
// As the page scrolls the rooster runs along the perch it is on. When that
// perch leaves the comfortable part of the window it ducks behind the edge and
// turns up at the next one, running in along an empty rule or popping up from
// behind a strip, so it never crosses copy or images. It never catches clicks
// or holds the scroll. With reduced motion it does not appear.
// tools/site/overlap.mjs measures that nothing is covered.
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

/** How far down it goes to be out of sight, in rooster heights. */
const SUNK = 1.16

type Mode = 'away' | 'run-in' | 'pop' | 'stand' | 'duck' | 'slide'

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
            fromSink: 0,
            sink: 0, // 0 standing on the edge, 1 hidden behind it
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

        /** Playback rate that keeps the feet with the ground, for a speed in px a second. */
        const pace = (v: number) => Math.min(2.4, Math.max(0.3, v / (size * 2)))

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
                    if (y < size * (leans(p) ? big : 1) + 12 || y > vh + (leans(p) ? size * 0.7 : -24)) continue
                    const d = Math.abs(y - vh * 0.6) - (p === s.perch ? vh * 0.16 : 0) - (leans(p) ? vh * 0.2 : 0)
                    if (d < score) {
                        score = d
                        best = p
                    }
                }
            }

            const go = (mode: Mode) => {
                s.mode = mode
                s.t = 0
                s.gag = -1
                s.fromX = s.x
                s.fromSink = s.sink
            }
            const arrive = (p: HTMLElement) => {
                const to = spot(p)
                s.perch = p
                s.y = to.y
                s.vx = 0
                s.settled = 0
                if (p.dataset.perch === 'rule' || leans(p)) {
                    // The band above a rule is empty from edge to edge, so it can run in.
                    const side = leans(p) || to.x > vw / 2 ? 1 : -1
                    s.x = side > 0 ? vw + size * (leans(p) ? 2 : 1) : -size
                    s.sink = 0
                    s.lean = leans(p) ? 1 : 0
                    s.yaw = -side * SIDE
                    go('run-in')
                    s.dur = Math.min(0.7, Math.max(0.35, Math.abs(to.x - s.x) / 1200))
                } else {
                    s.x = to.x
                    s.sink = 1
                    s.lean = 0
                    s.yaw = 0.35
                    go('pop')
                }
            }
            const next = () => {
                if (best) arrive(best)
                else s.mode = 'away'
            }
            const shown = s.mode === 'run-in' || s.mode === 'pop' || s.mode === 'stand'
            if (s.mode === 'away' && best) arrive(best)
            else if (shown && best !== s.perch) go(leans(s.perch) ? 'slide' : 'duck')

            let clip: Clip = 'Idle'
            let clipTime: number | null = null
            let rate = 1
            let yaw = 0.35
            s.lift = 0

            if (s.mode === 'run-in' && s.perch) {
                s.t += dt
                const p = Math.min(1, s.t / s.dur)
                const to = spot(s.perch)
                s.x = s.fromX + (to.x - s.fromX) * (1 - (1 - p) * (1 - p))
                s.y = to.y
                clip = 'Run'
                rate = pace((2 * Math.abs(to.x - s.fromX) * (1 - p)) / s.dur)
                yaw = to.x >= s.fromX ? SIDE : -SIDE
                if (p >= 1) s.mode = 'stand'
            } else if (s.mode === 'pop' && s.perch) {
                // Up from behind the edge it stands on, with a small hop at the top.
                s.t += dt
                const p = Math.min(1, s.t / 0.36)
                const up = 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2)
                const to = spot(s.perch)
                s.x = to.x
                s.y = to.y
                s.sink = Math.max(0, 1 - up)
                s.lift = Math.max(0, up - 1) * size * 0.8
                if (p >= 1) {
                    s.mode = 'stand'
                    const strip = s.perch.dataset.strip
                    if (strip) shove(strip, s.perch.dataset.dir === '-1' ? -1 : 1)
                }
            } else if (s.mode === 'duck' && s.perch) {
                // Down behind the same edge. Nothing below it is ever covered.
                s.t += dt
                const p = Math.min(1, s.t / 0.2)
                s.y = spot(s.perch).y
                s.sink = s.fromSink + (1 - s.fromSink) * p * p
                if (p >= 1) next()
            } else if (s.mode === 'slide' && s.perch) {
                s.t += dt
                s.y = spot(s.perch).y
                s.x += (300 + 5200 * s.t) * dt
                clip = 'Run'
                rate = pace(300 + 5200 * s.t)
                yaw = SIDE
                if (s.x > vw + size * 2) next()
            } else if (s.mode === 'stand' && s.perch) {
                const to = spot(s.perch)
                const before = s.x
                s.x = damp(s.x, to.x, 9, dt)
                s.y = to.y
                s.vx = damp(s.vx, dt ? (s.x - before) / dt : 0, 14, dt)
                if (Math.abs(s.vx) > 22) {
                    clip = 'Run'
                    rate = pace(Math.abs(s.vx))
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
            }
            if (s.mode === 'away') s.perch = null

            if (s.mode === 'stand' && leans(s.perch)) yaw = LEAN.yaw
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
                el.style.transform = `translate3d(${(s.x - (size * BOX_W) / 2).toFixed(1)}px,${(py - size * (BOX_H - FOOT) + size * 0.02 - s.lift + s.sink * size * SUNK).toFixed(1)}px,0) rotate(${(LEAN.tilt * s.lean).toFixed(2)}deg) scale(${(1 + (big - 1) * s.lean).toFixed(3)})`
                // Cut at the edge while it is below it.
                el.style.clipPath = s.sink > 0 ? `inset(-20% -20% ${(size * (FOOT - 0.03 + s.sink * SUNK)).toFixed(1)}px -20%)` : ''
                const k = Math.max(0, 1 - s.lift / 90) * (1 - s.sink)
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
