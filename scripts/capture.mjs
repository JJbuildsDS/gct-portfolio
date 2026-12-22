/**
 * Films the hero scene and the rooster for everyone who does not get live
 * 3D: the poster, the phone loop, the wide loop and the sprite sheet. It
 * opens the site's own /capture page and steps it frame by frame, so the
 * films always match the live scene.
 *
 *   npm run build && npm start            (in one terminal)
 *   node scripts/capture.mjs all          (in another)
 *
 * Jobs: posters, sprites, loop-phone, loop-wide, all. Needs Playwright with
 * Chromium, ffmpeg and sharp. Output goes to public/site/hero/.
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = process.env.CAPTURE_URL ?? 'http://localhost:3000'
const job = process.argv[2] ?? 'all'
const out = new URL('../public/site/hero/', import.meta.url).pathname
const data = new URL('../src/data/', import.meta.url).pathname
const FPS = 24
/** The moment of the wave, facing the viewer. The stills show it and the loops start on it. */
const WAVE = Number(process.env.CAPTURE_WAVE ?? 5)

await mkdir(out, { recursive: true })
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

async function open(query, width, height)
{
    const page = await browser.newPage({ viewport: { width, height } })
    await page.goto(`${base}/capture?${query}&w=${width}&h=${height}`)
    await page.waitForFunction(() => window.__hero || window.__rooster, null, { timeout: 60000 })
    // Draw a few frames first so the reflections and shadows are ready.
    await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__hero?.frame(0) })
    return page
}

/** One hero frame over the page colour, as JPEG or PNG bytes. */
async function heroFrame(page, time, type = 'image/jpeg', absent = false)
{
    const url = await page.evaluate(([t, mime, empty]) =>
    {
        window.__hero.frame(t, empty)
        const source = document.querySelector('canvas')
        const flat = (window.__flat ??= document.createElement('canvas'))
        flat.width = source.width
        flat.height = source.height
        const context = flat.getContext('2d')
        context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--gct-cream')
        context.fillRect(0, 0, flat.width, flat.height)
        context.drawImage(source, 0, 0)
        return flat.toDataURL(mime, 0.94)
    }, [time, type, absent])
    return Buffer.from(url.split(',')[1], 'base64')
}

async function posters()
{
    // 3:1 and cropped at the sides by the page, so it lines up with the live scene on any wide screen
    const wide = await open('what=hero&scale=2', 1350, 450)
    await sharp(await heroFrame(wide, WAVE, 'image/png')).webp({ quality: 84 }).toFile(`${out}poster-wide.webp`)
    // The same set with nobody on it, for the moment the rooster has left the film.
    await sharp(await heroFrame(wide, WAVE, 'image/png', true)).webp({ quality: 82 }).toFile(`${out}empty-wide.webp`)
    await wide.close()
    const phone = await open('what=hero&tight=1&scale=2', 390, 450)
    await sharp(await heroFrame(phone, WAVE, 'image/png')).webp({ quality: 82 }).toFile(`${out}poster-phone.webp`)
    await sharp(await heroFrame(phone, WAVE, 'image/png', true)).webp({ quality: 80 }).toFile(`${out}empty-phone.webp`)
    await phone.close()
}

async function loop(name, query, width, height, crf)
{
    const page = await open(query, width, height)
    const period = await page.evaluate(() => window.__hero.period)
    const frames = Math.round(period * FPS)
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-vf', 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', `${out}${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
    for (let i = 0; i < frames; i++)
    {
        const bytes = await heroFrame(page, (WAVE + (i / frames) * period) % period)
        if (!ffmpeg.stdin.write(bytes))
            await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve))
    }
    ffmpeg.stdin.end()
    // Where the rooster stands at each moment, so it can jump out of the film from the right spot.
    const path = await page.evaluate(([count, start]) => Array.from({ length: count }, (_, i) =>
    {
        const { x, y } = window.__hero.frame((start + (i / count) * window.__hero.period) % window.__hero.period)
        return [Number(x.toFixed(3)), Number(y.toFixed(3))]
    }), [48, WAVE])
    await writeFile(`${data}hero-${name}.json`, `${JSON.stringify(path)}\n`)
    await new Promise((resolve, reject) => ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}`)))))
    await page.close()
    console.log(`${name}: ${frames} frames, ${period.toFixed(2)} s`)
}

async function sprites()
{
    // Rows and turns match src/components/rooster/sprite.ts
    const rows = [['Run', 1.2], ['Idle', 0.5], ['Karate_Kick', 1.1], ['Wave', 0.3], ['Peek', 0]]
    const columns = 10
    const cell = 224
    const page = await open('what=rooster', cell, cell)
    const tiles = []
    for (const [row, [clip, yaw]] of rows.entries())
    {
        for (let column = 0; column < columns; column++)
        {
            const url = await page.evaluate(([name, turn, part]) =>
            {
                const api = window.__rooster
                const time = part * api.durations[name]
                api.frame(name, time, turn)
                api.frame(name, time, turn)
                return document.querySelector('canvas').toDataURL('image/png')
            }, [clip, yaw, clip === 'Run' || clip === 'Idle' ? column / columns : column / (columns - 1)])
            tiles.push({ input: Buffer.from(url.split(',')[1], 'base64'), left: column * cell, top: row * cell })
        }
    }
    console.log('durations', await page.evaluate(() => window.__rooster.durations))
    await sharp({ create: { width: columns * cell, height: rows.length * cell, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite(tiles).webp({ quality: 82, alphaQuality: 90 }).toFile(`${out}rooster-sprites.webp`)
    await page.close()
}

if (job === 'posters' || job === 'all')
    await posters()
if (job === 'sprites' || job === 'all')
    await sprites()
if (job === 'loop-phone' || job === 'all')
    await loop('loop-phone', 'what=hero&tight=1&scale=2', 390, 450, 25)
if (job === 'loop-wide' || job === 'all')
    await loop('loop-wide', 'what=hero&scale=1.5', 1200, 400, 25)
await browser.close()
