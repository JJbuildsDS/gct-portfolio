import type { Project } from '@/content/types'
import { Strip } from './Strip'

/** Tags and link, then title with context and approach columns, then the media strip, then dated results. */
export function ProjectBlock({ project }: { project: Project }) {
    return (
        <article id={project.slug} className="project" aria-labelledby={`${project.slug}-title`}>
            <div className="wrap">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <ul className="flex flex-wrap gap-2">
                        {project.tags.map((tag) => <li key={tag} className="tag tag-pill">{tag}</li>)}
                    </ul>
                    {project.link && (
                        <a className="pill pill-outline" href={project.link.href}>{project.link.label}</a>
                    )}
                </div>
                <div className="mt-6 grid gap-6 md:mt-8 lg:grid-cols-12 lg:gap-x-6">
                    <h3 id={`${project.slug}-title`} className="text-[22px] leading-[1.32] md:text-[25px] lg:col-span-5">
                        <span className="font-display text-[24px] font-bold leading-[1.15] tracking-[-0.01em] md:text-[29px]">{project.name}:</span>{' '}
                        <span className="text-pretty">{project.line}</span>
                    </h3>
                    <div className="grid gap-6 sm:grid-cols-2 lg:col-span-6 lg:col-start-7 lg:gap-x-6">
                        <div className="space-y-3">{project.context.map((text) => <p key={text}>{text}</p>)}</div>
                        <div className="space-y-3">
                            {project.approach.map((text) => <p key={text}>{text}</p>)}
                            {project.note && <p className="quiet text-[14px]">{project.note}</p>}
                        </div>
                    </div>
                </div>
            </div>
            <div className="mt-8 md:mt-10">
                <Strip id={project.slug} tiles={project.tiles} label={`${project.name} media`} />
            </div>
            {project.results && (
                <dl className="wrap mt-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-5">
                    {project.results.map((result) => (
                        <div key={result.label} className="flex flex-col">
                            <dt className="order-2 mt-2 text-[15px] leading-[1.35]">{result.label}</dt>
                            <dd className="order-1 font-display text-[30px] font-black leading-none tracking-[-0.02em] text-red md:text-[38px]">
                                {result.figure}{result.unit && <span className="font-tag text-[0.62em] font-medium tracking-normal">{result.unit}</span>}
                            </dd>
                            <dd className="tag quiet order-3 mt-2">{result.period}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </article>
    )
}
