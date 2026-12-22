import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Space_Grotesk, Unbounded } from 'next/font/google'
import { cssVariables, palette, site } from '@/lib/brand'
import './globals.css'

// Brand book typefaces: Unbounded for headlines, Instrument Sans for reading,
// Space Grotesk for tags, dates and units only.
const unbounded = Unbounded({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-unbounded', display: 'swap' })
const instrument = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-instrument', display: 'swap' })
const grotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500'], variable: '--font-grotesk', display: 'swap' })

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: `${site.name}. ${site.heroLine}`,
    description: 'Studio GCT, Delhi. Branding, social media, film, live and campaigns.',
    icons: { icon: '/site/brand/roundel.svg' },
    openGraph: {
        title: `${site.name}. ${site.heroLine}`,
        description: 'Studio GCT, Delhi. Branding, social media, film, live and campaigns.',
        url: site.url,
        siteName: site.name,
        type: 'website',
    },
}

export const viewport: Viewport = {
    themeColor: palette.cream,
    width: 'device-width',
    initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode })
{
    return (
        <html lang="en" className={`${unbounded.variable} ${instrument.variable} ${grotesk.variable}`}>
            <head>
                <style dangerouslySetInnerHTML={{ __html: cssVariables() }} />
            </head>
            <body>{children}</body>
        </html>
    )
}
