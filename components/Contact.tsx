import { site } from '@/content/site'

export default function Contact() {
    return (
        <footer id="contact" className="on-red relative overflow-hidden bg-red text-cream">
            <div className="wrap pt-28 md:pt-40">
                <h2 className="display max-w-[11ch] text-[44px] md:text-[84px] xl:text-[112px]">Tell us what’s cooking.</h2>
                <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 md:mt-14">
                    <a
                        href={`mailto:${site.email}`}
                        className="sticker flex h-15 items-center rounded-full bg-cream px-7 text-lg font-semibold text-ink transition-transform duration-200 ease-standard hover:-translate-y-0.5 md:px-9 md:text-xl"
                    >
                        {site.email}
                    </a>
                    <p className="text-lg">{site.aboutLine}</p>
                </div>
            </div>
            <div className="mt-40 px-5 pb-28 md:mt-48 md:px-10 md:pb-32">
                <div data-perch="wordmark" data-dir={-1} className="ml-[12%] w-[76%]" />
                {/* Set as text so it stays sharp at any width. */}
                <p aria-hidden className="font-display text-center text-[11.4vw] font-black leading-[0.8] tracking-[-0.03em] whitespace-nowrap">
                    STUDIO GCT
                </p>
                <p className="mt-10 text-center text-[15px]">Studio GCT, Delhi</p>
            </div>
        </footer>
    )
}
