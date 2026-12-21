// Builds the earlier Vite site (sources/ + static/) into public/legacy so the
// Next.js app can serve it at /legacy. Also copies the GPU benchmark data that
// the hero's weak-graphics check reads, so no visitor request leaves the site.
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'legacy')

mkdirSync(join(root, 'public', 'gpu'), { recursive: true })
cpSync(join(root, 'node_modules', 'detect-gpu', 'dist', 'benchmarks'), join(root, 'public', 'gpu'), { recursive: true })

if (process.env.SKIP_LEGACY === '1' && existsSync(join(out, 'index.html'))) {
    console.log('[legacy] SKIP_LEGACY=1 and public/legacy exists, keeping it')
    process.exit(0)
}

execSync('npx vite build --mode production --outDir ../public/legacy --emptyOutDir', { cwd: root, stdio: 'inherit' })

// The Vite build uses relative asset paths. A <base> tag keeps them pointing
// at /legacy/ whether the page is opened as /legacy or /legacy/index.html.
const indexPath = join(out, 'index.html')
let html = readFileSync(indexPath, 'utf8')
if (!html.includes('<base ')) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n    <base href="/legacy/">')
    writeFileSync(indexPath, html)
}
console.log('[legacy] built into public/legacy')
