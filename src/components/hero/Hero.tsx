'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { detectHero, setStage, stage } from '@/lib/stage'
import { useHeroMode, useReducedMotion } from '@/lib/useStage'
import { studio } from '@/content/studio'
import type { HeroLayout } from './HeroScene'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

/** The live canvas reaches this far into the empty lane under the hero (see .lane in globals.css). */
const BELOW = 230

/**
 * The hero. A poster of the street scene paints first. On a capable desktop
 * the live 3D scene fades in over it. Phones, tablets, weak graphics and
 * reduced motion keep the poster, with a short pre-rendered loop where motion
 * is allowed.
 */
export function Hero() {
    const mode = useHeroMode()
    const reducedMotion = useReducedMotion()
    const section = useRef<HTMLElement>(null)
    const video = useRef<HTMLVideoElement>(null)
    const [layout, setLayout] = useState<HeroLayout>('wide')
    const [liveReady, setLiveReady] = useState(false)
    const [inView, setInView] = useState(true)
    const [loop, setLoop] = useState(false)

    useEffect(() => {
        const decide = () => {
            const result = detectHero()
            setStage({ mode: result.mode, modeReason: result.reason, reducedMotion: result.reducedMotion, capture: result.capture })
            const forced = new URLSearchParams(window.location.search).get('layout')
            setLayout(forced === 'tall' || (forced !== 'wide' && window.innerWidth < 768) ? 'tall' : 'wide')
        }
        decide()
        let timer = 0
        const onResize = () => {
            window.clearTimeout(timer)
            timer = window.setTimeout(decide, 200)
        }
        window.addEventListener('resize', onResize)
        return () => {
            window.removeEventListener('resize', onResize)
            window.clearTimeout(timer)
        }
    }, [])

    useEffect(() => {
        const node = section.current
        if (!node) return
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '80px' })
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    // The loop is fetched only after the page has loaded, so it never competes with first paint.
    useEffect(() => {
        if (mode !== 'lite' || reducedMotion) return
        const start = () => setLoop(true)
        if (document.readyState === 'complete') {
            const id = window.setTimeout(start, 300)
            return () => window.clearTimeout(id)
        }
        window.addEventListener('load', start, { once: true })
        return () => window.removeEventListener('load', start)
    }, [mode, reducedMotion])

    useEffect(() => {
        const node = video.current
        if (!node || !loop) return
        if (inView) node.play().catch(() => {})
        else node.pause()
    }, [inView, loop])

    const onReady = useCallback(() => setLiveReady(true), [])
    const onWeak = useCallback(() => {
        if (stage.capture || stage.modeReason === 'forced by address') return
        setStage({ mode: 'lite', modeReason: 'low frame rate' })
        setLiveReady(false)
    }, [])

    const capture = stage.capture === 'hero'

    return (
        <section ref={section} id="top" className="hero relative z-[2] flex flex-col bg-cream" data-hero-mode={mode}>
            <div className="wrap relative z-10 flex items-start justify-between pt-6 md:pt-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/gct/brand/gct-lockup-horizontal.png" alt="Studio GCT" width={937} height={160} className="h-7 w-auto md:h-8" />
                <a href={`mailto:${studio.email}`} className="hidden text-[14px] font-semibold underline-offset-4 hover:underline md:block">
                    {studio.email}
                </a>
            </div>

            <div className="wrap pointer-events-none relative z-10 mt-4 flex flex-col gap-2 md:mt-6 md:flex-row md:items-start md:justify-between md:gap-8" style={{ animation: 'hero-settle 600ms var(--ease-expressive) both' }}>
                <h1 className="display hero-title max-w-[12ch] text-red md:max-w-none md:shrink-0 md:whitespace-nowrap">
                    The masala your <br className="hidden md:block" />brand needs.
                </h1>
                <p className="max-w-[36ch] text-[15px] leading-[1.35] md:max-w-[24ch] md:pt-2 md:text-[18px]">{studio.heroLine}</p>
            </div>

            {/* The stage keeps one shape per layout, so the poster, the loop and the live scene line up exactly. */}
            <div className="hero-stage pointer-events-none absolute z-0" data-layout={layout} data-capture={capture ? 'hero' : undefined} id="hero-stage">
                {!capture && (
                    <picture>
                        <source media="(max-width: 767px)" srcSet="/gct/hero/poster-tall.webp" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src="/gct/hero/poster-wide.webp"
                            alt="A small street food stall in Delhi, built as a chunky toy set: a wooden cart under a red and cream awning, a clay oven, a gas cylinder and a string of bulbs. The GCT rooster, in sunglasses, stands out front."
                            className="absolute inset-0 h-full w-full object-contain"
                            fetchPriority="high"
                            decoding="async"
                        />
                    </picture>
                )}
                {mode === 'lite' && loop && !reducedMotion && (
                    <video
                        ref={video}
                        className="hero-loop absolute inset-0 h-full w-full object-contain"
                        muted
                        loop
                        playsInline
                        autoPlay
                        preload="auto"
                        aria-hidden="true"
                        tabIndex={-1}
                    >
                        <source src={layout === 'tall' ? '/gct/hero/loop-tall.mp4' : '/gct/hero/loop-wide.mp4'} type="video/mp4" />
                    </video>
                )}
                {mode === 'live' && (
                    <div className="absolute inset-0 transition-opacity duration-500" style={{ opacity: liveReady ? 1 : 0 }}>
                        {!capture && <div className="absolute inset-0 bg-cream" />}
                        <div className="absolute inset-x-0 top-0" style={{ bottom: capture ? 0 : -BELOW }}>
                        <HeroScene layout={layout} below={capture ? 0 : BELOW} active={inView} onReady={onReady} onWeak={onWeak} />
                        </div>
                    </div>
                )}
            </div>
        </section>
    )
}
