import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { NextConfig } from 'next'

// Standalone pages that lived at the site root before the new site. They are
// plain HTML in static/, copied to public/ by scripts/build-legacy.mjs, so each
// address is mapped to its file here. New ones are picked up by themselves.
const dir = join(process.cwd(), 'static')
const entries = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : []
const folders = entries.filter((e) => e.isDirectory() && existsSync(join(dir, e.name, 'index.html'))).map((e) => e.name)
const files = entries.filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => e.name.slice(0, -5))

const nextConfig: NextConfig = {
    reactStrictMode: true,
    async redirects() {
        return [
            // The earlier site uses relative asset paths, so it has to be opened at its file.
            { source: '/legacy', destination: '/legacy/index.html', permanent: false },
        ]
    },
    async rewrites() {
        return {
            beforeFiles: [
                ...folders.map((name) => ({ source: `/${name}`, destination: `/${name}/index.html` })),
                ...files.map((name) => ({ source: `/${name}`, destination: `/${name}.html` })),
            ],
            afterFiles: [],
            fallback: [],
        }
    },
}

export default nextConfig
