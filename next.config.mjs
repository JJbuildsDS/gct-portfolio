import { readdirSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const staticDir = path.join(root, 'static')

// Addresses from the older site that were served without ".html".
// static/pdf.html was /pdf, static/avantus/index.html was /avantus, and so on.
// They are read from static/ so a new folder there keeps working without a change here.
function legacyPages()
{
    const pages = []
    for(const entry of readdirSync(staticDir, { withFileTypes: true }))
    {
        if(entry.isFile() && entry.name.endsWith('.html'))
        {
            const name = entry.name.slice(0, -5)
            pages.push({ source: `/${name}`, destination: `/${entry.name}` })
        }
        else if(entry.isDirectory() && existsSync(path.join(staticDir, entry.name, 'index.html')))
        {
            pages.push({ source: `/${entry.name}`, destination: `/${entry.name}/index.html` })
        }
    }
    return pages
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    async rewrites()
    {
        return [
            // The older 3D site, built by scripts/sync-static.mjs.
            { source: '/legacy', destination: '/legacy/index.html' },
            ...legacyPages(),
        ]
    },
}

export default nextConfig
