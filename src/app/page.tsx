import { About } from '@/components/About'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { Nav } from '@/components/Nav'
import { SmoothScroll } from '@/components/SmoothScroll'
import { WorkSection } from '@/components/Work'
import { work } from '@/content/work'
import { Rooster } from '@/rooster/Rooster'

// Projects with nothing supplied yet stay in the data file and off the page.
const sections = work
    .map((section) => ({ ...section, projects: section.projects.filter((project) => project.tiles.length > 0) }))
    .filter((section) => section.projects.length > 0)

export default function Home()
{
    return (
        <>
            <SmoothScroll />
            <Nav />
            <main>
                <Hero />
                <div id="work">
                    {sections.map((section) => <WorkSection key={section.id} section={section} />)}
                </div>
                <About />
            </main>
            <Footer />
            <Rooster />
        </>
    )
}
