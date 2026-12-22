import { Follower } from '@/components/follow/Follower'
import { Hero } from '@/components/hero/Hero'
import { About } from '@/components/site/About'
import { Footer } from '@/components/site/Footer'
import { Nav } from '@/components/site/Nav'
import { SmoothScroll } from '@/components/site/SmoothScroll'
import { SpriteStage } from '@/components/site/SpriteStage'
import { Work } from '@/components/work/Work'

export default function Home() {
    return (
        <>
            <a href="#work" className="skip">Skip to the work</a>
            <SmoothScroll />
            <SpriteStage />
            <div id="page" className="relative">
                <main>
                    <Hero />
                    <Work />
                    <About />
                </main>
                <Footer />
                <Follower />
            </div>
            <Nav />
        </>
    )
}
