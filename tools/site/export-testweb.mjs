// Builds the site as static files that work under /testweb and copies them to
// a folder, for the test address on the current studiogct.com:
//   node tools/site/export-testweb.mjs <checkout of main>/static/testweb
// The password check is not part of these files. It is middleware.js on main.
import { execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const target = process.argv[2]
if (!target) throw new Error('Say where to put the files.')
if (existsSync(target) && readdirSync(target).length) throw new Error(`${target} is not empty. Move the earlier build away first.`)

mkdirSync(join(root, 'public', 'gpu'), { recursive: true })
cpSync(join(root, 'node_modules', 'detect-gpu', 'dist', 'benchmarks'), join(root, 'public', 'gpu'), { recursive: true })
execSync('npx next build', { cwd: root, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_BASE_PATH: '/testweb' } })

mkdirSync(target, { recursive: true })
// Not copied: the earlier site (public/legacy) and the capture page.
for (const name of ['index.html', '_next', 'brand', 'gpu', 'hero', 'models', 'rooster', 'work']) cpSync(join(root, 'out', name), join(target, name), { recursive: true })
console.log(`Copied to ${target}`)
