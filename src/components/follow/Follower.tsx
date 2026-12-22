'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { CLIP_SECONDS, type RoosterClip } from '@/components/rooster/clips'
import type { Puppet } from '@/components/rooster/FollowerCanvas'
import { SPRITE, drawSprite, type SpriteRow } from '@/components/rooster/sprite'
import { stage } from '@/lib/stage'
import { useHeroMode, useReducedMotion } from '@/lib/useStage'
import { buildPath, footprints, spotAt, type Path, type Print, type Spot } from './path'

const FollowerCanvas = dynamic(() => import('@/components/rooster/FollowerCanvas'), { ssr: false })

const BOX_H = 300
const BOX_W = Math.round((BOX_H * SPRITE.cellW) / SPRITE.cellH)
/** How much of the box the rooster fills on the path, and at the end of the page. */
const SMALL = 0.74
/** In a narrower margin he gets smaller, so he stays clear of the text. */
const fit = (margin: number) => Math.min(SMALL, margin * 0.0056)
const PLAYS: RoosterClip[] = ['Karate_Punch', 'Wave', 'Karate_Chop', 'Karate_Bow']

/**
 * The rooster that follows the reader down the page, on screens with margins
 * wide enough to run in (1024 px and up). Capable machines get the live 3D
 * model in a small canvas; weaker ones get the same rooster as a sprite.
 */
