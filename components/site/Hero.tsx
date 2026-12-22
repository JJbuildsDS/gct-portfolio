import { site } from '@/content/site'
import { LoopVideo } from '../lite/LoopVideo'

export function Hero() {
    return (
        <section id="top" className="hero" aria-label="Welcome">
            <div className="relative z-10 px-[var(--margin)] pt-6 lg:pt-7">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/site/brand/gct-lockup-horizontal.png" alt="Studio GCT" width={937} height={160} className="h-[26px] w-auto lg:h-[30px]" />
                <h1 className="hero-line mt-5 lg:mt-6">
                    The masala <br className="hidden lg:block" />
                    your brand needs.
                </h1>
            </div>
            <div className="poster" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/site/hero/poster.webp" srcSet="/site/hero/poster-720.webp 720w, /site/hero/poster.webp 1440w" sizes="(min-width: 1024px) 80vw, 126vw" alt="" width={1440} height={1080} fetchPriority="high" />
                <LoopVideo />
            </div>
        </section>
    )
}
