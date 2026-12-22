import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Space_Grotesk, Unbounded } from 'next/font/google'
import { palette } from '@/lib/brand-book'
import { site } from '@/content/site'
import './globals.css'

const unbounded = Unbounded({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-unbounded', display: 'swap' })
const instrument = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument', display: 'swap' })
const grotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500'], variable: '--font-grotesk', display: 'swap' })

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: `${site.name}. ${site.heroLine}`,
    description: site.heroSupport,
    icons: { icon: '/site/brand/gct-roundel.svg' },
    openGraph: { title: site.name, description: site.heroLine, images: ['/site/hero/poster.webp'], type: 'website' },
}
export const viewport: Viewport = { themeColor: palette.malaiCream, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${unbounded.variable} ${instrument.variable} ${grotesk.variable}`} suppressHydrationWarning>
            <body>{children}</body>
        </html>
    )
}
