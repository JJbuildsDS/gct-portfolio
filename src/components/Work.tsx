import type { Project, Section } from '@/content/types'
import { MediaStrip } from './MediaStrip'

function Tags({ tags, dark }: { tags: string[]; dark?: boolean })
{
    return (
        <ul className="flex flex-wrap gap-2">
            {tags.map((tag) => (
                <li key={tag} className={`t-tag flex h-[30px] items-center rounded-full px-3 ${dark ? 'bg-grey-800 text-cream' : 'bg-cream-200 text-ink'}`}>{tag}</li>
            ))}
        </ul>
    )
}

function ProjectBlock({ project, dark }: { project: Project; dark?: boolean })
{
    const body = dark ? 'text-grey-300' : 'text-grey-600'
    const hasMedia = project.tiles.length > 0 || project.pending
    return (
        <article id={project.id} className={`border-t py-12 md:py-16 ${dark ? 'border-grey-800' : 'border-grey-200'}`} aria-labelledby={`${project.id}-title`}>
            <div className="wrap" data-rooster-avoid>
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Tags tags={project.tags} dark={dark} />
                    {project.link && (
                        <a href={project.link.href} className={`flex h-9 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors duration-[240ms] ${dark ? 'bg-cream text-ink hover:bg-cream-200' : 'bg-ink text-cream hover:bg-red'}`}>
                            {project.link.label}
                        </a>
                    )}
                </div>
                <div className="mt-6 grid gap-x-6 gap-y-6 lg:grid-cols-12">
                    <h3 id={`${project.id}-title`} className="lg:col-span-5">
                        <span className="t-project block">{project.name}</span>
                        {project.line && <span className={`t-line mt-2 block ${body}`}>{project.line}</span>}
                    </h3>
                    {(project.context || project.approach) && (
                        <div className={`grid gap-6 sm:grid-cols-2 lg:col-span-6 lg:col-start-7 ${body}`}>
                            {project.context ? <p>{project.context}</p> : <span className="hidden sm:block" />}
                            {project.approach && <p>{project.approach}</p>}
                        </div>
                    )}
                </div>
            </div>

            {hasMedia && (
                <div className="mt-8 md:mt-10">
                    <MediaStrip tiles={project.tiles} pending={project.pending} label={`${project.name} media`} dark={dark} />
                </div>
            )}

            {(project.results || project.resultsNote) && (
                <div className="wrap mt-8 md:mt-10" data-rooster-avoid>
                    {project.results && (
                        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                            {project.results.map((result) => (
                                <div key={result.figure + result.label} className={`flex flex-col rounded-[24px] p-5 ${dark ? 'bg-grey-800' : 'bg-white'}`}>
                                    <dt className="order-2 mt-2 text-[14px] leading-snug">{result.label}</dt>
                                    <dd className="t-figure order-1 text-red">{result.figure}</dd>
                                    {result.when && <dd className={`t-tag order-3 mt-auto pt-4 ${body}`} style={{ fontSize: 11 }}>{result.when}</dd>}
                                </div>
                            ))}
                        </dl>
                    )}
                    {project.resultsNote && <p className={`t-caption mt-3 ${body}`}>{project.resultsNote}</p>}
                </div>
            )}
        </article>
    )
}

export function WorkSection({ section }: { section: Section })
{
    const inner = (
        <>
            <div className="wrap pb-10 pt-16 md:pb-14 md:pt-24" data-rooster-avoid>
                <div className="grid items-end gap-4 lg:grid-cols-12">
                    <h2 className={`t-section lg:col-span-6 ${section.dark ? 'text-cream' : 'text-red'}`}>{section.title}</h2>
                    {section.intro && <p className={`t-line lg:col-span-5 lg:col-start-8 ${section.dark ? 'text-grey-300' : 'text-grey-600'}`}>{section.intro}</p>}
                </div>
            </div>
            {section.projects.map((project) => <ProjectBlock key={project.id} project={project} dark={section.dark} />)}
        </>
    )

    if(section.dark)
    {
        // Film is the one black room on a cream page.
        return (
            <section id={section.id} aria-label={section.title} className="on-dark px-[var(--stage-inset)] py-6">
                <div className="overflow-hidden rounded-[28px] bg-ink pb-6 text-cream md:rounded-[32px]">{inner}</div>
            </section>
        )
    }
    return <section id={section.id} aria-label={section.title}>{inner}</section>
}
