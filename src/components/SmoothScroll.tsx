'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Smooth wheel scrolling on desktop. Phones and reduced motion keep native scrolling.
export function SmoothScroll()
{
    useEffect(() =>
    {
        gsap.registerPlugin(ScrollTrigger)
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const coarse = window.matchMedia('(pointer: coarse)').matches
        if(reduced || coarse)
            return

        const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -24 } })
        lenis.on('scroll', ScrollTrigger.update)
        const tick = (time: number) => lenis.raf(time * 1000)
        gsap.ticker.add(tick)
        gsap.ticker.lagSmoothing(0)

        return () =>
        {
            gsap.ticker.remove(tick)
            lenis.destroy()
        }
    }, [])

    return null
}
