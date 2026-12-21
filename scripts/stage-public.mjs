/**
 * Stages everything the Next.js site serves from /public that is not
 * committed there:
 *
 * 1. Every file in static/ (the old Vite site's assets, plus the stand-alone
 *    pages such as /avantus and /pdf) is copied to public/ so each one keeps
 *    its old address.
 * 2. The old Vite site is built and its page becomes public/legacy.html,
 *    served at /legacy by a rewrite in next.config.ts. Its bundles go to
 *    public/assets/, which is where the page looks for them.
 *
 * Nothing in static/ or sources/ is moved or changed. public/site/ holds the
 * new site's own committed files and is never touched here.
 *
 * Flags: --static-only skips the old site's build (quicker for `npm run dev`).
 */
import { cp, mkdir, rm, copyFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const staticDir = path.join(root, 'static')
const publicDir = path.join(root, 'public')
const legacyOut = path.join(root, 'dist')
const staticOnly = process.argv.includes('--static-only')

await mkdir(publicDir, { recursive: true })

// 1. static/ -> public/ (public/site is ours and is left alone)
for (const entry of await readdir(staticDir))
{
    if (entry === 'site' || entry === '.DS_Store')
        continue
    await cp(path.join(staticDir, entry), path.join(publicDir, entry), { recursive: true, force: true })
}
console.log('[stage-public] static/ copied to public/')

// 2. Old site -> public/legacy.html + public/assets/
if (!staticOnly)
{
    const { build } = await import('vite')
    await build({
        configFile: path.join(root, 'vite.config.js'),
        mode: 'production',
        logLevel: 'warn',
        build: { copyPublicDir: false, outDir: legacyOut, emptyOutDir: true },
    })
    await rm(path.join(publicDir, 'assets'), { recursive: true, force: true })
    await cp(path.join(legacyOut, 'assets'), path.join(publicDir, 'assets'), { recursive: true })
    await copyFile(path.join(legacyOut, 'index.html'), path.join(publicDir, 'legacy.html'))
    console.log('[stage-public] old site built to public/legacy.html and public/assets/')
}
else if (!existsSync(path.join(publicDir, 'legacy.html')))
{
    console.log('[stage-public] --static-only: /legacy is not built. Run `npm run stage` once to build it.')
}
