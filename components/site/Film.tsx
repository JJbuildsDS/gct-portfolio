'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/** The black Film room. Two red curtains part as it arrives. */
export function FilmRoom({ children }: { children: React.ReactNode }) {
    const root = useRef<HTMLElement>(null)
    useGSAP(
        () => {
            gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
                const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 15%', scrub: 0.4 } })
                tl.to('.curtain-l', { xPercent: -104, ease: 'none' }, 0).to('.curtain-r', { xPercent: 104, ease: 'none' }, 0)
            })
        },
        { scope: root },
    )
    return (
        <section ref={root} id="film" className="on-black relative overflow-clip bg-ink pt-20 text-cream lg:pt-28" data-rooster="film" aria-labelledby="film-title">
            {children}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[70svh] motion-reduce:hidden" aria-hidden="true">
                <div className="curtain-l absolute inset-y-0 left-0 w-[51%] bg-red" style={{ borderBottomRightRadius: '100% 90%' }} />
                <div className="curtain-r absolute inset-y-0 right-0 w-[51%] bg-red" style={{ borderBottomLeftRadius: '100% 90%' }} />
            </div>
        </section>
    )
}
