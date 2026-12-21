'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false })

export default function CaptureStage() {
    const [size, setSize] = useState<{ w: number; h: number } | null>(null)
    useEffect(() => {
        const q = new URLSearchParams(window.location.search)
        setSize({ w: Number(q.get('w') ?? 1280), h: Number(q.get('h') ?? 800) })
    }, [])
    if (!size) return null
    return (
        <div id="stage" className="relative bg-cream" style={{ width: size.w, height: size.h }}>
            <HeroScene active capture onReady={() => document.documentElement.setAttribute('data-ready', '1')} />
        </div>
    )
}
