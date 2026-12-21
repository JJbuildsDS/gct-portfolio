// Prepares public/ for the Next.js site.
//
// 1. Copies everything in static/ to public/, so every address that worked on
//    the older site (/avantus, /pdf.html, /favicons/..., /models/...) still works.
// 2. Builds the older Vite site into public/legacy, served at /legacy.
//
// static/ stays the source of truth. public/ holds only generated copies,
// except public/gct/, which holds the new site's own files and is in git.
//
// Flags: --no-legacy skips step 2 when public/legacy already exists (used by npm run dev).

import { cp, mkdir, access } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const from = path.join(root, 'static')
const to = path.join(root, 'public')
const legacyIndex = path.join(to, 'legacy', 'index.html')

const exists = async (p) => access(p).then(() => true, () => false)

const started = Date.now()
await mkdir(to, { recursive: true })
await cp(from, to, {
    recursive: true,
    force: true,
    filter: (src) => !src.endsWith('.DS_Store'),
})
console.log(`[sync-static] copied static/ to public/ in ${((Date.now() - started) / 1000).toFixed(1)}s`)

const skipLegacy = process.argv.includes('--no-legacy') && await exists(legacyIndex)
if(skipLegacy)
{
    console.log('[sync-static] public/legacy exists, skipping the legacy build')
}
else
{
    const result = spawnSync('npx', [ 'vite', 'build', '--mode', 'production' ], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
    if(result.status !== 0)
    {
        console.error('[sync-static] the legacy build failed')
        process.exit(result.status ?? 1)
    }
    if(!await exists(legacyIndex))
    {
        console.error('[sync-static] public/legacy/index.html is missing after the legacy build')
        process.exit(1)
    }
}
