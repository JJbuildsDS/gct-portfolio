import type { Project, Result } from '@/content/projects'
import Strip from './Strip'

function Results({ results, dark }: { results: Result[]; dark?: boolean }) {
    return (
        <dl className="wrap mt-10 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
            {results.map((r) => (
                <div key={r.label} className="flex flex-col-reverse justify-end">
                    <dt className={`mt-2 text-sm leading-snug ${dark ? 'text-cream' : 'text-ink'}`}>
                        {r.label}
                        {r.period && <span className={`tag mt-2 block ${dark ? 'text-cream-300' : 'text-grey-600'}`}>{r.period}</span>}
                    </dt>
                    <dd className="font-display text-[28px] font-black leading-none tracking-tight text-red xl:text-[32px]">
                        {r.figure}
                        {r.unit && <span className="font-tag text-[0.7em] font-medium">{r.unit}</span>}
                    </dd>
                </div>
            ))}
        </dl>
    )
}

export default function ProjectBlock({ project, dark, index }: { project: Project; dark?: boolean; index: number }) {
    const line = dark ? 'border-grey-600' : 'border-grey-200'
    return (
        <article aria-labelledby={project.id} className="relative pt-36 md:pt-44">
            {/* The rooster runs along this rule as the page scrolls. */}
            <div className="wrap">
                <div data-perch="rule" data-dir={index % 2 ? 1 : -1} className={`border-t-2 ${line}`} />
            </div>
            <div className="wrap flex flex-wrap items-center justify-between gap-3 pt-5">
                <ul className="flex flex-wrap gap-2" aria-label="Tags">
                    {project.tags.map((t) => (
                        <li key={t} className={`tag rounded-full px-3 py-2 ${dark ? 'bg-grey-800 text-cream' : 'bg-cream-200 text-ink'}`}>
                            {t}
                        </li>
                    ))}
                </ul>
                {project.link && (
                    <a href={project.link.href} className="flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-semibold text-cream transition-colors duration-200 hover:bg-red">
                        {project.link.label}
                    </a>
                )}
            </div>
            <div className="wrap mt-6 grid gap-6 md:mt-8 lg:grid-cols-12 lg:gap-6">
                <h3 id={project.id} className="text-pretty text-2xl leading-[1.25] md:text-[28px] lg:col-span-4">
                    <strong className="font-display text-[0.92em] font-bold tracking-tight">{project.name}:</strong> {project.line}
                </h3>
                <div className={`grid gap-5 text-[15px] leading-relaxed sm:grid-cols-2 lg:col-span-6 lg:col-start-7 ${dark ? 'text-cream-200' : 'text-ink'}`}>
                    <p>{project.context}</p>
                    {project.approach && <p>{project.approach}</p>}
                </div>
            </div>
            <div className="relative mt-24 md:mt-34 lg:mt-14">
                {/* A second perch, on the strip's top edge in the empty column. */}
                <div data-perch="strip" data-strip={project.id} data-dir={index % 2 ? -1 : 1} className="perch-strip" />
                <Strip id={project.id} name={project.name} tiles={project.tiles} dark={dark} landscape={project.landscape} />
            </div>
            {project.results && <Results results={project.results} dark={dark} />}
        </article>
    )
}
