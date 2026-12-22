// Scrolls the whole page down and up and measures, frame by frame, whether the
// travelling rooster covers any text, button or image.
//   node tools/site/overlap.mjs [width height ...]      BASE=http://localhost:3111
// It reads the rooster's real outline from the sprite sheet, so it uses the
// pre-rendered hero (?hero=loop). The live body has the same size and poses.
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const { chromium } = createRequire(execFileSync('npm', ['root', '-g']).toString().trim() + '/')('playwright')
const base = process.env.BASE ?? 'http://localhost:3111'
const given = process.argv.slice(2).map(Number)
const sizes = given.length ? given.flatMap((n, i) => (i % 2 ? [] : [[n, given[i + 1]]])) : [[1440, 900], [1024, 768], [820, 1180], [390, 844]]
const browser = await chromium.launch()

async function check([w, h]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: w < 1024, hasTouch: w < 1024 })
    await page.goto(`${base}/?hero=loop`)
    await page.waitForTimeout(2500)
    const out = await page.evaluate(async () => {
        const COLS = 7, ROWS = 6, GX = 40, GY = 34
        const img = new Image()
        img.src = '/rooster/sheet.webp'
        await img.decode()
        const cv = Object.assign(document.createElement('canvas'), { width: COLS * GX, height: ROWS * GY })
        const g = cv.getContext('2d', { willReadFrequently: true })
        g.drawImage(img, 0, 0, cv.width, cv.height)
        const px = g.getImageData(0, 0, cv.width, cv.height).data
        const cells = Array.from({ length: COLS * ROWS }, (_, n) => {
            const pts = []
            for (let y = 0; y < GY; y++)
                for (let x = 0; x < GX; x++) if (px[(((n / COLS | 0) * GY + y) * cv.width + (n % COLS) * GX + x) * 4 + 3] > 90) pts.push([(x + 0.5) / GX, (y + 0.5) / GY])
            return pts
        })
        // Everything that must stay clear, in page coordinates.
        const zones = []
        const add = (r, what) => r.width > 2 && r.height > 2 && zones.push({ l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY, what })
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let n; (n = walk.nextNode()); ) {
            const el = n.parentElement
            if (!n.data.trim() || el.closest('nav, script, style, .strip, .sr-only, .pill')) continue
            const range = document.createRange()
            range.selectNodeContents(n)
            // The wordmark is a perch, set tight: its line box starts at the letters.
            if (el.matches('footer p[aria-hidden]')) add(el.getBoundingClientRect(), 'images: wordmark')
            else for (const r of range.getClientRects()) add(r, n.data.trim().slice(0, 40))
        }
        for (const el of document.querySelectorAll('.strip')) add(el.getBoundingClientRect(), `images: ${el.getAttribute('aria-label')}`)
        for (const el of document.querySelectorAll('main button, main a, footer a')) if (!el.closest('.strip')) add(el.getBoundingClientRect(), `button: ${(el.ariaLabel ?? el.textContent).slice(0, 30)}`)

        const el = document.getElementById('follower')
        const sprite = el.lastElementChild.firstElementChild
        const hits = {}
        const seen = { frames: 0, visible: 0 }
        const sample = () => {
            seen.frames++
            if (el.style.visibility !== 'visible') return
            seen.visible++
            const [bx, by] = sprite.style.backgroundPosition.split(' ').map(parseFloat)
            const cell = Math.round((bx / 100) * (COLS - 1)) + COLS * Math.round((by / 100) * (ROWS - 1))
            const flip = sprite.style.transform.includes('-1')
            const m = new DOMMatrix(getComputedStyle(el).transform)
            const [ox, oy] = getComputedStyle(el).transformOrigin.split(' ').map(parseFloat)
            const W = el.offsetWidth, H = el.offsetHeight
            const base = el.offsetParent.getBoundingClientRect()
            const cut = /inset\(\S+ \S+ ([\d.]+)px/.exec(el.style.clipPath)
            const floor = cut ? H - parseFloat(cut[1]) : Infinity
            for (const [u, v] of cells[cell] ?? []) {
                const x = (flip ? 1 - u : u) * W, y = v * H
                if (y > floor) continue
                const X = m.a * (x - ox) + m.c * (y - oy) + ox + m.e + base.left
                const Y = m.b * (x - ox) + m.d * (y - oy) + oy + m.f + base.top + scrollY
                if (Y < scrollY || Y > scrollY + innerHeight || X < 0 || X > innerWidth) continue
                for (const z of zones) {
                    const toes = z.what.startsWith('images') ? 10 : 0
                    if (X > z.l && X < z.r && Y > z.t + toes && Y < z.b) {
                        const k = (hits[z.what] ??= { frames: 0, points: 0, last: -1, at: scrollY | 0 })
                        k.points++
                        if (k.last !== seen.frames) k.frames++, (k.last = seen.frames)
                    }
                }
            }
        }
        const H = document.documentElement.scrollHeight - innerHeight
        const glide = (to, speed) =>
            new Promise((done) => {
                let last = performance.now()
                const f = (now) => {
                    const step = (speed * Math.min(50, now - last)) / 1000
                    last = now
                    const y = Math.abs(to - scrollY) <= step + 1 ? to : scrollY + Math.sign(to - scrollY) * step
                    scrollTo({ top: y, behavior: 'instant' })
                    sample()
                    y === to ? done() : requestAnimationFrame(f)
                }
                requestAnimationFrame(f)
            })
        const rest = (ms) => new Promise((done) => { const t = performance.now(); const f = () => (sample(), performance.now() - t > ms ? done() : requestAnimationFrame(f)); f() })
        // Down in reading steps, back up fast, then two quick flings.
        for (let y = 0; y < H; y += innerHeight * 0.55) { await glide(Math.min(H, y), 1500); await rest(650) }
        await glide(0, 2600)
        await glide(H, 5000)
        await glide(H * 0.4, 1200)
        return { zones: zones.length, seen, hits: Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, { frames: v.frames, points: v.points, at: v.at }])) }
    })
    await page.close()
    return [`${w}x${h}`, out]
}

let bad = 0
for (const [name, out] of await Promise.all(sizes.map(check))) {
    const n = Object.keys(out.hits).length
    bad += n
    console.log(`${name}: ${n ? 'COVERS' : 'clear'}, ${out.zones} zones, rooster on screen in ${out.seen.visible} of ${out.seen.frames} frames`)
    for (const [what, k] of Object.entries(out.hits)) console.log(`   ${k.frames} frames, ${k.points} points, from y ${k.at}: ${what}`)
}
await browser.close()
process.exitCode = bad ? 1 : 0
