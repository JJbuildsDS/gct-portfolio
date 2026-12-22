// Films the rooster into sprite sheets for phones and weak graphics.
// Usage: node tools/site/sprites/capture.cjs   (needs playwright and python3 with Pillow)
// Writes public/gct/rooster/*.webp and src/rooster/sheets.json.
const fs = require('fs')
const http = require('http')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')
const { chromium } = require('playwright')

const root = path.resolve(__dirname, '../../..')
const box = { width: 460, height: 380, unit: 288, ground: 34 }
const columns = 5
const clips = {
    Idle: { yaw: 0.2, frames: 16, seconds: 3 },
    Run: { yaw: 1.2, frames: 8, seconds: 0.4 },
    Wave: { yaw: 0, frames: 15, seconds: 1.5 },
    Karate_Chop: { yaw: 0.25, frames: 15, seconds: 1.733 },
    Karate_Kick: { yaw: 0.95, frames: 15, seconds: 1.667 },
    Karate_Bow: { yaw: 0.95, frames: 12, seconds: 1.833 },
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' }
const server = http.createServer((req, res) =>
{
    const url = new URL(req.url, 'http://localhost').pathname
    if(url === '/colors.json')
    {
        const source = fs.readFileSync(path.join(root, 'src/lib/brand.ts'), 'utf8')
        const pick = (name) => source.match(new RegExp(`${name}: '(#[0-9A-Fa-f]{6})'`))[1]
        res.setHeader('content-type', types['.json'])
        return res.end(JSON.stringify({ cream50: pick('cream50'), bounce: pick('bounce') }))
    }
    const file = path.join(root, path.normalize(url))
    if(!file.startsWith(root) || !fs.existsSync(file))
    {
        res.statusCode = 404
        return res.end()
    }
    res.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream')
    fs.createReadStream(file).pipe(res)
})

server.listen(0, '127.0.0.1', async () =>
{
    const raw = fs.mkdtempSync(path.join(os.tmpdir(), 'rooster-'))
    const out = path.join(root, 'public/gct/rooster')
    fs.mkdirSync(out, { recursive: true })
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
    const page = await browser.newPage()
    page.on('pageerror', (error) => console.error(error.message))
    await page.goto(`http://127.0.0.1:${server.address().port}/tools/site/sprites/index.html`)
    await page.waitForFunction(() => window.ready)
    const save = async (name, options) =>
        fs.writeFileSync(path.join(raw, name), Buffer.from((await page.evaluate((o) => window.frame(o), options)).split(',')[1], 'base64'))

    for(const [clip, { yaw, frames, seconds }] of Object.entries(clips))
    {
        const loops = clip === 'Idle' || clip === 'Run'
        for(let i = 0; i < frames; i++)
            await save(`${clip}-${String(i).padStart(2, '0')}.png`, { clip, yaw, time: seconds * i / (loops ? frames : frames - 1) * 0.999, ...box })
    }
    await save('still.png', { clip: 'Wave', yaw: 0.12, time: 0.7, width: 1000, height: 844, unit: 700, ground: 60 })
    await save('poster.png', { clip: 'Idle', yaw: clips.Idle.yaw, time: 0, ...box, width: box.width * 2, height: box.height * 2, unit: box.unit * 2, ground: box.ground * 2 })
    await browser.close()
    server.close()

    execFileSync('python3', ['-c', `
import sys, glob, os
from PIL import Image
raw, out, cols = sys.argv[1], sys.argv[2], int(sys.argv[3])
for clip in sys.argv[4:]:
    files = sorted(glob.glob(f'{raw}/{clip}-*.png'))
    frames = [Image.open(f).convert('RGBA') for f in files]
    w, h = frames[0].size
    sheet = Image.new('RGBA', (w * cols, h * -(-len(frames) // cols)))
    for i, frame in enumerate(frames):
        a = frame.getchannel('A')
        left, top, right, bottom = a.getbbox()
        if left < 1 or top < 1 or right > w - 1 or bottom > h - 1:
            print('touches the frame edge:', files[i], (left, top, right, bottom))
        sheet.paste(frame, (i % cols * w, i // cols * h))
    name = f'{out}/{clip.lower().replace("_", "-")}.webp'
    sheet.save(name, 'WEBP', quality=80, method=6, alpha_quality=80)
    print(name, sheet.size, f'{os.path.getsize(name) / 1024:.0f} KB')
Image.open(f'{raw}/still.png').save(f'{out}/still.webp', 'WEBP', quality=84, method=6)
Image.open(f'{raw}/poster.png').save(f'{out}/poster.webp', 'WEBP', quality=80, method=6)
print('poster', f'{os.path.getsize(out + "/poster.webp") / 1024:.0f} KB')
print('still', f'{os.path.getsize(out + "/still.webp") / 1024:.0f} KB')
`, raw, out, String(columns), ...Object.keys(clips)], { stdio: 'inherit' })

    const sheets = Object.fromEntries(Object.entries(clips).map(([clip, { frames, seconds }]) => [clip, { src: `/gct/rooster/${clip.toLowerCase().replace('_', '-')}.webp`, frames, seconds }]))
    fs.writeFileSync(path.join(root, 'src/rooster/sheets.json'), JSON.stringify({ ...box, columns, sheets }, null, 4) + '\n')
})
