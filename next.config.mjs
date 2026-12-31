// Next.js serves the new Studio GCT site. The earlier Vite site is built into
// public/legacy by scripts/build-legacy.mjs, and the addresses that existed
// before the move keep working through the rewrites below.
const staticRoutes = ['avantus', 'avantus_v2', 'avantus_v3', 'peppermint_insta_dec26', 'pepperpods_insta_dec26']

// tools/site/export-testweb.mjs sets this to build static files that live under
// a path of the current studiogct.com. Everything else builds as usual.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

async function rewrites() {
    return [
        { source: '/legacy', destination: '/legacy/index.html' },
        { source: '/pdf', destination: '/legacy/pdf.html' },
        { source: '/pdf.html', destination: '/legacy/pdf.html' },
        ...staticRoutes.flatMap((name) => [
            { source: `/${name}`, destination: `/legacy/${name}/index.html` },
            { source: `/${name}/:path*`, destination: `/legacy/${name}/:path*` },
        ]),
    ]
}

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    devIndicators: false,
    poweredByHeader: false,
    agentRules: false,
    ...(base ? { basePath: base, output: 'export', images: { unoptimized: true } } : { rewrites }),
}

export default nextConfig
