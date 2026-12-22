'use client'

/**
 * A small transparent canvas holding only the rooster. The page follower
 * uses it live on desktop; the capture page uses it to draw the sprite
 * sheet that phones get instead.
 */
import { Suspense, useCallback, useLayoutEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { palette } from '@/lib/brand'
import { Rooster, type ClipLayer, type RoosterClip, type RoosterHandle } from './Rooster'

export interface RoosterPose
{
    yaw: number
    pitch: number
    layers: ClipLayer[]
}

export interface RoosterCaptureApi
{
    durations: Record<string, number>
    frame: (clip: string, time: number, yaw: number) => void
}

interface RoosterStageProps
{
    capture?: boolean
    active?: boolean
    /** called every frame; returns what to draw, or null to skip */
    getPose?: (delta: number, durations: Record<RoosterClip, number>) => RoosterPose | null
    onReady?: () => void
    onCaptureReady?: (api: RoosterCaptureApi) => void
}

function Framing()
{
    const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
    useLayoutEffect(() =>
    {
        camera.position.set(0, 0.62, 4)
        camera.fov = 11
        camera.near = 0.5
        camera.far = 10
        camera.lookAt(0, 0.3, 0)
        camera.updateProjectionMatrix()
    }, [camera])
    return null
}

function Actor({ capture, getPose, onReady, onCaptureReady }: RoosterStageProps)
{
    const handleRef = useRef<RoosterHandle | null>(null)
    const pose = useRef<RoosterPose>({ yaw: 0, pitch: 0, layers: [{ clip: 'Idle', time: 0, weight: 1 }] })
    const advance = useThree((state) => state.advance)

    const ready = useCallback((handle: RoosterHandle) =>
    {
        handleRef.current = handle
        onReady?.()
        onCaptureReady?.({
            durations: handle.durations,
            frame: (clip, time, yaw) =>
            {
                pose.current = { yaw, pitch: 0, layers: [{ clip: clip as RoosterClip, time, weight: 1 }] }
                advance(performance.now())
            },
        })
    }, [advance, onReady, onCaptureReady])

    useFrame((_, delta) =>
    {
        const handle = handleRef.current
        if (!handle?.group)
            return
        if (!capture && getPose)
        {
            const next = getPose(Math.min(delta, 0.05), handle.durations)
            if (next)
                pose.current = next
        }
        handle.group.rotation.set(pose.current.pitch, pose.current.yaw, 0, 'YXZ')
        handle.pose(pose.current.layers)
    })

    return <Rooster castShadow={false} onReady={ready} />
}

export default function RoosterStage(props: RoosterStageProps)
{
    const { capture = false, active = true } = props
    return (
        <Canvas
            flat
            dpr={capture ? 1 : [1, 1.75]}
            frameloop={capture ? 'never' : active ? 'always' : 'never'}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
            style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
            aria-hidden="true"
        >
            <Framing />
            <hemisphereLight args={[palette.cream50, palette.cream400, 2.1]} />
            <directionalLight position={[-3, 5, 4]} intensity={2.2} color={palette.cream50} />
            <Suspense fallback={null}>
                <Actor {...props} />
            </Suspense>
        </Canvas>
    )
}
