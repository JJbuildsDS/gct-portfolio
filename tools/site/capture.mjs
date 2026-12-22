// Renders the pre-made versions of the hero from the live scene, frame by
// frame, through the /capture page of a running dev server.
//   node tools/site/capture.mjs sprites|poster|loop [tall|wide] [work dir]
// sprites -> public/rooster/sheet.webp   poster -> public/hero/<shape>.webp
// loop    -> public/hero/<shape>.mp4 (one full lap, so it loops without a cut)
// Needs Playwright (global is fine), ffmpeg and Python with Pillow.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const globalModules = execFileSync('npm', ['root', '-g']).toString().trim()
const { chromium } = createRequire(globalModules + '/')('playwright')
const [, , job, shape = 'tall', work = '/tmp/gct-capture'] = process.argv
const base = process.env.BASE ?? 'http://localhost:3111'
const sizes = { tall: [720, 1140], wide: [1440, 900] }
const FPS = 24
mkdirSync(work, { recursive: true })

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('[pageerror]', e.message))

if (job === 'sprites') {
    const S = { cols: 7, rows: 6, w: 300, h: 255 }
    await page.setViewportSize({ width: S.w, height: S.h })
    await page.goto(`${base}/capture?sprite&w=${S.w}&h=${S.h}`)
    await page.waitForFunction(() => window.__gctSprite, null, { timeout: 60000 })
    const url = await page.evaluate(async (S) => {
        const { follower, step } = window.__gctSprite
        const src = document.querySelector('#stage canvas')
        const out = Object.assign(document.createElement('canvas'), { width: S.cols * S.w, height: S.rows * S.h })
        const g = out.getContext('2d')
        let i = 0
        const put = () => {
            g.drawImage(src, (i % S.cols) * S.w, Math.floor(i / S.cols) * S.h, S.w, S.h)
            i++
        }
        const run = (clip, yaw, n, dur, timed) => {
            Object.assign(follower, { clip, yaw, runRate: 1, clipTime: timed ? 0 : null })
            for (let k = 0; k < n; k++) {
                if (timed) follower.clipTime = ((k + 0.5) / n) * dur
                step(dur / n)
                put()
            }
        }
        run('Run', 1.35, 10, 0.4, false)
        run('Idle', 0.35, 8, 3, false)
        run('Wave', 0.35, 12, 1.5, true)
        run('Karate_Chop', 0.9, 12, 1.7333, true)
        return out.toDataURL('image/png')
    }, S)
    writeFileSync(join(work, 'sheet.png'), Buffer.from(url.split(',')[1], 'base64'))
    mkdirSync(join(root, 'public/rooster'), { recursive: true })
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${work}/sheet.png').save('${root}/public/rooster/sheet.webp', quality=84, method=6)`])
} else {
    const [w, h] = sizes[shape]
    mkdirSync(join(root, 'public/hero'), { recursive: true })
    await page.setViewportSize({ width: w, height: h })
    await page.goto(`${base}/capture?w=${w}&h=${h}`)
    await page.waitForFunction(() => window.__gctHero, null, { timeout: 60000 })
    for (let i = 0; i < 60; i++) {
        await page.evaluate(() => window.__gctHero.step(0.0001))
        if (await page.evaluate(() => document.documentElement.dataset.ready === '1')) break
        await page.waitForTimeout(150)
    }
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    // The scene is transparent, so each frame is laid over the page colour.
    const grab = (dt, type) =>
        page.evaluate(
            ([dt, type]) => {
                window.__gctHero.step(dt)
                const src = document.querySelector('#stage canvas')
                const c = (window.__flat ??= Object.assign(document.createElement('canvas'), { width: src.width, height: src.height }))
                const g = c.getContext('2d')
                g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--gct-cream')
                g.fillRect(0, 0, c.width, c.height)
                g.drawImage(src, 0, 0)
                return c.toDataURL(type, 0.95).split(',')[1]
            },
            [dt, type],
        )
    if (job === 'poster') {
        writeFileSync(join(work, `${shape}.png`), Buffer.from(await grab(0.0001, 'image/png'), 'base64'))
        execFileSync('python3', ['-c', `from PIL import Image; Image.open('${work}/${shape}.png').convert('RGB').save('${root}/public/hero/${shape}.webp', quality=84, method=6)`])
    } else {
        const length = await page.evaluate(() => window.__gctHero.length)
        const frames = Math.round(length * FPS)
        const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', join(root, `public/hero/${shape}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] })
        for (let i = 0; i < frames; i++) {
            const buf = Buffer.from(await grab(length / frames, 'image/jpeg'), 'base64')
            if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r))
            if (i % 48 === 0) console.log(shape, i, '/', frames)
        }
        ff.stdin.end()
        await new Promise((r) => ff.on('close', r))
    }
}
await browser.close()
console.log('done', job, shape)
