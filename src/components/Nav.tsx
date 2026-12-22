import { site } from '@/lib/brand'

// Pill nav fixed at the bottom centre: roundel, Work, About and one red Contact pill.
export function Nav()
{
    const link = 'group relative flex h-11 items-center rounded-full px-4 text-[15px] font-semibold text-ink transition-transform duration-[120ms] ease-[var(--ease-micro)] hover:-translate-y-px'
    const dot = 'pointer-events-none absolute bottom-[5px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-red opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100'

    return (
        <nav aria-label="Main" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 md:bottom-5">
            <div className="relative">
                {/* The phone rooster sits up here, on the pill. */}
                <div id="rooster-perch" className="pointer-events-none absolute bottom-full left-0 h-[76px] w-[90px] overflow-hidden" aria-hidden="true" />
                <div className="sticker flex items-center gap-0.5 rounded-full bg-cream-50 p-1.5">
                    <a href="#top" aria-label={`${site.name}, back to top`} className="flex h-11 w-11 items-center justify-center rounded-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/gct/brand/roundel.svg" alt="" width={40} height={40} className="h-10 w-10" />
                    </a>
                    <a href="#work" className={link}>Work<span className={dot} /></a>
                    <a href="#about" className={link}>About<span className={dot} /></a>
                    <a href="#contact" className="ml-1 flex h-11 items-center rounded-full bg-red px-5 text-[15px] font-semibold text-cream transition-colors duration-[240ms] ease-[var(--ease-standard)] hover:bg-red-600">Contact</a>
                </div>
            </div>
        </nav>
    )
}