export function Follower() {
    const mode = useHeroMode()
    const reduced = useReducedMotion()
    const [wide, setWide] = useState(false)
    const [prints, setPrints] = useState<Print[]>([])
    const [size, setSize] = useState({ w: 0, h: 0 })
    const [near, setNear] = useState(false)
    const box = useRef<HTMLDivElement>(null)
    const sprite = useRef<HTMLDivElement>(null)
    const marks = useRef<SVGGElement>(null)
    const path = useRef<Path | null>(null)
    const printsRef = useRef<Print[]>([])
    const small = useRef(SMALL)
    const puppet = useRef<Puppet>({ clip: 'Idle', turn: 0, speed: 1, yaw: 0, lookX: 0, lookY: 0, scale: SMALL, visible: false })

    const enabled = wide && !reduced && mode !== 'pending' && !stage.capture
    const live = mode === 'live'

    useEffect(() => {
        const query = window.matchMedia('(min-width: 1024px)')
        const update = () => setWide(query.matches)
        update()
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
    }, [])

    // Measure the lanes whenever the page changes shape.
    useEffect(() => {
        if (!enabled) return
        const page = document.getElementById('page')
        if (!page) return
        let timer = 0
        const measure = () => {
            const top = page.getBoundingClientRect().top
            const lanes = Array.from(page.querySelectorAll<HTMLElement>('[data-lane]')).map((lane) => {
                const rect = lane.getBoundingClientRect()
                return rect.top - top + rect.height * 0.72
            })
            const end = page.querySelector<HTMLElement>('[data-rooster-end]')
            if (!lanes.length || !end) return
            const endRect = end.getBoundingClientRect()
            const width = page.clientWidth
            const gutter = parseFloat(getComputedStyle(page).getPropertyValue('--lane-x')) || 60
            small.current = fit(gutter * 2)
            const hero = document.getElementById('top')?.offsetHeight ?? 0
            const built = buildPath({
                lanes,
                end: { x: endRect.left + endRect.width / 2, y: endRect.bottom - top - 26 },
                left: gutter,
                right: width - gutter,
                startX: width * 0.5,
                window: Math.min(190, window.innerHeight * 0.22),
                maxFocus: page.offsetHeight - window.innerHeight * 0.4,
            })
            // Nothing before the hero has scrolled away.
            built.min = Math.max(built.min, hero * 0.6)
            path.current = built
            const made = footprints(built, 40)
            printsRef.current = made
            setPrints(made)
            setSize({ w: width, h: page.offsetHeight })
        }
        const later = () => {
            window.clearTimeout(timer)
            timer = window.setTimeout(measure, 120)
        }
        measure()
        const observer = new ResizeObserver(later)
        observer.observe(page)
        window.addEventListener('resize', later)
        return () => {
            window.clearTimeout(timer)
            observer.disconnect()
            window.removeEventListener('resize', later)
        }
    }, [enabled])

    useEffect(() => {
        if (!enabled) return
        const p = puppet.current
        const target: Spot = { x: 0, y: 0, end: 0 }
        const now: Spot = { x: 0, y: 0, end: 0 }
        const s = {
            focus: -1,
            x: 0,
            y: 0,
            speed: 0,
            idle: 0,
            play: 0,
            playIndex: 0,
            clipTime: 0,
            kicked: '',
            kickAt: 0,
            pointerX: 0,
            pointerY: 0,
            shown: 0,
            near: false,
            nudged: '',
            offX: 0,
            offY: 0,
            boost: 0,
        }
        let frame = 0
        let last = performance.now()
        const pointer = (event: PointerEvent) => {
            s.pointerX = event.clientX
            s.pointerY = event.clientY
        }
        window.addEventListener('pointermove', pointer, { passive: true })

        const start = (clip: RoosterClip) => {
            p.clip = clip
            p.turn += 1
            s.play = CLIP_SECONDS[clip]
            s.clipTime = 0
        }
        const press = () => start(PLAYS[s.playIndex++ % PLAYS.length])
        const node = box.current
        node?.addEventListener('click', press)

        const tick = (time: number) => {
            frame = requestAnimationFrame(tick)
            const dt = Math.min(0.05, (time - last) / 1000)
            last = time
            const route = path.current
            const el = box.current
            if (!route || !el || dt === 0) return
            const vh = window.innerHeight
            const goal = window.scrollY + vh * 0.66
            if (s.focus < 0) s.focus = goal
            // Chase the reader. Never fall more than half a screen behind, so a long jump still ends with the rooster in view.
            s.focus += (goal - s.focus) * (1 - Math.exp(-dt * 5.5))
            s.focus = Math.min(goal + vh * 0.55, Math.max(goal - vh * 0.55, s.focus))
            spotAt(route, s.focus, now)
            spotAt(route, goal, target)

            // Take over from the hero rooster where he touched down, then ease onto the path.
            if (stage.landing) {
                s.offX = stage.landing.x - now.x
                s.offY = stage.landing.y - now.y
                s.boost = 1
                s.shown = 1
                s.x = stage.landing.x
                s.y = stage.landing.y
                stage.landing = null
            }
            const ease = Math.exp(-dt * 4)
            s.offX *= ease
            s.offY *= ease
            s.boost *= ease
            now.x += s.offX
            now.y += s.offY

            const dx = now.x - s.x
            const dy = now.y - s.y
            const jumped = s.x === 0 && s.y === 0
            s.x = now.x
            s.y = now.y
            const speed = jumped ? 0 : Math.hypot(dx, dy) / dt
            s.speed += (speed - s.speed) * (1 - Math.exp(-dt * 14))
            const travelling = s.speed > 34

            const screenY = s.y - window.scrollY
            const isNear = screenY > -BOX_H && screenY < vh + BOX_H
            if (isNear !== s.near) {
                s.near = isNear
                setNear(isNear)
            }

            if (travelling) {
                s.idle = 0
                s.play = 0
                if (p.clip !== 'Run') {
                    p.clip = 'Run'
                    p.turn += 1
                    s.clipTime = 0
                }
                p.speed = Math.min(1.9, 0.75 + s.speed / 900)
                if (!jumped && Math.hypot(dx, dy) > 0.2) p.yaw = Math.atan2(dx, dy)
                p.lookX = 0
                p.lookY = 0
            }
            else {
                s.idle += dt
                if (s.play > 0) {
                    s.play -= dt
                    if (s.play <= 0) {
                        p.clip = 'Idle'
                        p.turn += 1
                        s.clipTime = 0
                    }
                }
                else if (p.clip !== 'Idle') {
                    p.clip = 'Idle'
                    p.turn += 1
                    s.clipTime = 0
                }
                // Stand turned a little toward the page, and watch the pointer.
                const inward = s.x < size.w / 2 ? 0.42 : -0.42
                p.yaw = now.end > 0.5 ? -0.3 : inward
                if (p.clip === 'Idle') {
                    p.lookX = Math.max(-0.7, Math.min(0.7, (s.pointerX - s.x) / 700)) - p.yaw * 0.4
                    p.lookY = Math.max(-0.25, Math.min(0.3, (s.pointerY - (screenY - 90)) / 1100))
                }
                // Next to a media strip: one kick, and the strip slides.
                if (s.idle > 1.1 && s.play <= 0 && now.end < 0.5) {
                    for (const [id, strip] of stage.strips) {
                        const rect = strip.element.getBoundingClientRect()
                        if (screenY > rect.top + 30 && screenY < rect.bottom + 70 && s.kicked !== id) {
                            s.kicked = id
                            start('Karate_Kick')
                            p.yaw = s.x < size.w / 2 ? 0.9 : -0.9
                            const push = s.x < size.w / 2 ? 1500 : -1500
                            window.setTimeout(() => stage.strips.get(id)?.nudge(push), 620)
                            break
                        }
                    }
                }
                if (s.idle > 1.2 && now.end > 0.95 && s.kicked !== 'end') {
                    s.kicked = 'end'
                    start('Wave')
                }
                if (s.idle > 7 && s.play <= 0) {
                    s.idle = 1.3
                    press()
                }
            }
            if (travelling && s.idle === 0 && now.end < 0.5 && s.kicked === 'end') s.kicked = ''

            // A strip also takes a small push when the rooster runs past it.
            if (travelling) {
                for (const [id, strip] of stage.strips) {
                    const rect = strip.element.getBoundingClientRect()
                    const inside = screenY > rect.top && screenY < rect.bottom
                    if (inside && s.nudged !== id) {
                        s.nudged = id
                        strip.nudge(s.x < size.w / 2 ? 420 : -420)
                    }
                }
            }

            s.clipTime += dt * (p.clip === 'Run' ? p.speed : 1)
            p.scale = small.current + (1 - small.current) * Math.max(now.end, s.boost * 0.9)
            const visible = stage.mode === 'live' ? stage.heroRooster === 'away' : s.focus > route.min
            s.shown += ((visible ? 1 : 0) - s.shown) * (1 - Math.exp(-dt * 12))
            // Never fully 0, so the browser keeps the canvas ready for the moment he appears.
            el.style.opacity = Math.max(0.004, s.shown).toFixed(3)
            el.style.transform = `translate3d(${(s.x - BOX_W / 2).toFixed(2)}px, ${(s.y - BOX_H * SPRITE.feetY).toFixed(2)}px, 0)`

            const art = sprite.current
            if (art) {
                const yaw = p.yaw
                let row: SpriteRow = 'idle'
                if (p.clip === 'Run') row = Math.abs(Math.sin(yaw)) > 0.6 ? 'side' : Math.cos(yaw) > 0 ? 'front' : 'back'
                else if (p.clip === 'Wave') row = 'wave'
                else if (p.clip !== 'Idle') row = 'kick'
                drawSprite(art, row, s.clipTime, Math.sin(yaw) < -0.1, BOX_W, BOX_H)
                art.style.scale = String(p.scale)
            }

            // Footprints appear behind the rooster and go again when it runs back up.
            const layer = marks.current
            if (layer) {
                const list = printsRef.current
                const children = layer.children
                for (let i = 0; i < children.length && i < list.length; i++) {
                    const on = visible && list[i].focus < s.focus - 14
                    const child = children[i] as SVGElement
                    if ((child.dataset.on === '1') !== on) child.dataset.on = on ? '1' : '0'
                }
            }
        }
        frame = requestAnimationFrame(tick)
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener('pointermove', pointer)
            node?.removeEventListener('click', press)
        }
    }, [enabled, size.w])

    if (!enabled) return null

    return (
        <div className="follower" aria-hidden="true">
            <svg className="follower-prints" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
                <defs>
                    <g id="print">
                        <path d="M0 9V-2M0-1-6-9M0-1V-11M0-1 6-9" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
                    </g>
                </defs>
                <g ref={marks}>
                    {prints.map((print, i) => (
                        <use key={i} href="#print" transform={`translate(${print.x.toFixed(1)} ${print.y.toFixed(1)}) rotate(${print.angle.toFixed(0)})`} data-on="0" />
                    ))}
                </g>
            </svg>
            <div ref={box} className="follower-box" style={{ width: BOX_W, height: BOX_H }}>
                <span className="follower-shadow" />
                {live
                    ? <FollowerCanvas puppet={puppet} running={near} />
                    : <div ref={sprite} className="follower-sprite" style={{ backgroundSize: `${BOX_W * SPRITE.columns}px ${BOX_H * SPRITE.rowCount}px` }} />}
            </div>
        </div>
    )
}
