import 'dotenv/config'
import restart from 'vite-plugin-restart'
import wasm from 'vite-plugin-wasm'
import topLevelAwait from 'vite-plugin-top-level-await'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// The older 3D site now lives at /legacy inside the Next.js site.
// A production build writes the page and its bundle to public/legacy.
// The static/ folder is copied to public/ by scripts/sync-static.mjs, so it
// is not copied again here. In dev (npm run legacy:dev) it is served as before.
const isBuild = process.argv.includes('build')

export default {
    root: 'sources/', // Sources files (typically where index.html is)
    envDir: '../',  // Directory where the env file is located
    publicDir: isBuild ? false : '../static/', // Path from "root" to static assets (files that are served as they are)
    base: isBuild ? '/legacy/' : './', // Public path (what's after the domain)
    server:
    {
        // https: true,
        host: true, // Open to local network and display URL
        open: true // Open in browser
    },
    build:
    {
        outDir: '../public/legacy', // Output in public/legacy, served at /legacy
        emptyOutDir: true, // Empty the folder first
        sourcemap: false // Add sourcemap
    },
    plugins:
    [
        wasm(),
        topLevelAwait(),
        restart({ restart: [ '../static/**', ] }), // Restart server on static file change
        nodePolyfills(),
        // basicSsl()
    ]
}