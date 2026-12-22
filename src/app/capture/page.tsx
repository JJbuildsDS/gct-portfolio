import type { Metadata } from 'next'
import CaptureClient from './CaptureClient'

// A tool page, not part of the site: it draws single frames of the hero and
// of the rooster so the poster, the phone loop and the sprite sheets can be
// saved from the same scene the live site uses.
export const metadata: Metadata = { title: 'Capture', robots: { index: false, follow: false } }

export default function CapturePage()
{
    return <CaptureClient />
}
