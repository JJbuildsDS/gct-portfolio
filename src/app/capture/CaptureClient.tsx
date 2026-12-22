'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import type { HeroCaptureApi } from '@/components/hero/HeroScene'
import type { RoosterCaptureApi } from '@/components/rooster/RoosterStage'

const HeroScene = dynamic(() => import('@/components/hero/HeroScene'), { ssr: false })
const RoosterStage = dynamic(() => import('@/components/rooster/RoosterStage'), { ssr: false })

declare global
{
    interface Window
    {
        __hero?: HeroCaptureApi
        __rooster?: RoosterCaptureApi
    }
}

export default function CaptureClient()
{
    const [params, setParams] = useState<URLSearchParams | null>(null)
    useEffect(() => setParams(new URLSearchParams(window.location.search)), [])
    if (!params)
        return null
    const what = params.get('what') ?? 'hero'
    const width = Number(params.get('w') ?? 1600)
    const height = Number(params.get('h') ?? 900)
    return (
        <div id="frame" style={{ width, height, background: what === 'hero' ? 'var(--gct-cream)' : 'transparent' }}>
            {what === 'hero' && (
                <HeroScene capture captureScale={Number(params.get('scale') ?? 1)} tight={params.get('tight') === '1'} onCaptureReady={(api) => { window.__hero = api }} />
            )}
            {what === 'rooster' && (
                <RoosterStage capture onCaptureReady={(api) => { window.__rooster = api }} />
            )}
        </div>
    )
}
