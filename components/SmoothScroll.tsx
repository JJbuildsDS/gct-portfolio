'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect } from 'react'
import { useMedia, useReducedMotion } from '@/lib/hooks'

/** Smooth wheel scrolling on desktops. Touch and reduced motion stay native. */
export default function SmoothScroll() {
    const reduced = useReducedMotion()
    const fine = useMedia('(hover: hover) and (pointer: fine)')

    useEffect(() => {
        gsap.registerPlugin(ScrollTrigger)
        if (reduced || !fine) return
        const lenis = new Lenis({ lerp: 0.12, anchors: true })
        lenis.on('scroll', ScrollTrigger.update)
        const tick = (time: number) => lenis.raf(time * 1000)
        gsap.ticker.add(tick)
        gsap.ticker.lagSmoothing(0)
        return () => {
            gsap.ticker.remove(tick)
            lenis.destroy()
        }
    }, [reduced, fine])
    return null
}
