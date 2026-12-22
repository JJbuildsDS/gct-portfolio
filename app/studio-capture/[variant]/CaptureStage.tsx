'use client'

import dynamic from 'next/dynamic'

const Stage = dynamic(() => import('@/components/stage/Stage'), { ssr: false })

export function CaptureStage({ variant }: { variant: 'poster' | 'sprite' }) {
    return <div style={{ position: 'fixed', inset: 0 }}><Stage variant={variant} capture /></div>
}
