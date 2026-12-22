'use client'

import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { RoosterLights, RoosterRig } from './RoosterRig'
import type { RoosterBrain } from './brain'
import type { Anim, Pose } from './types'

/** Advances the brain before the rig reads its pose, and reports a slow machine. */
function Driver({ brain, onSlow }: { brain: RoosterBrain; onSlow?: () => void })
{
    const watch = useRef({ frames: 0, seconds: 0, done: false })
    useFrame((_, delta) =>
    {
        brain.update(Math.min(delta, 0.05))
        const w = watch.current
        if(w.done || !onSlow || delta > 1)
            return
        w.frames++
        w.seconds += delta
        // Skip the first second, which includes shader compilation, then judge three seconds.
        if(w.seconds > 1 && w.frames > 0 && !('from' in w))
            Object.assign(w, { from: w.frames, at: w.seconds })
        const from = w as typeof w & { from?: number; at?: number }
        if(from.from !== undefined && w.seconds - from.at! > 3)
        {
            w.done = true
            if((w.frames - from.from) / (w.seconds - from.at!) < 28)
                onSlow()
        }
    }, -1)
    return null
}

export default function Live({ brain, onSlow }: { brain: RoosterBrain; onSlow?: () => void })
{
    const pose = useRef<Pose>(brain.pose)
    const ready = useRef((anim: Anim) => brain.setAnim(anim))
    useEffect(() => { pose.current = brain.pose }, [brain])

    return (
        <div className="pointer-events-none fixed inset-0 z-10" aria-hidden="true">
            <Canvas
                orthographic
                flat
                dpr={[1, 1.75]}
                camera={{ position: [0, 0, 2000], near: 1, far: 5000, zoom: 1 }}
                gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
                style={{ pointerEvents: 'none' }}
            >
                <RoosterLights />
                <Driver brain={brain} onSlow={onSlow} />
                <Suspense fallback={null}>
                    <RoosterRig pose={pose} onReady={ready.current} />
                </Suspense>
            </Canvas>
        </div>
    )
}
