import { about } from '@/content/work'
import { site } from '@/lib/brand'

const tilts = ['-rotate-[5deg]', 'rotate-[4deg]', '-rotate-[6deg]', 'rotate-[7deg]', '-rotate-[4deg]']

export function About()
{
    return (
        <section id="about" aria-labelledby="about-title" className="border-t border-grey-200 py-16 md:py-28" data-rooster-cue="wave">
            <div className="wrap" data-rooster-avoid>
                <div className="grid gap-x-6 gap-y-8 lg:grid-cols-12">
                    <h2 id="about-title" className="t-section text-red lg:col-span-6">{site.secondLine}</h2>
                    <div className="lg:col-span-5 lg:col-start-8">
                        <p className="t-line">{about.statement}</p>
                        <ul className="mt-8 grid gap-5">
                            {about.changes.map((change) => (
                                <li key={change.title} className="border-t border-grey-200 pt-4">
                                    <span className="block font-semibold">{change.title}</span>
                                    <span className="text-grey-600">{change.text}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <h3 className="t-project mt-16 md:mt-24">How it works</h3>
                <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {about.steps.map((step, index) => (
                        <li key={step.title} className="flex flex-col sm:min-h-[200px] rounded-[24px] bg-white p-6">
                            <span className="t-figure text-red">{String(index + 1).padStart(2, '0')}</span>
                            <span className="mt-auto block pt-4 text-[20px] sm:pt-8 font-semibold leading-tight">{step.title}</span>
                            <span className="mt-1 block text-grey-600">{step.text}</span>
                        </li>
                    ))}
                </ol>

                <h3 className="t-project mt-16 md:mt-24">What we do</h3>
                <ul className="mt-8 flex flex-wrap gap-x-4 gap-y-6 pb-2">
                    {about.services.map((service, index) => (
                        <li key={service.title} className={`sticker rounded-full bg-cream-50 px-6 py-3 ${tilts[index % tilts.length]}`}>
                            <span className="block font-[family-name:var(--font-display)] text-[18px] font-bold leading-tight">{service.title}</span>
                            <span className="block text-[14px] text-grey-600">{service.text}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    )
}
