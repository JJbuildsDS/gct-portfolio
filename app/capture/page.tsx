import type { Metadata } from 'next'
import CaptureStage from '@/components/hero/CaptureStage'

// Not part of the site. tools/site/capture.mjs opens this page to render the
// poster, the mobile loop and the rooster sprites from the live scene.
export const metadata: Metadata = { title: 'Capture', robots: { index: false, follow: false } }

export default function CapturePage() {
    return <CaptureStage />
}
