'use client'

import dynamic from 'next/dynamic'
import { useCapture } from '@/lib/useStage'

const SpriteCapture = dynamic(() => import('@/components/rooster/FollowerCanvas').then((m) => m.SpriteCapture), { ssr: false })

/** Only mounts at /?capture=sprite, which the pre-render script opens. */
export function SpriteStage() {
    return useCapture() === 'sprite' ? <SpriteCapture /> : null
}
