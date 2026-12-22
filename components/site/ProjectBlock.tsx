import type { Project } from '@/content/types'
import { Strip } from './Strip'

export function ProjectBlock({ project: p }: { project: Project }) {
    return (
        <article id={p.slug} className="pb-20 pt-6 lg:pb-28">
            <div className="wrap">
                <div className="rule" data-rooster="divider" aria-hidden="true"><i /><i /></div>
                <div className="mt-6 flex flex-wrap items-center gap-2">
                    {p.tags.map((t) => <span key={t} className="tag">{t}</span>)}
                    {p.link && (
                        <a href={p.link.href} className="pill ml-auto min-h-11 bg-ink text-[15px] text-cream hover:bg-red max-lg:ml-0">{p.link.label}</a>
                    )}
                </div>
                <div className="mt-6 grid gap-x-8 gap-y-6 lg:grid-cols-12">
                    <h3 className="text-[25px] font-bold leading-[1.18] tracking-[-0.02em] lg:col-span-5 lg:text-[clamp(26px,2.25vw,34px)]">
                        {p.name}
                        <span className="mt-2 block font-body text-[20px] font-normal leading-[1.35] tracking-normal lg:text-[22px]">{p.line.charAt(0).toUpperCase() + p.line.slice(1)}</span>
                    </h3>
                    <p className="lg:col-span-3 lg:col-start-7">{p.context}</p>
                    <p className="lg:col-span-3">{p.approach}</p>
                </div>
            </div>
            <div className="mt-8 lg:mt-10">
                <Strip media={p.media} cards={p.cards} label={`${p.name} work`} />
            </div>
            {p.results && (
                <dl className="wrap mt-10 grid grid-cols-2 gap-x-8 gap-y-8 lg:mt-8 lg:grid-cols-3 lg:gap-y-10">
                    {p.results.map((r) => (
                        <div key={r.label} className="flex flex-col-reverse justify-end">
                            <dt className="mt-2 max-w-[30ch] text-[15px] leading-snug">
                                {r.label}
                                {r.period && <span className="mt-1 block font-tag text-[13px] text-grey-600">{r.period}</span>}
                            </dt>
                            <dd className="font-display text-[30px] font-black leading-none tracking-[-0.03em] text-red lg:text-[44px]">
                                {r.figure}
                                {r.unit && <span className="font-tag text-[0.72em] font-medium tracking-normal">{r.unit}</span>}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
        </article>
    )
}
