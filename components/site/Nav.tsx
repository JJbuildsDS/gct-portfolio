'use client'

import { useEffect, useState } from 'react'
import { Shades } from './Shades'

const links = [
    { id: 'work', label: 'Work' },
    { id: 'about', label: 'About' },
]

export function Nav() {
    const [active, setActive] = useState('')
    useEffect(() => {
        const els = ['top', 'work', 'about', 'contact'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
        const seen = new IntersectionObserver(
            (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
            { rootMargin: '-50% 0px -49% 0px' },
        )
        els.forEach((el) => seen.observe(el))
        return () => seen.disconnect()
    }, [])
    return (
        <nav className="nav" aria-label="Main">
            <div className="nav-group">
                <a href="#top" className="flex h-[52px] items-center pl-1 pr-2" aria-label="Studio GCT, back to top">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/site/brand/gct-roundel.svg" alt="" width={38} height={38} />
                </a>
                {links.map((l) => (
                    <a key={l.id} href={`#${l.id}`} className="nav-link" aria-current={active === l.id ? 'true' : undefined}>
                        {l.label}
                        <Shades />
                    </a>
                ))}
            </div>
            <a href="#contact" className="pill h-[52px] bg-red text-cream hover:bg-red-600">Contact</a>
        </nav>
    )
}
