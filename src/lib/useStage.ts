'use client'

import { useSyncExternalStore } from 'react'
import { stage, subscribeStage, type HeroMode } from './stage'

const serverMode: HeroMode = 'pending'

export function useHeroMode(): HeroMode {
    return useSyncExternalStore(subscribeStage, () => stage.mode, () => serverMode)
}

export function useReducedMotion(): boolean {
    return useSyncExternalStore(subscribeStage, () => stage.reducedMotion, () => false)
}

export function useCapture(): '' | 'hero' | 'sprite' {
    return useSyncExternalStore(subscribeStage, () => stage.capture, () => '' as const)
}
