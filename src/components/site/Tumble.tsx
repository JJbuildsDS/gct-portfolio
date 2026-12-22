'use client'

import { useEffect, useRef, useState } from 'react'
import { studio } from '@/content/studio'

const LOOKS = [
    { tilt: -6, x: '-4%', ground: 'var(--color-red)', ink: 'var(--color-cream)' },
    { tilt: 5, x: '3%', ground: 'var(--color-white)', ink: 'var(--color-black)' },
    { tilt: -4, x: '-2%', ground: 'var(--color-ghee)', ink: 'var(--color-black)' },
    { tilt: 8, x: '4%', ground: 'var(--color-black)', ink: 'var(--color-cream)' },
    { tilt: -7, x: '0%', ground: 'var(--color-white)', ink: 'var(--color-red)' },
]

/** What the studio does, as a pile of brand stickers that drop in once when the section arrives. */
export function Tumble() {
    const root = useRef<HTMLUListElement>(null)
    const [landed, setLanded] = useState(false)
    useEffect(() => {
        const node = root.current
        if (!node) return
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setLanded(true)
                observer.disconnect()
            }
        }, { threshold: 0.35 })
        observer.observe(node)
        return () => observer.disconnect()
    }, [])
    return (
        <ul ref={root} className={`tumble wrap ${landed ? 'has-landed' : ''}`} aria-label="What we do">
            {studio.services.map((service, i) => (
                <li key={service.name} style={{ ['--tilt' as string]: `${LOOKS[i].tilt}deg`, ['--shift' as string]: LOOKS[i].x, ['--i' as string]: i }}>
                    <span className="sticker tumble-sticker" style={{ background: LOOKS[i].ground, color: LOOKS[i].ink }}>
                        <b className="font-display text-[22px] font-black leading-none md:text-[34px]">{service.name}</b>
                        <span className="text-[14px] leading-tight md:text-[16px]">{service.detail}</span>
                    </span>
                </li>
            ))}
        </ul>
    )
}
