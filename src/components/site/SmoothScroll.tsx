'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/** Lenis for the wheel on desktop. Touch and reduced motion keep the browser's own scrolling. */
export function SmoothScroll() {
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get('capture')) return
        gsap.registerPlugin(ScrollTrigger)
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const fine = window.matchMedia('(any-pointer: fine)').matches
        if (reduced || !fine) return
        const lenis = new Lenis({ lerp: 0.12, anchors: true, prevent: (node) => node.classList?.contains('no-smooth') })
        lenis.on('scroll', ScrollTrigger.update)
        const tick = (time: number) => lenis.raf(time * 1000)
        gsap.ticker.add(tick)
        gsap.ticker.lagSmoothing(0)
        return () => {
            gsap.ticker.remove(tick)
            lenis.destroy()
        }
    }, [])
    return null
}
