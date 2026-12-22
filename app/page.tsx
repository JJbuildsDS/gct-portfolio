import About from '@/components/About'
import Contact from '@/components/Contact'
import Hero from '@/components/hero/Hero'
import Nav from '@/components/Nav'
import SmoothScroll from '@/components/SmoothScroll'
import Work from '@/components/work/Work'

export default function Home() {
    return (
        <div className="relative">
            <a href="#work" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream">
                Skip to the work
            </a>
            <SmoothScroll />
            <main>
                <Hero />
                <Work />
                <About />
            </main>
            <Contact />
            <Nav />
        </div>
    )
}
