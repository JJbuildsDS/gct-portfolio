import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Space_Grotesk, Unbounded } from 'next/font/google'
import { brand } from '@/lib/brand'
import { studio } from '@/content/studio'
import './globals.css'

// Typefaces from the Studio GCT brand book, slide 27.
const unbounded = Unbounded({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-unbounded', display: 'swap' })
const instrument = Instrument_Sans({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-instrument', display: 'swap' })
const space = Space_Grotesk({ subsets: ['latin'], weight: ['500'], variable: '--font-space', display: 'swap' })

export const metadata: Metadata = {
    metadataBase: new URL('https://studiogct.com'),
    title: `${studio.name}. ${studio.tagline}`,
    description: `${studio.tagline} ${studio.heroLine}`,
    icons: { icon: '/gct/brand/roundel.svg' },
    openGraph: {
        title: studio.name,
        description: `${studio.tagline} ${studio.heroLine}`,
        type: 'website',
    },
}

export const viewport: Viewport = {
    themeColor: brand.cream,
    width: 'device-width',
    initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${unbounded.variable} ${instrument.variable} ${space.variable}`}>
            <body>{children}</body>
        </html>
    )
}
