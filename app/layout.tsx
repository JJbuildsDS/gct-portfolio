import type { Metadata, Viewport } from 'next'
import { Instrument_Sans, Space_Grotesk, Unbounded } from 'next/font/google'
import { asset, base } from '@/lib/asset'
import { brand, cssVariables } from '@/lib/brandbook'
import { site } from '@/content/site'
import './globals.css'

const unbounded = Unbounded({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-unbounded', display: 'swap' })
const instrument = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-instrument', display: 'swap' })
const grotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500'], variable: '--font-grotesk', display: 'swap' })

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: `${site.name}: ${site.heroLine}`,
    description: site.description,
    openGraph: { title: site.name, description: site.description, url: site.url, siteName: site.name, type: 'website', images: [{ url: asset('/brand/share.jpg'), width: 1200, height: 630, alt: 'The Studio GCT rooster in sunglasses on a cluttered studio table' }] },
    twitter: { card: 'summary_large_image' },
    icons: { icon: asset('/brand/roundel.svg') },
    // The test address is not for search engines.
    ...(base ? { robots: { index: false, follow: false } } : {}),
}

export const viewport: Viewport = { themeColor: brand.cream, width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${unbounded.variable} ${instrument.variable} ${grotesk.variable}`}>
            <head>
                <style dangerouslySetInnerHTML={{ __html: cssVariables }} />
            </head>
            <body>{children}</body>
        </html>
    )
}
