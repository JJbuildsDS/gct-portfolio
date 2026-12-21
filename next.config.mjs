import fs from 'node:fs'
import path from 'node:path'

/*
 * The site that existed before this build (a Vite app in sources/ with its
 * assets in static/) is built into public/legacy by `npm run build:legacy`.
 * Every address it used to answer at the root keeps working:
 *   /legacy            the old home page
 *   /avantus, /pdf ... every folder in static/ with an index.html and every
 *                      .html file at the top of static/
 *   any other path     falls back to the same path under /legacy, so the old
 *                      pages still find their images, models and sounds
 */
const staticDir = path.join(process.cwd(), 'static')

function legacyPages() {
    const rules = []
    if (!fs.existsSync(staticDir)) return rules
    for (const entry of fs.readdirSync(staticDir, { withFileTypes: true })) {
        if (entry.isDirectory() && fs.existsSync(path.join(staticDir, entry.name, 'index.html'))) {
            rules.push({ source: `/${entry.name}`, destination: `/legacy/${entry.name}/index.html` })
        }
        else if (entry.isFile() && entry.name.endsWith('.html')) {
            const name = entry.name.replace(/\.html$/, '')
            rules.push({ source: `/${name}`, destination: `/legacy/${entry.name}` })
        }
    }
    return rules
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    async redirects() {
        return [
            { source: '/legacy', destination: '/legacy/index.html', permanent: false },
        ]
    },
    async rewrites() {
        return {
            beforeFiles: legacyPages(),
            afterFiles: [],
            fallback: [
                { source: '/:path*', destination: '/legacy/:path*' },
            ],
        }
    },
}

export default nextConfig
