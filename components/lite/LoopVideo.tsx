'use client'

import { useEffect, useRef, useState } from 'react'
import { onMode } from '@/lib/mode'

/** The pre-rendered hero loop for phones and machines with weak graphics. */
export function LoopVideo() {
    const [on, setOn] = useState(false)
    const [ready, setReady] = useState(false)
    const ref = useRef<HTMLVideoElement>(null)
    useEffect(() => onMode((m) => setOn(m === 'lite')), [])
    useEffect(() => {
        const v = ref.current
        if (!v) return
        const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()))
        io.observe(v)
        return () => io.disconnect()
    }, [on])
    if (!on) return null
    return (
        <video ref={ref} muted loop playsInline preload="auto" onPlaying={() => setReady(true)} style={{ opacity: ready ? 1 : 0 }}>
            <source src="/site/hero/loop.mp4" type="video/mp4" />
        </video>
    )
}
