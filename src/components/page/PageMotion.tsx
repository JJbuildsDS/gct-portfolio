'use client'

/**
 * Page-wide motion: smooth scrolling (Lenis), the shared scroll values, the
 * spice colour of the section in view, and gentle reveals. Everything is
 * readable without it, and with reduced motion on it does next to nothing.
 */
import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { chooseHeroMode, prefersReducedMotion } from '@/lib/device'
import { scrollState, setStage } from '@/lib/stage'
import { spices, type SpiceKey } from '@/lib/brand'

export function PageMotion()
{
    useEffect(() =>
    {
        let cancelled = false
        const reduced = prefersReducedMotion()
        setStage({ reducedMotion: reduced })
        void chooseHeroMode().then((mode) =>
        {
            if (!cancelled)
                setStage({ mode })
        })

        gsap.registerPlugin(ScrollTrigger)
        const cleanups: Array<() => void> = []

        // Shared scroll values
        let lastY = window.scrollY
        let lastTime = performance.now()
        const read = () =>
        {
            const now = performance.now()
            const y = window.scrollY
            const dt = Math.max((now - lastTime) / 1000, 0.001)
            const velocity = (y - lastY) / dt
            scrollState.velocity += (velocity - scrollState.velocity) * Math.min(dt * 12, 1)
            scrollState.y = y
            scrollState.limit = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
            lastY = y
            lastTime = now
            // Two different thresholds, so tiny scrolls at the top do not flip it back and forth.
            if (y > 48)
                setStage({ exited: true })
            else if (y < 12)
                setStage({ exited: false })
        }
        gsap.ticker.add(read)
        cleanups.push(() => gsap.ticker.remove(read))

        // Smooth scrolling on pointer devices only. Phones keep their native scroll.
        const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
        if (!reduced && finePointer)
        {
            const lenis = new Lenis({ lerp: 0.14, anchors: true })
            lenis.on('scroll', ScrollTrigger.update)
            const raf = (time: number) => lenis.raf(time * 1000)
            gsap.ticker.add(raf)
            gsap.ticker.lagSmoothing(0)
            cleanups.push(() =>
            {
                gsap.ticker.remove(raf)
                lenis.destroy()
            })
        }

        const context = gsap.context(() =>
        {
            // Each section names its spice; the page variable follows the one in view.
            gsap.utils.toArray<HTMLElement>('[data-spice]').forEach((section) =>
            {
                const key = section.dataset.spice as SpiceKey
                ScrollTrigger.create({
                    trigger: section,
                    start: 'top 60%',
                    end: 'bottom 60%',
                    onToggle: (self) =>
                    {
                        if (!self.isActive)
                            return
                        setStage({ spice: key })
                        document.documentElement.style.setProperty('--spice', spices[key].hex)
                    },
                })
            })
            if (reduced)
                return

            gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) =>
            {
                gsap.from(element, {
                    y: 28,
                    opacity: 0,
                    duration: 0.6,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: element, start: 'top 92%', once: true },
                })
            })
            gsap.utils.toArray<HTMLElement>('.spice-smear').forEach((element) =>
            {
                gsap.from(element, {
                    scaleX: 0,
                    duration: 0.8,
                    ease: 'back.out(1.6)',
                    scrollTrigger: { trigger: element, start: 'top 85%', once: true },
                })
            })
            // The statement seasons itself word by word as it crosses the screen.
            const words = gsap.utils.toArray<HTMLElement>('.statement-word')
            if (words.length)
            {
                gsap.from(words, {
                    opacity: 0.16,
                    stagger: 0.1,
                    ease: 'none',
                    scrollTrigger: { trigger: '.statement', start: 'top 82%', end: 'top 32%', scrub: true },
                })
            }
            // Tags drop into the About section and settle at angles.
            const drops = gsap.utils.toArray<HTMLElement>('.drop-tag')
            if (drops.length)
            {
                gsap.from(drops, {
                    y: -260,
                    rotation: () => gsap.utils.random(-70, 70),
                    opacity: 0,
                    duration: 1.1,
                    ease: 'bounce.out',
                    stagger: 0.09,
                    scrollTrigger: { trigger: '.drop-box', start: 'top 80%', once: true },
                })
            }
        })
        cleanups.push(() => context.revert())

        const refresh = () => ScrollTrigger.refresh()
        void document.fonts?.ready.then(refresh)
        window.addEventListener('load', refresh)
        cleanups.push(() => window.removeEventListener('load', refresh))

        return () =>
        {
            cancelled = true
            cleanups.forEach((cleanup) => cleanup())
        }
    }, [])
    return null
}
