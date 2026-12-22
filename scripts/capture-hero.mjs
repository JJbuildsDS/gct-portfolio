// Renders the pre-made hero for phones, weak graphics and reduced motion from the
// same 3D scene the desktop uses: poster, loop and rooster sprite sheet.
//
//   GCT_CAPTURE=1 npx next build && npx next start -p 3100
//   node scripts/capture-hero.mjs poster|loop|sprites  (needs Playwright, ffmpeg)
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public/site/hero')
const tmp = process.env.CAPTURE_TMP ?? '/tmp/gct-capture'
const base = process.env.CAPTURE_URL ?? 'http://localhost:3100'
const [what = 'poster'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })

async function open(variant, width, height) {
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => console.error(e.message))
    await page.goto(`${base}/studio-capture/${variant}`)
    await page.waitForFunction(() => window.__gct, undefined, { timeout: 60000 })
    await page.waitForTimeout(400)
    return { browser, page }
}
const save = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
/** Plays the scene forward, frame for frame, without drawing. */
const skip = (page, frames, dt) =>
    page.evaluate(([n, dt]) => {
        const { gl, advance } = window.__gct
        const draw = gl.render
        gl.render = () => {}
        for (let i = 0; i < n; i++) advance((window.__clk += dt))
        gl.render = draw
    }, [frames, dt])
const settle = (page) =>
    page.evaluate(() => {
        window.__clk = 1
        for (let i = 0; i < 15; i++) window.__gct.advance((window.__clk += 0.05))
    })

if (what === 'poster') {
    const { browser, page } = await open('poster', 1440, 1080)
    await settle(page)
    save(join(tmp, 'poster.png'), await page.evaluate(() => {
        window.__gct.advance((window.__clk += 0.02))
        return document.querySelector('canvas').toDataURL('image/png')
    }))
    await browser.close()
}

if (what === 'loop') {
    const W = 960, H = 720, FPS = 24, JOBS = 4
    const total = Number(process.env.LOOP_SECONDS)
    const frames = Math.round(total * FPS)
    mkdirSync(join(tmp, 'loop'), { recursive: true })
    await Promise.all(
        Array.from({ length: JOBS }, async (_, j) => {
            const from = Math.floor((frames * j) / JOBS)
            const to = Math.floor((frames * (j + 1)) / JOBS)
            const { browser, page } = await open('poster', W, H)
            await settle(page)
            await skip(page, from, 1 / FPS)
            for (let f = from; f < to; f++) {
                const url = await page.evaluate((dt) => {
                    window.__gct.advance((window.__clk += dt))
                    const src = document.querySelector('canvas')
                    const c = (window.__flat ??= Object.assign(document.createElement('canvas'), { width: src.width, height: src.height }))
                    const x = c.getContext('2d')
                    x.fillStyle = getComputedStyle(document.documentElement).backgroundColor
                    x.fillRect(0, 0, c.width, c.height)
                    x.drawImage(src, 0, 0)
                    return c.toDataURL('image/jpeg', 0.95)
                }, 1 / FPS)
                save(join(tmp, 'loop', `${String(f).padStart(4, '0')}.jpg`), url)
            }
            await browser.close()
        }),
    )
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(tmp, 'loop/%04d.jpg'),
        '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', join(out, 'loop.mp4')])
}

if (what === 'sprites') {
    const CELL = 224
    const yaw = (28 * Math.PI) / 180
    const rows = [
        ['idle', 'Idle', yaw, 16, 3],
        ['down', 'Run', yaw, 8, 0.4],
        ['up', 'Run', yaw + Math.PI, 8, 0.4],
        ['wave', 'Wave', yaw, 16, 1.5],
        ['kick', 'Karate_Kick', yaw - 0.7, 16, 1.67],
    ]
    const { browser, page } = await open('sprite', CELL * 3, CELL * 3)
    await settle(page)
    const url = await page.evaluate(({ rows, CELL }) => {
        const g = window.__gct
        const sheet = Object.assign(document.createElement('canvas'), { width: CELL * 16, height: CELL * rows.length })
        const x = sheet.getContext('2d')
        const src = document.querySelector('canvas')
        rows.forEach(([, clip, yaw, n, len], r) => {
            g.brain.setClip(clip, 1, true)
            g.brain.yaw = yaw
            g.advance((window.__clk += 0.0001))
            for (const a of Object.values(g.rig.actions)) if (a !== g.rig.actions[clip]) a.stop()
            g.rig.actions[clip].stopFading().setEffectiveWeight(1)
            for (let i = 0; i < n; i++) {
                g.rig.actions[clip].time = (i / n) * len
                g.advance((window.__clk += 0.00001))
                x.drawImage(src, i * CELL, r * CELL, CELL, CELL)
            }
        })
        return sheet.toDataURL('image/png')
    }, { rows, CELL })
    save(join(tmp, 'sprites.png'), url)
    await browser.close()
    const clips = Object.fromEntries(rows.map(([name, , , frames, len], row) => [name, { row, frames, fps: Math.round((frames / len) * 10) / 10 }]))
    writeFileSync(join(out, 'sprites.json'), JSON.stringify({ cols: 16, rows: rows.length, clips }))
}
console.log(`${what} done`)
