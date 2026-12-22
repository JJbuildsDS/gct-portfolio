import { work } from '@/content/work'
import { Lane } from '@/components/follow/Lane'
import { ProjectBlock } from './ProjectBlock'

export function Work() {
    return (
        <div id="work">
            {work.map((discipline) => (
                <section key={discipline.id} id={discipline.id} className={discipline.ground === 'black' ? 'on-black' : ''} aria-labelledby={`${discipline.id}-title`}>
                    <Lane />
                    <div className="wrap relative z-[1] flex flex-col gap-4 pb-14 md:pb-20 lg:flex-row lg:items-end lg:justify-between">
                        <h2 id={`${discipline.id}-title`} className={`display text-[48px] leading-[1] ${discipline.ground === 'black' ? 'text-cream' : 'text-red'} md:text-[84px] lg:text-[104px]`}>{discipline.title}</h2>
                        {discipline.intro && <p className="max-w-[42ch] text-[18px] leading-[1.45] lg:pb-3">{discipline.intro}</p>}
                    </div>
                    {discipline.projects.map((project, i) => (
                        <div key={project.slug}>
                            {i > 0 && <Lane />}
                            <ProjectBlock project={project} />
                        </div>
                    ))}
                </section>
            ))}
        </div>
    )
}
