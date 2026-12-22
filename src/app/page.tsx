import { About } from '@/components/About'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { Nav } from '@/components/Nav'
import { SmoothScroll } from '@/components/SmoothScroll'
import { WorkSection } from '@/components/Work'
import { work } from '@/content/work'
import { Rooster } from '@/rooster/Rooster'

export default function Home()
{
    return (
        <>
            <SmoothScroll />
            <Nav />
            <main>
                <Hero />
                <div id="work">
                    {work.map((section) => <WorkSection key={section.id} section={section} />)}
                </div>
                <About />
            </main>
            <Footer />
            <Rooster />
        </>
    )
}
