'use client'

// The travelling rooster as frames from a sheet, for phones and weak graphics.
// The sheet is rendered from the same model by tools/site/capture.mjs.
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { asset } from '@/lib/asset'
import { follower, sheet } from '@/lib/follower'

type Name = keyof typeof sheet.clips

export default function SpriteBody() {
    const ref = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const el = ref.current!
        let phase = 0
        let shown = -1
        let flipped = 0
        const tick = (_: number, deltaMs: number) => {
            if (!follower.visible) return
            const name: Name = follower.clip in sheet.clips ? (follower.clip as Name) : 'Idle'
            const c = sheet.clips[name]
            phase += (deltaMs / 1000) * (name === 'Run' ? follower.runRate : 1)
            const t = follower.clipTime !== null && name !== 'Idle' && name !== 'Run' ? follower.clipTime : phase % c.dur
            const frame = c.start + Math.min(c.frames - 1, Math.floor((t / c.dur) * c.frames))
            const flip = follower.yaw < -0.05 ? -1 : 1
            if (frame !== shown) {
                shown = frame
                const col = frame % sheet.cols
                const row = Math.floor(frame / sheet.cols)
                el.style.backgroundPosition = `${(col / (sheet.cols - 1)) * 100}% ${(row / (sheet.rows - 1)) * 100}%`
            }
            if (flip !== flipped) {
                flipped = flip
                el.style.transform = `scaleX(${flip})`
            }
        }
        gsap.ticker.add(tick)
        return () => gsap.ticker.remove(tick)
    }, [])
    return (
        <div
            ref={ref}
            className="size-full"
            style={{ backgroundImage: `url(${asset('/rooster/sheet.webp')})`, backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%` }}
        />
    )
}
