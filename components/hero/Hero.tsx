'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { site } from '@/content/site'
import { asset } from '@/lib/asset'
import { stage } from '@/lib/stage'
import Follower from '@/components/rooster/Follower'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

type Mode = 'pending' | 'live' | 'loop' | 'poster'

/** Live 3D only where it will run well. Everyone else gets the same scene, pre-rendered. */
async function pickMode(): Promise<Mode> {
    const asked = new URLSearchParams(window.location.search).get('hero')
    if (asked === 'live' || asked === 'loop' || asked === 'poster') return asked
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'poster'
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return 'poster'
    if (!window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) return 'loop'
    try {
        const { getGPUTier } = await import('detect-gpu')
        const gpu = await getGPUTier({ benchmarksURL: asset('/gpu') })
        return gpu.tier >= 2 && !gpu.isMobile ? 'live' : 'loop'
    } catch {
        return 'loop'
    }
}

export default function Hero() {
    const [mode, setMode] = useState<Mode>('pending')
    const [ready, setReady] = useState(false)
    const [onScreen, setOnScreen] = useState(true)
    const [wide, setWide] = useState(false)
    const section = useRef<HTMLElement>(null)

    useEffect(() => {
        setWide(window.matchMedia('(min-width: 768px)').matches)
        pickMode().then((m) => {
            stage.heroIsStill = m !== 'live'
            setMode(m)
        })
        const io = new IntersectionObserver(([e]) => {
            setOnScreen(e.isIntersecting)
            // A fast scroll can stop the hero's frames halfway through the exit.
            if (!e.isIntersecting) stage.heroRoosterGone = true
        })
        io.observe(section.current!)
        const scroll = () => {
            stage.exited = window.scrollY > 40
        }
        const point = (e: PointerEvent) => {
            stage.pointerX = (e.clientX / window.innerWidth) * 2 - 1
            stage.pointerY = (e.clientY / window.innerHeight) * 2 - 1
        }
        scroll()
        window.addEventListener('scroll', scroll, { passive: true })
        window.addEventListener('pointermove', point, { passive: true })
        return () => {
            io.disconnect()
            window.removeEventListener('scroll', scroll)
            window.removeEventListener('pointermove', point)
        }
    }, [])

    const still = mode === 'loop' || mode === 'poster'
    const art = asset(wide ? '/hero/wide' : '/hero/tall')

    return (
        <>
            <section ref={section} id="top" aria-labelledby="hero-title" className="relative h-[100svh] max-h-[1100px] min-h-[600px] overflow-hidden lg:min-h-[640px]">
                {/* Phones and tablets: the poster is in the first response. */}
                <picture className="lg:hidden">
                    <source media="(min-width: 1024px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
                    <source media="(min-width: 768px)" srcSet={asset('/hero/wide.webp')} />
                    <img src={asset('/hero/tall.webp')} alt="" fetchPriority="high" className="absolute inset-x-0 bottom-0 h-[74%] w-full object-cover object-bottom md:h-[66%]" />
                </picture>
                {still && wide && <img src={asset('/hero/wide.webp')} alt="" className="absolute inset-0 hidden lg:block size-full object-cover object-bottom" />}
                {mode === 'loop' && (
                    <video
                        key={art}
                        className="hero-video absolute inset-x-0 bottom-0 h-[74%] w-full object-cover object-bottom opacity-0 transition-opacity duration-500 md:h-[66%] lg:h-full"
                        src={`${art}.mp4`}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        aria-hidden
                        onPlaying={(e) => (e.currentTarget.style.opacity = '1')}
                    />
                )}
                {mode === 'live' && (
                    <div className={`absolute inset-0 transition-opacity duration-700 ease-expressive ${ready ? 'opacity-100' : 'opacity-0'}`}>
                        <HeroScene
                            active={onScreen}
                            onReady={() => setReady(true)}
                            onSlow={() => {
                                stage.heroIsStill = true
                                setMode('loop')
                            }}
                        />
                    </div>
                )}
                <div className="wrap relative pt-7 md:pt-10">
                    <h1 id="hero-title" className="display hero-title text-red lg:whitespace-nowrap">
                        The masala <br />
                        your brand <br className="lg:hidden" />
                        needs.
                    </h1>
                    <p className="mt-4 max-w-[34ch] text-base leading-snug md:mt-5 md:text-xl lg:max-w-[18ch] lg:text-lg xl:max-w-[21ch] xl:text-xl">{site.heroSupport}</p>
                </div>
            </section>
            <Follower body={mode === 'pending' ? null : mode === 'live' ? 'live' : mode === 'loop' ? 'sprite' : null} />
        </>
    )
}
