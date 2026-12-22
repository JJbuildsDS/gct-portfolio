// Builds the earlier Vite site (sources/ + static/) into public/legacy so that
// Next.js serves it at /legacy, then lifts the standalone pages that have
// always lived at the site root (/avantus, /pdf and friends) back to the root.
// Nothing in sources/ or static/ is changed or removed.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')
const legacy = join(pub, 'legacy')

// Pages that must keep their root address: every folder in static/ with its own
// index.html, and every loose .html file. New ones are picked up by themselves
// (next.config.ts maps the addresses the same way).
const ROOT_ROUTES = readdirSync(join(root, 'static'), { withFileTypes: true })
    .filter((e) => (e.isDirectory() ? existsSync(join(root, 'static', e.name, 'index.html')) : e.name.endsWith('.html')))
    .map((e) => e.name)

mkdirSync(pub, { recursive: true })

execFileSync(
    process.execPath,
    [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'production', '--outDir', '../public/legacy', '--emptyOutDir'],
    { cwd: root, stdio: 'inherit' },
)

for (const name of ROOT_ROUTES) {
    const from = join(legacy, name)
    const to = join(pub, name)
    if (!existsSync(from)) {
        console.warn(`[build-legacy] ${name} was not in the legacy build, skipped`)
        continue
    }
    rmSync(to, { recursive: true, force: true }) // build output only, see .gitignore
    renameSync(from, to)
    console.log(`[build-legacy] /${name} kept at the site root`)
}
console.log('[build-legacy] earlier site is at /legacy')
