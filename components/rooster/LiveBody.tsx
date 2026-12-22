'use client'

// The travelling rooster as a small live scene in a box of its own.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { brand } from '@/lib/brandbook'
import { BOX_H, FOOT, follower } from '@/lib/follower'
import { stage } from '@/lib/stage'
import { damp, useRoosterRig } from './rig'

const HEIGHT = 0.5 // the model, in scene units
const SPAN = HEIGHT * BOX_H
const FOV = 18
const CENTER = SPAN / 2 - HEIGHT * FOOT

function Body({ capture }: { capture?: boolean }) {
    const rig = useRoosterRig()
    const root = useRef<THREE.Group>(null)
    const look = useRef({ x: 0, y: 0 })
    useFrame((_, raw) => {
        const dt = Math.min(raw, 0.1)
        if (!root.current) return
        root.current.rotation.y = follower.yaw
        rig.update(dt, follower.clip, follower.clipTime, follower.runRate, { snap: capture })
        if (rig.head && !capture) {
            const free = follower.clip === 'Idle' || follower.clip === 'Wave' ? 1 : 0
            look.current.x = damp(look.current.x, stage.pointerX * 0.6 * free, 6, dt)
            look.current.y = damp(look.current.y, stage.pointerY * 0.22 * free, 6, dt)
            rig.head.rotation.y += look.current.x
            rig.head.rotation.x += look.current.y
        }
    })
    return (
        <group ref={root}>
            <primitive object={rig.scene} />
        </group>
    )
}

function Aim() {
    const camera = useThree((s) => s.camera)
    useEffect(() => {
        camera.lookAt(0, CENTER, 0)
    }, [camera])
    return null
}

function Bridge() {
    const advance = useThree((s) => s.advance)
    useEffect(() => {
        let now = 0
        ;(window as unknown as { __gctSprite: unknown }).__gctSprite = {
            follower,
            step(dt: number) {
                now += dt
                advance(now, true)
            },
        }
    }, [advance])
    return null
}

export default function LiveBody({ running, capture }: { running: boolean; capture?: boolean }) {
    const d = SPAN / 2 / Math.tan((FOV * Math.PI) / 360)
    return (
        <Canvas
            flat
            dpr={capture ? 1 : [1.9, 3]}
            frameloop={capture || !running ? 'never' : 'always'}
            camera={{ fov: FOV, near: 0.1, far: 20, position: [0, CENTER + 0.3, d] }}
            // The box is scaled and tilted by its parent, so measure it before transforms.
            resize={{ offsetSize: true, scroll: false }}
            gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
            aria-hidden
        >
            <Aim />
            <hemisphereLight args={[brand.white, brand.cream400, 1.55]} />
            <directionalLight position={[-2, 3.4, 3.2]} intensity={1.75} />
            <Suspense fallback={null}>
                <Body capture={capture} />
                {capture && <Bridge />}
            </Suspense>
        </Canvas>
    )
}
