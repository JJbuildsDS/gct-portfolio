import { site } from '@/lib/brand'

export function Footer()
{
    return (
        <footer id="contact" className="on-red p-[var(--stage-inset)] pt-6" data-rooster-cue="bow">
            <div className="overflow-hidden rounded-[28px] bg-red pl-[calc(var(--page-margin)-var(--stage-inset))] pr-[calc(var(--page-margin)-var(--stage-inset)+var(--lane))] pb-48 pt-16 text-cream md:pb-32 md:rounded-[32px] md:pt-24" data-rooster-avoid>
                <h2 className="t-line max-w-[34ch]">Tell us about the brand and what it needs next.</h2>
                <a href={`mailto:${site.email}`} className="mt-6 inline-block break-all font-[family-name:var(--font-display)] text-[clamp(1.25rem,5.4vw,4.5rem)] font-black leading-none tracking-[-0.02em] underline decoration-2 underline-offset-[0.18em] hover:no-underline">
                    {site.email}
                </a>
                <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-cream/30 pt-6 text-[14px]">
                    <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/gct/brand/roundel-mono-cream.png" alt="" width={36} height={36} className="h-9 w-9" />
                        <span className="font-[family-name:var(--font-display)] font-bold">{site.name}</span>
                        <span>{site.secondLine}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <a href="/legacy" className="underline underline-offset-4 hover:no-underline">The earlier 3D site</a>
                        <span>© 2026 {site.name}</span>
                    </div>
                </div>
            </div>
        </footer>
    )
}
