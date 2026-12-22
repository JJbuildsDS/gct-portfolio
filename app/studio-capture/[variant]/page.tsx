import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CaptureStage } from './CaptureStage'

export const metadata: Metadata = { robots: { index: false, follow: false } }
export const dynamicParams = false
export function generateStaticParams() {
    // Only built when GCT_CAPTURE=1, for scripts/capture-hero.mjs. Never part of the public site.
    return process.env.GCT_CAPTURE === '1' ? [{ variant: 'poster' }, { variant: 'sprite' }] : []
}
export default async function Page({ params }: { params: Promise<{ variant: string }> }) {
    const { variant } = await params
    if (process.env.GCT_CAPTURE !== '1') notFound()
    return <CaptureStage variant={variant as 'poster' | 'sprite'} />
}
