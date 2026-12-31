'use client'

import Image from 'next/image'
import { asset } from '@/lib/asset'
import { useEffect, useState } from 'react'

const links = [
    { href: '#work', label: 'Work' },
    { href: '#about', label: 'About' },
]

/** Fixed pill nav, bottom centre: roundel, two links and one loud action. */
export default function Nav() {
    const [active, setActive] = useState('')

    useEffect(() => {
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
            },
            { rootMargin: '-45% 0px -50% 0px' },
        )
        for (const id of ['top', 'work', 'about', 'contact']) {
            const el = document.getElementById(id)
            if (el) io.observe(el)
        }
        return () => io.disconnect()
    }, [])

    return (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-5 z-50 flex justify-center gap-1.5 pointer-events-none md:bottom-8" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            <a href="#top" aria-label="Studio GCT, back to top" className="pointer-events-auto grid size-12 place-items-center rounded-full bg-ink ring-1 ring-cream/25 transition-transform duration-200 ease-standard hover:scale-105">
                <Image src={asset('/brand/roundel.svg')} alt="" width={38} height={38} priority />
            </a>
            <div className="pointer-events-auto flex h-12 items-center rounded-full bg-ink px-2 text-cream ring-1 ring-cream/25">
                {links.map((l) => (
                    <a
                        key={l.href}
                        href={l.href}
                        aria-current={active === l.href.slice(1) ? 'true' : undefined}
                        className="group relative flex h-12 items-center px-4 text-[15px] font-medium focus-visible:outline-cream focus-visible:-outline-offset-4"
                    >
                        <span className="transition-transform duration-200 ease-standard group-hover:-translate-y-0.5">{l.label}</span>
                        <span className="absolute bottom-2 left-1/2 size-1.5 -translate-x-1/2 scale-0 rounded-full bg-cream transition-transform duration-200 ease-entrance group-hover:scale-100 group-aria-[current=true]:scale-100" />
                    </a>
                ))}
            </div>
            <a href="#contact" className="pointer-events-auto flex h-12 items-center rounded-full bg-red px-5 text-[15px] font-semibold text-cream ring-2 ring-cream transition-colors duration-200 hover:bg-red-600">
                Contact
            </a>
        </nav>
    )
}
