import { disciplines } from '@/content/projects'
import ProjectBlock from './ProjectBlock'

export default function Work() {
    return (
        <div id="work">
            {disciplines.map((d) => (
                <section key={d.id} id={d.id} aria-labelledby={`${d.id}-title`} className={d.dark ? 'on-dark bg-ink pt-24 pb-28 text-cream md:pt-36 md:pb-40' : 'pt-24 pb-24 md:pt-36 md:pb-32'}>
                    <div className="wrap">
                        <h2 id={`${d.id}-title`} className={`display max-w-[14ch] text-balance text-[36px] md:text-[64px] xl:text-[80px] ${d.dark ? 'text-cream' : 'text-red'}`}>
                            {d.title}
                        </h2>
                        <p className={`mt-5 text-lg md:text-xl ${d.dark ? 'text-cream-200' : 'text-ink'}`}>{d.detail}</p>
                    </div>
                    {d.projects.map((p, i) => (
                        <ProjectBlock key={p.id} project={p} dark={d.dark} index={i} />
                    ))}
                </section>
            ))}
        </div>
    )
}
