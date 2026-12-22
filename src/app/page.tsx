import { Hero } from '@/components/hero/Hero'
import { Nav } from '@/components/page/Nav'
import { PageMotion } from '@/components/page/PageMotion'
import { Follower } from '@/components/rooster/Follower'
import { ProjectBlock } from '@/components/work/ProjectBlock'
import { disciplines, howItWorks, services } from '@/data/projects'
import { site } from '@/lib/brand'

const statement = 'Good products go quiet when nobody tells their story. We write it down, give it one look, and serve it hot every week.'
const tagSpices = ['ghee', 'red', 'chutney', 'tandoor', 'lassi'] as const

export default function Home()
{
    return (
        <>
            <a className="skip-link" href="#work">Skip to the work</a>
            <Nav />
            <main id="top">
                <Hero />

                <section className="statement" aria-label="What we do">
                    <p className="wrap statement-text">
                        {statement.split(' ').map((word, i) => <span key={i} className="statement-word">{word}{' '}</span>)}
                    </p>
                </section>

                <div id="work">
                    {disciplines.map((discipline) => (
                        <section
                            key={discipline.id}
                            id={discipline.id}
                            className={`section ${discipline.dark ? 'is-dark on-dark' : ''}`}
                            data-spice={discipline.spice}
                            aria-labelledby={`${discipline.id}-title`}
                        >
                            <div className="wrap section-head">
                                <h2 className="display section-title" id={`${discipline.id}-title`}>
                                    {discipline.title}
                                    <span className="spice-smear" aria-hidden="true" />
                                </h2>
                                <p className="section-intro">{discipline.intro}</p>
                            </div>
                            {discipline.projects.map((project) => <ProjectBlock key={project.id} project={project} />)}
                        </section>
                    ))}
                </div>

                <section className="section about" id="about" data-spice="lassi" aria-labelledby="about-title">
                    <div className="wrap">
                        <h2 className="display section-title" id="about-title">
                            {site.secondLine}
                            <span className="spice-smear" aria-hidden="true" />
                        </h2>
                        <div className="about-grid">
                            <div className="about-main">
                                <p className="project-line">
                                    We are a studio in Delhi. We take on the whole kitchen: the story, the look, the calendar, the shoot and the report, so there is one team to call and one flavour throughout.
                                </p>
                                <ul className="drop-box" aria-label="What we do">
                                    {services.map((service, i) => (
                                        <li key={service} className="drop-tag" data-colour={tagSpices[i]}>{service}</li>
                                    ))}
                                </ul>
                            </div>
                            <ol className="steps">
                                {howItWorks.map((step) => (
                                    <li key={step.title} className="about-card" data-reveal>
                                        <h3 className="project-name">{step.title}</h3>
                                        <p>{step.text}</p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="section contact" id="contact" data-spice="ghee">
                <div className="wrap">
                    <h2 className="display contact-line">Tell us what you are cooking.</h2>
                    <a className="mail-pill" href={`mailto:${site.email}`}>{site.email}</a>
                    <p className="display footer-word" aria-hidden="true">STUDIO GCT</p>
                    <div className="footer-row">
                        <p>{site.name}, Delhi. {site.secondLine}</p>
                        <p><a href="/legacy">Visit our old 3D world</a></p>
                    </div>
                </div>
            </footer>
            <Follower />
            <PageMotion />
        </>
    )
}
