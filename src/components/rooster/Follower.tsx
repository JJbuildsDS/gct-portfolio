'use client'

/**
 * Draws the rooster that follows the scroll: the live model in a small
 * canvas on capable desktops, a sprite sheet on phones and weak machines,
 * nothing at all with reduced motion on. It never takes clicks.
 */
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { getStage, useStage } from '@/lib/stage'
import { FollowerBrain, type FollowerWorld } from './followerBrain'
import type { RoosterClip } from './Rooster'
import type { RoosterPose } from './RoosterStage'
import { SPRITE_CLIPS, SPRITE_COLUMNS, SPRITE_ROWS, SPRITE_URL } from './sprite'

const RoosterStage = dynamic(() => import('./RoosterStage'), { ssr: false })

const DUST = 12
/** Clip lengths in seconds, used until the live model reports its own. */
const DEFAULT_DURATIONS: Partial<Record<RoosterClip, number>> = { Run: 0.5, Idle: 3, Peek: 2, Wave: 2, Karate_Kick: 1.4 }

export function Follower()
{
    const mode = useStage((s) => s.mode)
    if (mode !== 'live' && mode !== 'lite')
        return null
    return <FollowerActor live={mode === 'live'} key={mode} />
}

function FollowerActor({ live }: { live: boolean })
{
    const bodyRef = useRef<HTMLDivElement>(null)
    const shadowRef = useRef<HTMLDivElement>(null)
    const spriteRef = useRef<HTMLDivElement>(null)
    const dustRef = useRef<HTMLDivElement>(null)
    const brain = useRef<FollowerBrain>(null!)
    brain.current ??= new FollowerBrain()
    const durations = useRef<Partial<Record<RoosterClip, number>>>({ ...DEFAULT_DURATIONS })
    const [visible, setVisible] = useState(false)

    useEffect(() =>
    {
        const body = bodyRef.current!
        const shadow = shadowRef.current!
        const dust = Array.from(dustRef.current!.children) as HTMLElement[]
        const strips = Array.from(document.querySelectorAll<HTMLElement>('.strip'))
        const kicked = new WeakSet<HTMLElement>()
        const world: FollowerWorld = {
            width: 0,
            height: 0,
            size: 0,
            nav: { centre: 0, halfWidth: 0, top: 0 },
            durations: durations.current,
            findStrip: () =>
            {
                const strip = strips.find((candidate) =>
                {
                    if (kicked.has(candidate) || candidate.dataset.loops !== 'true')
                        return false
                    const rect = candidate.getBoundingClientRect()
                    return rect.top > 0 && rect.bottom < window.innerHeight + 60
                })
                if (strip)
                    kicked.add(strip)
                return strip ?? null
            },
        }
        const measure = () =>
        {
            world.width = document.documentElement.clientWidth
            world.height = window.innerHeight
            world.size = Math.round(Math.min(Math.max(world.width * 0.135, 112), 210))
            body.parentElement!.style.setProperty('--follower-size', `${world.size}px`)
            const nav = document.getElementById('site-nav')?.getBoundingClientRect()
            if (nav)
                world.nav = { centre: nav.left + nav.width / 2, halfWidth: nav.width / 2, top: nav.top }
        }
        measure()
        window.addEventListener('resize', measure)

        let shown = false
        let dustIndex = 0
        let dustClock = 0
        let lastCell = ''

        const tick = (_: number, deltaMs: number) =>
        {
            const dt = Math.min(deltaMs / 1000, 0.05)
            const f = brain.current.update(dt, getStage().exited, world)
            if (f.visible !== shown)
            {
                shown = f.visible
                body.style.visibility = shadow.style.visibility = shown ? 'visible' : 'hidden'
                setVisible(shown)
            }
            if (!f.visible)
                return
            const flip = f.mirror || (!live && f.facing < 0 && f.clip !== 'Peek') ? -1 : 1
            body.style.transform = `translate3d(${f.x - world.size / 2}px, ${world.size * 0.08 - f.lift}px, 0) scaleX(${flip})`
            const spread = Math.max(1 - f.lift / 160, 0.45)
            shadow.style.transform = `translate3d(${f.x - world.size * 0.26}px, 0, 0) scale(${spread})`
            shadow.style.opacity = String(f.lift > 30 ? 0 : 0.2 * spread)

            if (!live && spriteRef.current)
            {
                const row = SPRITE_CLIPS[f.clip] ?? SPRITE_CLIPS.Wave!
                const duration = world.durations[f.clip] ?? 2
                const p = f.clip === 'Run' || f.clip === 'Idle' ? (f.time / duration) % 1 : Math.min(f.time / duration, 0.999)
                const column = Math.floor(p * SPRITE_COLUMNS)
                const cell = `${(column / (SPRITE_COLUMNS - 1)) * 100}% ${(row / (SPRITE_ROWS - 1)) * 100}%`
                if (cell !== lastCell)
                {
                    spriteRef.current.style.backgroundPosition = cell
                    lastCell = cell
                }
            }

            // Spice kicked up behind it while it runs along the ground
            dustClock += dt
            if (f.speed > 260 && f.lift < 12 && dustClock > 0.055)
            {
                dustClock = 0
                const speck = dust[dustIndex++ % dust.length]
                const size = 5 + Math.random() * 9
                gsap.killTweensOf(speck)
                gsap.set(speck, { x: f.x - f.facing * world.size * 0.16, y: -4, scale: size / 12, opacity: 0.95 })
                gsap.to(speck, {
                    x: `-=${f.facing * (18 + Math.random() * 46)}`,
                    y: -(8 + Math.random() * 30),
                    scale: 0.1,
                    opacity: 0,
                    duration: 0.5 + Math.random() * 0.35,
                    ease: 'power2.out',
                })
            }
        }
        gsap.ticker.add(tick)
        return () =>
        {
            gsap.ticker.remove(tick)
            window.removeEventListener('resize', measure)
            gsap.killTweensOf(dust)
        }
    }, [live])

    // Live model: turn the brain's frame into a pose, cross-fading clips and turns.
    const blend = useRef({ clip: 'Run' as RoosterClip, time: 0, from: 'Run' as RoosterClip, fromTime: 0, mix: 1, yaw: 1.2 })
    const getPose = useCallback((dt: number, modelDurations: Record<RoosterClip, number>): RoosterPose =>
    {
        Object.assign(durations.current, modelDurations)
        const f = brain.current.frame
        const b = blend.current
        if (f.clip !== b.clip)
        {
            b.from = b.clip
            b.fromTime = b.time
            b.clip = f.clip
            b.mix = 0
        }
        b.time = f.time
        b.mix = Math.min(b.mix + dt / 0.16, 1)
        b.yaw += (f.facing * 1.25 - b.yaw) * (1 - Math.exp(-dt * 16))
        const layers = [{ clip: b.clip, time: b.time, weight: b.mix }]
        if (b.mix < 1)
            layers.push({ clip: b.from, time: b.fromTime, weight: 1 - b.mix })
        return { yaw: b.yaw, pitch: 0, layers }
    }, [])

    return (
        <div className="follower" aria-hidden="true">
            <div ref={dustRef}>
                {Array.from({ length: DUST }, (_, i) => <span key={i} className="dust" />)}
            </div>
            <div ref={shadowRef} className="follower-shadow" />
            <div ref={bodyRef} className="follower-body">
                {live
                    ? <RoosterStage active={visible} getPose={getPose} />
                    : <div ref={spriteRef} className="sprite" style={{ backgroundImage: `url(${SPRITE_URL})`, backgroundSize: `${SPRITE_COLUMNS * 100}% ${SPRITE_ROWS * 100}%` }} />}
            </div>
        </div>
    )
}
