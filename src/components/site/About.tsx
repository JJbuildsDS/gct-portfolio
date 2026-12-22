import { studio } from '@/content/studio'
import { Lane } from '@/components/follow/Lane'
import { Tumble } from './Tumble'

export function About() {
    return (
        <section id="about" aria-labelledby="about-title">
            <Lane />
            <div className="wrap relative z-[1]">
                <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-6">
                    <h2 id="about-title" className="display text-[38px] leading-[1.06] text-red md:text-[64px] lg:col-span-9 lg:text-[76px] lg:leading-[1.02]">{studio.premise}</h2>
                </div>
                <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-6">
                    {studio.problems.map((problem, i) => (
                        <div key={problem.head}>
                            <h3 className="text-[20px] font-semibold leading-[1.3]">{problem.head}</h3>
                            <p className="mt-1">{problem.body}</p>
                            <p className="mt-6 text-[20px] leading-[1.4]">
                                <strong className="font-display text-[22px] font-bold text-red">{studio.changes[i].head}</strong>{' '}{studio.changes[i].body}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
            <Tumble />
            <Lane />
            <div className="wrap relative z-[1]">
                <h2 className="display text-[34px] leading-[1.08] text-red md:text-[56px]">Your first 90 days</h2>
                <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6">
                    {studio.firstNinetyDays.map((step) => (
                        <li key={step.day}>
                            <p className="font-display text-[72px] font-black leading-none tracking-[-0.03em] md:text-[88px] lg:text-[112px]" aria-hidden="true">{step.day}</p>
                            <p className="tag quiet mt-4">{step.range}</p>
                            <p className="mt-2 max-w-[24ch] text-[20px] leading-[1.35]">{step.body}</p>
                        </li>
                    ))}
                </ol>
                <dl className="mt-14 grid gap-6 md:grid-cols-3">
                    {studio.rhythm.map((item) => (
                        <div key={item.when}>
                            <dt className="font-semibold">{item.when}</dt>
                            <dd>{item.body}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    )
}
