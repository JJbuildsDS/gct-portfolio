import { credits, groups, projects } from '@/content/projects'
import { changes, services, site, steps } from '@/content/site'
import { Hero } from '@/components/site/Hero'
import { Nav } from '@/components/site/Nav'
import { ProjectBlock } from '@/components/site/ProjectBlock'
import { FilmRoom } from '@/components/site/Film'
import { StageHost } from '@/components/stage/StageHost'

/** One side of the page the rooster's red path runs down. */
function Side({ side, start, children }: { side: 'left' | 'right'; start?: boolean; children: React.ReactNode }) {
    return (
        <div className="relative" data-side={side}>
            <div className={start ? 'lane is-start' : 'lane'} aria-hidden="true" />
            {children}
        </div>
    )
}
/** Where the path crosses to the other side between two sections. */
function Crossing({ to, from = 'bg-cream', into = 'bg-cream' }: { to: 'left' | 'right'; from?: string; into?: string }) {
    return (
        <div className="crossing" data-to={to} aria-hidden="true">
            <span className={`absolute inset-x-0 top-0 h-1/2 ${from}`} />
            <span className={`absolute inset-x-0 bottom-0 h-1/2 ${into}`} />
            <i />
        </div>
    )
}

function GroupHead({ id, title, intro }: { id: string; title: string; intro: string }) {
    return (
        <div className="wrap pb-12 lg:pb-16">
            <h2 id={`${id}-title`} className="text-[44px] font-black leading-none tracking-[-0.03em] text-red lg:text-[clamp(64px,7vw,104px)]">{title}</h2>
            <p className="mt-4 max-w-[46ch] text-lg lg:text-xl">{intro}</p>
        </div>
    )
}

