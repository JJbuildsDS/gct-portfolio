'use client'

/**
 * The hero. A finished still of the set paints first; then either the live
 * 3D scene fades in over it (capable desktops), or a loop filmed from the
 * same scene plays (phones, tablets, weak graphics), or the still stays
 * (reduced motion).
 */
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { site } from '@/lib/brand'
import { setStage, useStage } from '@/lib/stage'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

export function Hero()
{
    const mode = useStage((s) => s.mode)
    const [ready, setReady] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [inView, setInView] = useState(true)
    const sectionRef = useRef<HTMLElement>(null)
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() =>
    {
        const observer = new IntersectionObserver(([entry]) =>
        {
            setInView(entry.isIntersecting)
            setStage({ heroInView: entry.isIntersecting })
        })
        observer.observe(sectionRef.current!)
        return () => observer.disconnect()
    }, [])

    useEffect(() =>
    {
        const video = videoRef.current
        if (!video)
            return
        if (inView)
            void video.play().catch(() => {}) // autoplay refused: the still stays, which is fine
        else
            video.pause()
    }, [inView, mode])

    const onSlow = useCallback(() => setStage({ mode: 'lite' }), [])
    const onFirstFrame = useCallback(() => setReady(true), [])
    const covered = (mode === 'live' && ready) || (mode === 'lite' && playing)

    return (
        <section className="hero" ref={sectionRef} aria-label="Welcome">
            <div className="wrap hero-top">
                <h1 className="display hero-line">
                    <span>The masala</span> <span>your brand needs.</span>
                </h1>
                <p className="hero-note">{site.name}, Delhi. Branding, social media, film, live and campaigns.</p>
            </div>
            <div className="hero-stage" aria-hidden="true">
                <picture className={`hero-poster ${covered ? 'is-hidden' : ''}`}>
                    <source media="(max-width: 1023px)" srcSet="/site/hero/poster-phone.webp" width={780} height={900} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/site/hero/poster-wide.webp" alt="" width={2000} height={1000} fetchPriority="high" />
                </picture>
                {mode === 'live' && (
                    <div className={`hero-live ${ready ? 'is-ready' : ''}`}>
                        <HeroScene active={inView} onFirstFrame={onFirstFrame} onSlow={onSlow} />
                    </div>
                )}
                {mode === 'lite' && (
                    <video ref={videoRef} className="hero-video" muted loop playsInline autoPlay preload="auto" disablePictureInPicture onPlaying={() => setPlaying(true)}>
                        <source media="(max-width: 1023px)" src="/site/hero/loop-phone.mp4" type="video/mp4" />
                        <source src="/site/hero/loop-wide.mp4" type="video/mp4" />
                    </video>
                )}
            </div>
        </section>
    )
}
