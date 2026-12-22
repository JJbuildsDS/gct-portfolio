'use client'

import { Suspense, useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { brand } from '@/lib/brand'
import { stage } from '@/lib/stage'
import { SPRITE } from './sprite'
import { RoosterModel, type RoosterClip, type RoosterHandle } from './RoosterModel'

/** What the page loop writes and the 3D loop reads, once a frame. */
export type Puppet = {
    clip: RoosterClip
    /** Goes up by one each time a one-shot clip should start again. */
    turn: number
    speed: number
    yaw: number
    lookX: number
    lookY: number
    scale: number
    visible: boolean
}

const BODY = 0.56 // rooster height in metres, comb included
const FOV = 16

function Framing() {
    const { camera, size } = useThree()
    useEffect(() => {
        // The rooster is always SPRITE.bodyH of the canvas height, feet at SPRITE.feetY.
        const view = BODY / SPRITE.bodyH
        const distance = view / 2 / Math.tan(((FOV / 2) * Math.PI) / 180)
        const middle = (SPRITE.feetY - 0.5) * view
        const lift = 0.16
        camera.position.set(0, middle + Math.sin(lift) * distance, Math.cos(lift) * distance)
        camera.lookAt(0, middle, 0)
        camera.updateProjectionMatrix()
    }, [camera, size])
    return null
}

function Body({ puppet }: { puppet: RefObject<Puppet> }) {
    const handle = useRef<RoosterHandle>(null)
    const group = useRef<THREE.Group>(null)
    const seen = useRef({ clip: '' as string, turn: -1, yaw: 0 })
    useFrame((_, delta) => {
        const p = puppet.current
        const rooster = handle.current
        if (!p || !rooster || !group.current) return
        const s = seen.current
        if (s.clip !== p.clip || s.turn !== p.turn) {
            s.clip = p.clip
            s.turn = p.turn
            rooster.play(p.clip, { timeScale: p.clip === 'Run' ? p.speed : 1, fade: 0.14 })
        }
        else if (p.clip === 'Run') rooster.setTimeScale(p.speed)
        const tau = Math.PI * 2
        const diff = ((p.yaw - s.yaw + Math.PI) % tau + tau) % tau - Math.PI
        s.yaw += diff * (1 - Math.exp(-Math.min(delta, 0.1) * 11))
        group.current.rotation.y = s.yaw
        group.current.scale.setScalar(p.scale)
        rooster.look(p.lookX, p.lookY)
    })
    return (
        <group ref={group}>
            <RoosterModel ref={handle} outline={0.0085} />
        </group>
    )
}

export function FollowerLights() {
    return (
        <>
            <hemisphereLight args={[brand.white, brand.cream300, 1.9]} />
            <directionalLight position={[-2.4, 4, 3.4]} intensity={1.5} color={brand.cream50} />
        </>
    )
}

export default function FollowerCanvas({ puppet, running }: { puppet: RefObject<Puppet>; running: boolean }) {
    // offsetSize: the box moves by parts of a pixel, and a size read from the screen would flip between
    // 256 and 257 px and blank the canvas for a frame each time.
    return (
        <Canvas flat dpr={[1, 2]} resize={{ scroll: false, offsetSize: true }} frameloop={running ? 'always' : 'never'} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} camera={{ fov: FOV, near: 0.1, far: 20 }} style={{ width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
            <Framing />
            <FollowerLights />
            <Suspense fallback={null}>
                <Body puppet={puppet} />
            </Suspense>
        </Canvas>
    )
}

/** Used only by tools/site/render_hero.mjs to pre-render the sprite sheet. */
export function SpriteCapture() {
    const handle = useRef<RoosterHandle>(null)
    const group = useRef<THREE.Group>(null)
    useEffect(() => {
        const w = window as unknown as { __gctPose?: (clip: RoosterClip, seconds: number, yaw: number) => boolean }
        let clock = 0
        w.__gctPose = (clip, seconds, yaw) => {
            if (!handle.current || !group.current) return false
            handle.current.poseAt(clip, seconds)
            group.current.rotation.y = yaw
            clock += 0.02
            advance(clock, true)
            return true
        }
        return () => { delete w.__gctPose }
    }, [])
    if (stage.capture !== 'sprite') return null
    return (
        <div style={{ position: 'fixed', inset: '0 auto auto 0', width: SPRITE.cellW, height: SPRITE.cellH, zIndex: 200 }} id="sprite-stage">
            <Canvas flat dpr={1} frameloop="never" gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} camera={{ fov: FOV, near: 0.1, far: 20 }}>
                <Framing />
                <FollowerLights />
                <Suspense fallback={null}>
                    <group ref={group}><RoosterModel ref={handle} outline={0.0085} /></group>
                </Suspense>
            </Canvas>
        </div>
    )
}
