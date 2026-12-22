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
import { getStage, leap, setStage, useStage } from '@/lib/stage'
import pathPhone from '@/data/hero-loop-phone.json'
import pathWide from '@/data/hero-loop-wide.json'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

export function Hero()
{
    const mode = useStage((s) => s.mode)
    const exited = useStage((s) => s.exited)
    const [ready, setReady] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [inView, setInView] = useState(true)
    const [empty, setEmpty] = useState(false)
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
        if (inView && !getStage().exited)
            void video.play().catch(() => {}) // autoplay refused: the still stays, which is fine
        else
            video.pause()
    }, [inView, mode])

    // Filmed hero: when the visitor scrolls, show the set with nobody on it and
    // hand the rooster over to the follower at the exact spot it stood on.
    useEffect(() =>
    {
        const video = videoRef.current
        if (mode !== 'lite' || !video)
            return
        if (exited)
        {
            const rect = video.getBoundingClientRect()
            if (rect.bottom > 0 && !video.paused && video.videoWidth)
            {
                const path = video.videoWidth / video.videoHeight > 1.5 ? pathWide : pathPhone
                const [x, y] = path[Math.floor((video.currentTime / video.duration) * path.length) % path.length]
                // object-fit: cover, so the film may be wider or taller than its box
                const scale = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight)
                leap.from = {
                    x: rect.left + rect.width / 2 + (x - 0.5) * video.videoWidth * scale,
                    y: rect.top + rect.height / 2 + (y - 0.5) * video.videoHeight * scale,
                }
            }
            setEmpty(true)
            video.pause()
            return
        }
        leap.from = null
        const timer = setTimeout(() =>
        {
            video.currentTime = 0
            setEmpty(false)
            if (getStage().heroInView)
                void video.play().catch(() => {})
        }, 550)
        return () => clearTimeout(timer)
    }, [exited, mode])

    // A slow frame rate swaps the live set for the film, unless ?hero=live asks to keep it.
    const onSlow = useCallback(() =>
    {
        if (new URLSearchParams(window.location.search).get('hero') !== 'live')
            setStage({ mode: 'lite' })
    }, [])
    const onFirstFrame = useCallback(() => setReady(true), [])
    const covered = (mode === 'live' && ready) || (mode === 'lite' && playing)

    return (
        <section className="hero" ref={sectionRef} aria-label="Welcome">
            <div className="wrap hero-top">
                <h1 className="display hero-line">
                    <span>The masala</span> <span>your brand <b>needs.</b></span>
                </h1>
                <p className="hero-note">{site.name}, Delhi. Branding, social media, film, live and campaigns.</p>
            </div>
            <div className="hero-stage" aria-hidden="true">
                <picture className={`hero-poster ${covered ? 'is-hidden' : ''}`}>
                    <source media="(max-width: 1023px)" srcSet="/site/hero/poster-phone.webp" width={780} height={900} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/site/hero/poster-wide.webp" alt="" width={2700} height={900} fetchPriority="high" />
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
                {mode === 'lite' && (
                    <picture className={`hero-poster hero-empty ${empty ? '' : 'is-hidden'}`}>
                        <source media="(max-width: 1023px)" srcSet="/site/hero/empty-phone.webp" width={780} height={900} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/site/hero/empty-wide.webp" alt="" width={2700} height={900} />
                    </picture>
                )}
            </div>
        </section>
    )
}
