import type { Metadata, Viewport } from 'next'
import { Unbounded, Instrument_Sans, Space_Grotesk } from 'next/font/google'
import { brand, site } from '@/lib/brand'
import './globals.css'

// Typefaces from the Studio GCT brand book: Unbounded for headlines,
// Instrument Sans for reading, Space Grotesk for tags, dates and units only.
const unbounded = Unbounded({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-unbounded', display: 'swap' })
const instrument = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-instrument', display: 'swap' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500'], variable: '--font-space-grotesk', display: 'swap' })

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: `${site.name} | ${site.line}`,
    description: site.description,
    openGraph: {
        title: `${site.name} | ${site.line}`,
        description: site.description,
        url: site.url,
        siteName: site.name,
        type: 'website',
    },
}

export const viewport: Viewport = {
    themeColor: brand.cream,
    width: 'device-width',
    initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode })
{
    return (
        <html lang="en" className={`${unbounded.variable} ${instrument.variable} ${spaceGrotesk.variable}`}>
            <body>{children}</body>
        </html>
    )
}
