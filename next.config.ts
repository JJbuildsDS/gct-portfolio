import type { NextConfig } from 'next'

// Standalone pages that lived at the site root before the new site. They are
// plain HTML files in public/, so each address is mapped to its file here.
const rootPages = ['avantus', 'avantus_v2', 'avantus_v3', 'peppermint_insta_dec26', 'pepperpods_insta_dec26']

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
                ...rootPages.map((name) => ({ source: `/${name}`, destination: `/${name}/index.html` })),
                { source: '/pdf', destination: '/pdf.html' },
            ],
            afterFiles: [],
            fallback: [],
        }
    },
}

export default nextConfig