export default function Home() {
    const [brands, social, film] = groups
    const of = (id: string) => projects.filter((p) => p.discipline === id)
    return (
        <>
            <a href="#work" className="skip">Skip to the work</a>
            <StageHost />
            <Nav />
            <main>
                <Hero />
                <div className="relative">
                    <div id="work">
                        <Side side="right" start>
                        <section id="brands" className="pt-20 lg:pt-28" aria-labelledby="brands-title">
                            <GroupHead {...brands} />
                            {of('brands').map((p) => <ProjectBlock key={p.slug} project={p} />)}
                        </section>
                        </Side>
                        <Crossing to="left" />
                        <Side side="left">
                        <section id="social" className="pt-10 lg:pt-28" aria-labelledby="social-title">
                            <GroupHead {...social} />
                            {of('social').map((p) => <ProjectBlock key={p.slug} project={p} />)}
                        </section>
                        </Side>
                        <Crossing to="right" into="bg-ink" />
                        <Side side="right">
                        <FilmRoom>
                            <div className="wrap pb-12 lg:pb-16">
                                <h2 id="film-title" className="text-[44px] font-black leading-none tracking-[-0.03em] lg:text-[clamp(64px,7vw,104px)]">{film.title}</h2>
                                <p className="mt-4 max-w-[46ch] text-lg lg:text-xl">{film.intro}</p>
                            </div>
                            {of('film').map((p) => <ProjectBlock key={p.slug} project={p} />)}
                            <div className="wrap pb-24 lg:pb-32">
                                <div className="rule" data-rooster="divider" aria-hidden="true"><i /><i /></div>
                                <div className="mt-6 grid gap-x-8 gap-y-4 lg:grid-cols-12">
                                    <h3 className="text-[25px] font-bold leading-[1.18] tracking-[-0.02em] lg:col-span-5 lg:text-[clamp(26px,2.25vw,34px)]">Music video production credits</h3>
                                    <p className="lg:col-span-6 lg:col-start-7">Individual credits from our production arm, Bewafool, led by Shaurya Singh. These videos were released under other banners.</p>
                                </div>
                                <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-3 lg:gap-x-4">
                                    {credits.map((c) => (
                                        <li key={c.title}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={c.image.src} alt={c.image.alt} width={c.image.width} height={c.image.height} loading="lazy" decoding="async" className="w-full rounded-xl" />
                                            <p className="mt-3 text-lg font-semibold leading-tight">{c.title}</p>
                                            <p className="text-grey-300">{c.artist}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </FilmRoom>
                        </Side>
                    </div>
                    <Crossing to="left" from="bg-ink" />
                    <Side side="left">

                    <section id="about" className="wrap pt-20 lg:pt-32" aria-labelledby="about-title">
                        <h2 id="about-title" className="text-[44px] font-black leading-none tracking-[-0.03em] text-red lg:text-[clamp(64px,7vw,104px)]">{site.aboutLine}</h2>
                        <p className="mt-6 max-w-[52ch] text-xl leading-[1.45] lg:text-2xl">{site.heroSupport}</p>
                        <dl className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-3 lg:gap-8">
                            {changes.map((c) => (
                                <div key={c.title}>
                                    <dt className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em]">{c.title}</dt>
                                    <dd className="mt-3 max-w-[30ch]">{c.text}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-20 grid gap-16 lg:mt-28 lg:grid-cols-12 lg:gap-8">
                            <div className="lg:col-span-6">
                                <h3 className="text-[25px] font-bold tracking-[-0.02em] lg:text-[34px]">What we cook</h3>
                                <ul className="mt-6">
                                    {services.map((s) => (
                                        <li key={s.title} className="flex items-baseline justify-between gap-6 border-t-2 border-cream-300 py-4">
                                            <span className="text-xl font-semibold">{s.title}</span>
                                            <span className="text-right text-grey-600">{s.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="lg:col-span-5 lg:col-start-8">
                                <h3 className="text-[25px] font-bold tracking-[-0.02em] lg:text-[34px]">How it works</h3>
                                <ol className="mt-6">
                                    {steps.map((s, i) => (
                                        <li key={s.title} className="flex gap-5 border-t-2 border-cream-300 py-4">
                                            <span className="font-display text-xl font-black text-red">{i + 1}</span>
                                            <span><strong className="block text-xl font-semibold leading-snug">{s.title}</strong><span className="text-grey-600">{s.text}</span></span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </section>

                    <section id="contact" className="wrap pb-28 pt-28 lg:pb-32 lg:pt-44" data-rooster="contact" aria-labelledby="contact-title">
                        <h2 id="contact-title" className="max-w-[14ch] text-[40px] font-black leading-[1.02] tracking-[-0.03em] lg:text-[clamp(56px,6vw,92px)]">Bring us a bland brand.</h2>
                        <a href={`mailto:${site.email}`} className="pill mt-10 min-h-[60px] bg-red px-8 text-[17px] text-cream hover:bg-red-600 lg:text-xl">{site.email}</a>
                    </section>
                    </Side>
                </div>
            </main>
            <footer className="relative z-[2] bg-red pb-32 pt-12 text-cream lg:pb-28">
                <div className="flex flex-col gap-10 px-[var(--margin)] lg:flex-row lg:items-end lg:justify-between lg:pl-[calc(var(--lane)+48px)]">
                    <div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/site/brand/gct-mark-full-colour.png" alt="" width={88} height={88} loading="lazy" className="footer-mark rounded-full" />
                        <p className="font-display text-2xl font-bold">{site.name}, {site.place}</p>
                        <p className="mt-1 text-lg">{site.aboutLine}</p>
                    </div>
                    <ul className="flex flex-wrap gap-x-7 gap-y-3 text-[15px]">
                        <li><a className="inline-flex min-h-11 items-center underline underline-offset-4" href={`mailto:${site.email}`}>{site.email}</a></li>
                        <li><a className="inline-flex min-h-11 items-center underline underline-offset-4" href="/legacy">Our earlier 3D site</a></li>
                    </ul>
                </div>
            </footer>
        </>
    )
}
