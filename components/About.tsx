'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'
import { promises, services, site, steps } from '@/content/site'
import { useReducedMotion } from '@/lib/hooks'

// Resting angle and look of each service pill. They drop in once, on arrival.
const pills = [
    { r: -4, c: 'bg-red text-cream' },
    { r: 3, c: 'bg-ink text-cream' },
    { r: -2, c: 'bg-cream-50 text-ink' },
    { r: 5, c: 'bg-red text-cream' },
    { r: -3, c: 'bg-ink text-cream' },
    { r: 4, c: 'bg-cream-50 text-ink' },
    { r: -5, c: 'bg-red text-cream' },
]

export default function About() {
    const box = useRef<HTMLDivElement>(null)
    const reduced = useReducedMotion()

    useEffect(() => {
        if (reduced || !box.current) return
        gsap.registerPlugin(ScrollTrigger)
        const ctx = gsap.context(() => {
            gsap.from('.pill', {
                y: -420,
                rotation: (i) => (i % 2 ? 70 : -60),
                duration: 1.1,
                ease: 'bounce.out',
                stagger: 0.09,
                scrollTrigger: { trigger: box.current, start: 'top 72%', once: true },
            })
        }, box)
        return () => ctx.revert()
    }, [reduced])

    return (
        <section id="about" aria-labelledby="about-title" className="pt-28 pb-28 md:pt-40 md:pb-40">
            <div className="wrap grid items-end gap-10 lg:grid-cols-12 lg:gap-6">
                <h2 id="about-title" className="display text-[44px] whitespace-nowrap text-red md:text-[84px] lg:col-span-7 lg:text-[76px] xl:text-[96px] 2xl:text-[104px]">
                    {/* Always breaks after the comma. */}
                    {site.aboutLine.split(', ')[0]}, <br />
                    {site.aboutLine.split(', ')[1]}
                </h2>
                <ul className="grid gap-5 lg:col-span-4 lg:col-start-9">
                    {promises.map((p) => (
                        <li key={p.name} className="text-lg leading-snug">
                            <strong className="font-semibold">{p.name}.</strong> {p.detail}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="wrap mt-32 md:mt-44">
                <div data-perch="about" data-dir={1} className="ml-[8%] w-[50%]" />
                <div ref={box} className="flex min-h-[420px] flex-wrap content-end items-end justify-center gap-x-3 gap-y-4 overflow-hidden rounded-[32px] bg-cream-200 px-5 pt-16 pb-9 md:min-h-[480px] md:gap-x-5 md:gap-y-7 md:px-12 md:pb-14">
                    {services.map((s, i) => (
                        <div key={s.name} className="pill" style={{ rotate: `${pills[i].r}deg` }}>
                            <div className={`sticker rounded-full px-6 py-4 md:px-9 md:py-6 ${pills[i].c}`}>
                                <h3 className="font-display text-xl font-black leading-none tracking-tight md:text-[34px]">{s.name}</h3>
                                {s.detail && <p className="mt-1.5 text-sm md:mt-2 md:text-base">{s.detail}</p>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* The gap above the steps is the rooster's: it stands on their rule. */}
            <div className="wrap mt-32 md:mt-44">
                <div data-perch="rule" data-dir={-1} />
            </div>
            <ol className="wrap grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((s, i) => (
                    <li key={s.name} className="border-t-2 border-ink pt-4">
                        <h3 className="flex items-baseline gap-3 font-display text-xl font-bold leading-tight">
                            <span className="text-red">{i + 1}</span> {s.name}
                        </h3>
                        <p className="mt-2 max-w-[30ch]">{s.detail}</p>
                    </li>
                ))}
            </ol>
        </section>
    )
}
