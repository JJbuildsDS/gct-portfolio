'use client'

import { useEffect, useState } from 'react'

const links = [
    { href: '#work', label: 'Work', watch: ['work', 'brands', 'social', 'film'] },
    { href: '#about', label: 'About', watch: ['about'] },
]

/** Pill nav, fixed at the bottom centre at every scroll position. */
export function Nav()
{
    const [current, setCurrent] = useState<string | null>(null)
    useEffect(() =>
    {
        const ids = links.flatMap((link) => link.watch)
        const visible = new Set<string>()
        const observer = new IntersectionObserver((entries) =>
        {
            for (const entry of entries)
            {
                if (entry.isIntersecting)
                    visible.add(entry.target.id)
                else
                    visible.delete(entry.target.id)
            }
            const active = links.find((link) => link.watch.some((id) => visible.has(id)))
            setCurrent(active?.href ?? null)
        }, { rootMargin: '-45% 0px -50% 0px' })
        ids.forEach((id) =>
        {
            const element = document.getElementById(id)
            if (element)
                observer.observe(element)
        })
        return () => observer.disconnect()
    }, [])

    return (
        <nav className="nav" id="site-nav" aria-label="Main">
            <a className="nav-pill nav-home" href="#top" aria-label="Studio GCT, back to top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/site/brand/roundel.svg" alt="" width={38} height={38} />
            </a>
            <div className="nav-pill nav-links">
                {links.map((link) => (
                    <a key={link.href} className="nav-link" href={link.href} aria-current={current === link.href ? 'true' : undefined}>
                        {link.label}
                    </a>
                ))}
            </div>
            <a className="nav-pill nav-cta" href="#contact">Contact</a>
        </nav>
    )
}
