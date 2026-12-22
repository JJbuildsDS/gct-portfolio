import { studio } from '@/content/studio'
import { Lane } from '@/components/follow/Lane'

export function Footer() {
    return (
        <footer id="contact" className="relative">
            <Lane />
            <div className="wrap relative grid items-end gap-6 pb-10 lg:grid-cols-12">
                <div className="relative z-[1] lg:col-span-8">
                    <h2 className="display text-[44px] leading-[1.02] text-red md:text-[80px] lg:text-[96px]">{studio.secondLine}</h2>
                    <p className="mt-6 max-w-[40ch] text-[18px] md:text-[20px]">Tell us what you make and who should be talking about it.</p>
                    <a className="pill pill-red pill-large mt-8" href={`mailto:${studio.email}`}>{studio.email}</a>
                </div>
                {/* The rooster ends its run here. */}
                <div className="rooster-end lg:col-span-4" data-rooster-end>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/gct/rooster/still.webp" alt="" className="rooster-still" loading="lazy" />
                </div>
            </div>
            <div className="footer-word" aria-hidden="true">
                <svg viewBox="0 0 1000 118" width="100%" role="presentation">
                    <text x="500" y="104" textAnchor="middle" textLength="984" lengthAdjust="spacingAndGlyphs" fontSize="136">STUDIO GCT</text>
                </svg>
            </div>
            <div className="wrap flex flex-wrap items-center justify-between gap-3 pb-44 pt-6 text-[14px] lg:pb-32">
                <p>{studio.name}, {studio.place}</p>
                <p><a className="underline underline-offset-4" href="#top">Back to top</a></p>
            </div>
        </footer>
    )
}
