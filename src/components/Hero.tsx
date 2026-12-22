'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { onHeadlineHit } from '@/rooster/bus'
import { site } from '@/lib/brand'

gsap.registerPlugin(useGSAP)

const lines = [['The', 'masala'], ['your', 'brand', 'needs.']]

/** The props, rendered in Blender by tools/site/render_set.py. The rooster runs in front of and behind them. */
function HeroSet()
{
    const sizes = '(max-width: 767px) 45vw, 40vw'
    return (
        <div className="hero-set" aria-hidden="true">
            {(['kitchen', 'studio'] as const).map((name) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={name} className={`hero-prop is-${name}`} src={`/gct/set/${name}-1100.webp`} srcSet={`/gct/set/${name}-550.webp 550w, /gct/set/${name}-1100.webp 1100w`} sizes={sizes} alt="" width={1100} height={1100} decoding="async" />
            ))}
        </div>
    )
}

export function Hero()
{
    const panel = useRef<HTMLDivElement>(null)

    // A word jumps when the rooster hits it from below.
    useGSAP((_, contextSafe) =>
    {
        const words = gsap.utils.toArray<HTMLElement>('[data-headline-word]')
        return onHeadlineHit(contextSafe!((index: number) =>
        {
            const height = words[0]?.offsetHeight ?? 80
            words.forEach((word, i) =>
            {
                const far = Math.abs(i - index)
                if(far > 1)
                    return
                gsap.timeline({ overwrite: true })
                    .to(word, { y: -height * (far ? 0.08 : 0.34), rotation: far ? 0 : (index % 2 ? 4 : -4), duration: 0.12, ease: 'power2.out' }, far * 0.04)
                    .to(word, { y: 0, rotation: 0, duration: 0.9, ease: 'bounce.out' })
            })
        }))
    }, { scope: panel })

    return (
        <section id="top" className="on-red p-[var(--stage-inset)]" aria-label={site.name}>
            <div ref={panel} data-hero-panel className="relative h-[calc(100svh-2*var(--stage-inset))] min-h-[560px] overflow-hidden rounded-[28px] bg-red text-cream md:rounded-[32px]">
                <div className="relative z-20 px-[calc(var(--page-margin)-var(--stage-inset))] pt-5 md:pt-7">
                    <p className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-[15px] font-black uppercase leading-none tracking-tight md:text-[18px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/gct/brand/roundel-mono-cream.png" alt="" width={36} height={36} className="h-8 w-8 md:h-9 md:w-9" />
                        {site.name}
                    </p>
                    <div className="relative mt-6 md:mt-7">
                        <h1 data-headline aria-label={site.line} className="t-hero hero-line">
                            {lines.map((words, line) => (
                                <span key={line} className="hero-row" aria-hidden="true">
                                    {words.map((word) => <span key={word} data-headline-word className="inline-block will-change-transform">{word}</span>)}
                                </span>
                            ))}
                        </h1>
                        <p data-hero-note className="hero-note">{site.intro}</p>
                    </div>
                </div>
                <HeroSet />
                {/* Phones: the rooster is there from the first paint, then the moving one takes over in the same spot. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/gct/rooster/poster.webp" alt="" width={920} height={760} className="rooster-poster" fetchPriority="high" />
                {/* Shown only when motion is reduced or scripts are off. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/gct/rooster/still.webp" alt="The Studio GCT rooster in its black sunglasses" width={1000} height={844} className="rooster-still" loading="lazy" />
            </div>
        </section>
    )
}
