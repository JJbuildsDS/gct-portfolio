/*
 * Pre-render the hero poster, the hero loop and the rooster sprite sheet from
 * the live 3D code, so phones and weak machines see the same scene.
 *
 * Start the site first (npm run build:site && npm run start -- -p 3101), then:
 *   node tools/site/render_hero.mjs poster|loop|sprites [http://localhost:3101]
 *
 * Needs Playwright with Chromium, and ffmpeg for the loop. Frames are stepped
 * by hand, one at a time, so software graphics give the same result as a GPU.
 */
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const require = createRequire(import.meta.url)
let chromium
try { ({ chromium } = require('playwright')) }
catch { ({ chromium } = require(`${process.env.NODE_PATH || '/opt/node22/lib/node_modules'}/playwright`)) }

const job = process.argv[2] ?? 'poster'
const only = process.argv[4]
const base = process.argv[3] ?? 'http://localhost:3101'
const CREAM = '#FAF1E0' // Malai Cream, src/lib/brand.ts
const LAYOUTS = {
    wide: { poster: [1920, 1080], loop: [960, 540], bitrate: 27 },
    tall: { poster: [1000, 1000], loop: [600, 600], bitrate: 28 },
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

async function openHero(layout, [w, h]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    page.on('pageerror', (error) => console.log('page error', error.message))
    await page.goto(`${base}/?capture=hero&layout=${layout}`)
    await page.addStyleTag({ content: `:root{--capture-w:${w}px;--capture-h:${h}px}` })
    await page.waitForFunction(() => window.__gctStep, null, { timeout: 60000 })
    await page.waitForTimeout(3500)
    await page.evaluate(() => { for (let i = 1; i < 4; i++) window.__gctStep(i * 0.001) })
    await page.waitForTimeout(1500)
    return page
}

const grab = (page, t, type = 'image/png') => page.evaluate(([time, mime]) => {
    window.__gctStep(time)
    const source = document.querySelector('#hero-stage canvas')
    const out = window.__out ?? (window.__out = document.createElement('canvas'))
    out.width = source.width
    out.height = source.height
    const g = out.getContext('2d')
    g.fillStyle = window.__cream
    g.fillRect(0, 0, out.width, out.height)
    g.drawImage(source, 0, 0)
    return out.toDataURL(mime, 0.96).split(',')[1]
}, [t, type])

if (job === 'poster') {
    mkdirSync('public/gct/hero', { recursive: true })
    await Promise.all(Object.entries(LAYOUTS).filter(([name]) => !only || only === name).map(async ([name, info]) => {
        const page = await openHero(name, info.poster)
        await page.evaluate((c) => { window.__cream = c }, CREAM)
        for (let i = 1; i <= 8; i++) await page.evaluate((t) => window.__gctStep(t), i * 0.09)
        const png = Buffer.from(await grab(page, 0.8), 'base64')
        await sharp(png).webp({ quality: 84, effort: 6 }).toFile(`public/gct/hero/poster-${name}.webp`)
        console.log('poster', name)
    }))
}

if (job === 'loop') {
    const FPS = 24
    const OFFSET = 20 // Start where the poster was taken, standing at the front.
    await Promise.all(Object.entries(LAYOUTS).filter(([name]) => !only || only === name).map(async ([name, info]) => {
        const page = await openHero(name, info.loop)
        await page.evaluate((c) => { window.__cream = c }, CREAM)
        const seconds = await page.evaluate(() => window.__gctLoopSeconds)
        const total = Math.round(seconds * FPS)
        const file = `public/gct/hero/loop-${name}`
        const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
            '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(info.bitrate),
            '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', `${file}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
        const done = new Promise((resolve) => ffmpeg.on('close', resolve))
        // One full cycle to settle the mixer and the head turn, then record the next.
        for (let i = 1; i < total + OFFSET; i++) await page.evaluate((t) => window.__gctStep(t), i / FPS)
        for (let i = 0; i < total; i++) {
            const jpeg = await grab(page, seconds + (i + OFFSET) / FPS, 'image/jpeg')
            if (!ffmpeg.stdin.write(Buffer.from(jpeg, 'base64'))) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve))
        }
        ffmpeg.stdin.end()
        await done
        console.log('loop', name, total, 'frames')
    }))
}

if (job === 'sprites') {
    mkdirSync('public/gct/rooster', { recursive: true })
    const W = 240
    const H = 280
    const rows = [
        ['Run', 8, 0.4, Math.PI / 2],
        ['Run', 8, 0.4, 0],
        ['Run', 8, 0.4, Math.PI],
        ['Idle', 8, 3, 0.25],
        ['Wave', 10, 1.5, 0],
        ['Karate_Kick', 10, 1.667, 0.6],
    ]
    const page = await browser.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 1 })
    page.on('pageerror', (error) => console.log('page error', error.message))
    await page.goto(`${base}/?capture=sprite`)
    await page.waitForFunction(() => window.__gctPose && window.__gctPose('Idle', 0, 0), null, { timeout: 60000 })
    await page.waitForTimeout(1500)
    const tiles = []
    for (const [r, [clip, frames, seconds, yaw]] of rows.entries()) {
        for (let f = 0; f < frames; f++) {
            const looping = clip === 'Run' || clip === 'Idle'
            const t = looping ? (f / frames) * seconds : (f / (frames - 1)) * (seconds - 0.02)
            const png = await page.evaluate(([c, time, y]) => {
                window.__gctPose(c, time, y)
                window.__gctPose(c, time, y)
                return document.querySelector('#sprite-stage canvas').toDataURL('image/png').split(',')[1]
            }, [clip, t, yaw])
            tiles.push({ input: Buffer.from(png, 'base64'), left: f * W, top: r * H })
        }
    }
    const sheet = await sharp({ create: { width: W * 10, height: H * rows.length, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).png().toBuffer()
    await sharp(sheet).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile('public/gct/rooster/sheet.webp')
    await sharp(sheet).resize({ width: W * 10 * 0.75 }).webp({ quality: 80, alphaQuality: 85, effort: 6 }).toFile('public/gct/rooster/sheet-small.webp')
    await sharp(tiles[3 * 8].input).webp({ quality: 90 }).toFile('public/gct/rooster/still.webp')
    console.log('sprites', tiles.length)
}

await browser.close()
