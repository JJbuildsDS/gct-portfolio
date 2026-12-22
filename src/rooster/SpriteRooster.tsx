'use client'

import { useEffect, useRef } from 'react'
import type { RoosterBrain } from './brain'
import sprites from './sheets.json'
import type { ClipName } from './types'

// The rooster for phones and weak graphics: the same behaviour as the live one, drawn
// from sheets filmed by tools/site/sprites/capture.cjs. Nothing here touches WebGL.

type SheetName = keyof typeof sprites.sheets
const stand: Record<ClipName, SheetName> = {
    Idle: 'Idle', Run: 'Run', Peek: 'Idle', Wave: 'Wave',
    Karate_Chop: 'Karate_Chop', Karate_Punch: 'Karate_Chop', Karate_Kick: 'Karate_Kick', Karate_Bow: 'Karate_Bow',
}

export function SpriteRooster({ brain }: { brain: RoosterBrain })
{
    const layer = useRef<HTMLDivElement>(null)
    const figure = useRef<HTMLDivElement>(null)
    const picture = useRef<HTMLCanvasElement>(null)
    const shadow = useRef<HTMLDivElement>(null)
    const roundel = useRef<HTMLDivElement>(null)

    useEffect(() =>
    {
        const { sheets, columns, width, height, unit } = sprites
        const loaded = new Map<SheetName, HTMLImageElement>()
        const load = async (name: SheetName) =>
        {
            const image = new Image()
            image.src = sheets[name].src
            await image.decode()
            loaded.set(name, image)
        }

        let clip: SheetName = 'Idle'
        let once = false
        let rate = 1
        let time = 0
        let flip = false
        let shown = ''
        let raf = 0
        let last = performance.now()
        let stopped = false

        const start = (name: ClipName, timeScale: number, playOnce: boolean) =>
        {
            const next = loaded.has(stand[name]) ? stand[name] : 'Idle'
            if(playOnce || next !== clip)
                time = 0
            clip = next
            once = playOnce && next !== 'Idle'
            rate = timeScale
        }

        const frame = (now: number) =>
        {
            raf = requestAnimationFrame(frame)
            const dt = Math.min((now - last) / 1000, 0.05)
            last = now
            brain.update(dt)
            time += dt * rate

            const el = figure.current
            const pic = picture.current
            const p = brain.pose
            if(!el || !pic || !shadow.current || !roundel.current)
                return
            const sheet = sheets[clip]
            const progress = once ? Math.min(time / sheet.seconds, 0.999) : (time / sheet.seconds) % 1
            const index = Math.floor(progress * sheet.frames)
            const key = `${clip}${index}`
            const image = loaded.get(clip)
            const ctx = pic.getContext('2d')
            if(key !== shown && image && ctx)
            {
                shown = key
                ctx.clearRect(0, 0, width, height)
                ctx.drawImage(image, index % columns * width, Math.floor(index / columns) * height, width, height, 0, 0, width, height)
            }
            // Frames are filmed facing right.
            if(Math.abs(p.yaw) > 0.3)
                flip = p.yaw < 0
            else if(clip === 'Wave' || clip === 'Karate_Chop')
                flip = false

            const scale = p.height / unit
            const air = Math.min(p.hop / p.height, 1)
            layer.current?.style.setProperty('z-index', brain.overNav ? '60' : '10')
            el.style.visibility = p.visible ? 'visible' : 'hidden'
            el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${scale})`
            pic.style.transform = `translateY(${-p.hop / scale}px) scaleX(${flip ? -1 : 1})`
            shadow.current.style.opacity = String(1 - air * 0.8)
            roundel.current.style.transform = `scale(${p.roundel})`
        }

        // The page itself comes first.
        const pageLoaded = new Promise<void>((resolve) =>
        {
            if(document.readyState === 'complete')
                resolve()
            else
                window.addEventListener('load', () => resolve(), { once: true })
        })
        pageLoaded.then(() => Promise.all([load('Idle'), load('Run')])).then(async () =>
        {
            if(stopped)
                return
            brain.setAnim({
                loop: (name, timeScale = 1) => start(name, timeScale, false),
                once: (name, timeScale = 1) => start(name, timeScale, true),
            })
            last = performance.now()
            raf = requestAnimationFrame(frame)
            for(const name of ['Wave', 'Karate_Chop', 'Karate_Kick', 'Karate_Bow'] as const)
                await load(name)
        }).catch(() => {}) // without its sheets the page simply has no rooster

        return () =>
        {
            stopped = true
            cancelAnimationFrame(raf)
        }
    }, [brain])

    const { width, height, unit, ground } = sprites
    return (
        <div ref={layer} className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
            <div ref={figure} className="absolute left-0 top-0 h-0 w-0 will-change-transform" style={{ visibility: 'hidden' }}>
                <div ref={roundel} className="absolute rounded-full bg-red" style={{ width: unit * 1.24, height: unit * 1.24, left: unit * -0.62, top: unit * -1.1, transform: 'scale(0)' }} />
                <div ref={shadow} className="absolute" style={{ width: unit * 0.98, height: unit * 0.16, left: unit * -0.49, top: unit * -0.08, background: 'radial-gradient(closest-side, rgb(0 0 0 / 0.38), rgb(0 0 0 / 0.16) 50%, transparent)' }} />
                <canvas ref={picture} width={width} height={height} className="absolute max-w-none" style={{ width, height, left: -width / 2, top: ground - height }} />
            </div>
        </div>
    )
}
