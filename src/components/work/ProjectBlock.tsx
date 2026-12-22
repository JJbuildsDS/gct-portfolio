import type { Project } from '@/data/projects'
import { Strip } from './Strip'

/** One project: tags, title with two text columns, sideways strip, results. */
export function ProjectBlock({ project }: { project: Project })
{
    return (
        <article className="project" id={project.id} aria-labelledby={`${project.id}-title`}>
            <div className="wrap">
                <div className="project-top" data-reveal>
                    <ul className="tag-row" aria-label="Type of work">
                        {project.tags.map((tag) => <li key={tag} className="tag label">{tag}</li>)}
                    </ul>
                    {project.link && (
                        <a className="link-pill" href={project.link.href}>
                            {project.link.label}
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
                        </a>
                    )}
                </div>
                <div className="project-head" data-reveal>
                    <h3 className="project-title" id={`${project.id}-title`}>
                        <span className="project-name">{project.name}:</span>{' '}
                        <span className="project-line">{project.line}</span>
                    </h3>
                    <p className="project-text">{project.context}</p>
                    <p className="project-text">{project.approach}</p>
                </div>
            </div>
            <Strip name={project.name} tiles={project.tiles} size={project.tileSize} />
            {project.results && (
                <div className="wrap">
                    <ul className="results" aria-label={`${project.name}, results`}>
                        {project.results.map((result) => (
                            <li key={result.label} className="result" data-reveal>
                                <span className="result-figure">{result.figure}</span>
                                <span className="result-label">{result.label}</span>
                                <span className="result-period label">{result.period}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </article>
    )
}
