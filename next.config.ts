import type { NextConfig } from 'next'

/**
 * Addresses that existed before the Next.js site and must keep working.
 * Each is a plain HTML file staged into /public by scripts/stage-public.mjs.
 */
const keptPages: Array<[string, string]> = [
    ['/legacy', '/legacy.html'],
    ['/pdf', '/pdf.html'],
    ['/avantus', '/avantus/index.html'],
    ['/avantus_v2', '/avantus_v2/index.html'],
    ['/avantus_v3', '/avantus_v3/index.html'],
    ['/pepperpods_insta_dec26', '/pepperpods_insta_dec26/index.html'],
    ['/peppermint_insta_dec26', '/peppermint_insta_dec26/index.html'],
]

const nextConfig: NextConfig = {
    devIndicators: false,
    reactStrictMode: true,
    poweredByHeader: false,
    async rewrites()
    {
        return keptPages.map(([source, destination]) => ({ source, destination }))
    },
}

export default nextConfig
