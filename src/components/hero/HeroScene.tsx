'use client'

import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { brand } from '@/lib/brand'
import { setStage, stage } from '@/lib/stage'
import { CLIP_SECONDS, KARATE, RoosterModel, type RoosterClip, type RoosterHandle } from '@/components/rooster/RoosterModel'
import { LOOP_SECONDS, StreetSet } from './StreetSet'

export type HeroLayout = 'wide' | 'tall'

const CAMERA: Record<HeroLayout, { fov: number; target: [number, number, number]; azimuth: number; elevation: number; distance: number }> = {
    wide: { fov: 26, target: [0.06, 1.42, 0], azimuth: 0.34, elevation: 0.25, distance: 12.7 },
    tall: { fov: 25, target: [0.02, 1.2, 0], azimuth: 0.36, elevation: 0.27, distance: 13.4 },
}

const ROOSTER_SCALE = 3.35
const HOME: [number, number] = [-0.72, 1.2]
const TAU = Math.PI * 2
/** How far under the pavement the page is, for the jump at the start of the scroll. */
const LANDING = -1

function cameraPosition(layout: HeroLayout, push = 0): [number, number, number] {
    const { target, azimuth, elevation, distance } = CAMERA[layout]
    const d = distance * (1 - push)
    return [
        target[0] + Math.sin(azimuth) * Math.cos(elevation) * d,
        target[1] + Math.sin(elevation) * d,
        target[2] + Math.cos(azimuth) * Math.cos(elevation) * d,
    ]
}

function Rig({ layout, below }: { layout: HeroLayout; below: number }) {
    const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
    const size = useThree((s) => s.size)
    useEffect(() => {
        // The canvas reaches `below` pixels under the hero, so the jump off the kerb is not cut.
        // The view offset keeps the framing of the hero itself the same as the poster.
        const full = Math.max(1, size.height - below)
        camera.aspect = size.width / full
        if (below > 0) camera.setViewOffset(size.width, full, 0, 0, size.width, size.height)
        else camera.clearViewOffset()
        camera.updateProjectionMatrix()
    }, [camera, size.width, size.height, below])
    const pointer = useRef({ x: 0, y: 0, nx: 0, ny: 0 })
    useEffect(() => {
        const move = (event: PointerEvent) => {
            pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
            pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
        }
        window.addEventListener('pointermove', move, { passive: true })
        return () => window.removeEventListener('pointermove', move)
    }, [])
    useFrame((_, delta) => {
        const p = pointer.current
        const ease = 1 - Math.exp(-delta * 3)
        const live = !stage.capture && !stage.reducedMotion
        p.nx += ((live ? p.x : 0) - p.nx) * ease
        p.ny += ((live ? p.y : 0) - p.ny) * ease
        // A small drift with the pointer and a slow push in as the hero scrolls away.
        const scrolled = live ? Math.min(1, window.scrollY / Math.max(1, window.innerHeight)) : 0
        const [x, y, z] = cameraPosition(layout, scrolled * 0.12)
        const { target } = CAMERA[layout]
        camera.position.set(x + p.nx * 0.28, y - p.ny * 0.14, z)
        camera.lookAt(target[0], target[1] - scrolled * 0.25, target[2])
    })
    return null
}

/* ----------------------------------------------------------------- rooster */

type Step =
    | { kind: 'walk'; to: [number, number]; seconds?: number }
    | { kind: 'clip'; clip: RoosterClip | 'karate'; face?: [number, number] | 'camera' }
    | { kind: 'idle'; seconds: number; face?: [number, number] | 'camera' }

/** The live routine: a figure of eight across the front of the stall, with stops. */
const ROUTINE: Step[] = [
    { kind: 'idle', seconds: 1.4, face: 'camera' },
    { kind: 'clip', clip: 'Wave', face: 'camera' },
    { kind: 'idle', seconds: 2.4, face: 'camera' },
    { kind: 'walk', to: [-1.55, 1.05] },
    { kind: 'clip', clip: 'karate', face: [-0.6, 2.4] },
    { kind: 'idle', seconds: 0.9, face: 'camera' },
    { kind: 'walk', to: [-1.1, 1.4] },
    { kind: 'walk', to: HOME },
    { kind: 'idle', seconds: 2.8, face: 'camera' },
    { kind: 'walk', to: [0.2, 1.42] },
    { kind: 'walk', to: [1.15, 1.28] },
    { kind: 'clip', clip: 'Peek', face: 'camera' },
    { kind: 'clip', clip: 'karate', face: 'camera' },
    { kind: 'idle', seconds: 1.2, face: 'camera' },
    { kind: 'walk', to: [0.2, 1.45] },
    { kind: 'walk', to: HOME },
]

/** The pre-rendered loop: a short trip along the kerb and back. At 24 frames a second the cycle is exactly LOOP_SECONDS long. */
const LOOP_SCRIPT: Step[] = [
    { kind: 'idle', seconds: 2, face: 'camera' },
    { kind: 'clip', clip: 'Wave', face: 'camera' },
    { kind: 'idle', seconds: 0.5, face: 'camera' },
    { kind: 'walk', to: [0.55, 1.42], seconds: 1.25 },
    { kind: 'clip', clip: 'Karate_Kick', face: 'camera' },
    { kind: 'idle', seconds: 1, face: 'camera' },
    { kind: 'walk', to: HOME, seconds: 1.25 },
]

function turnToward(current: number, target: number, amount: number) {
    let diff = ((target - current + Math.PI) % TAU + TAU) % TAU - Math.PI
    return current + diff * amount
}

function HeroRooster({ layout, scripted }: { layout: HeroLayout; scripted: boolean }) {
    const body = useRef<THREE.Group>(null)
    const rooster = useRef<RoosterHandle>(null)
    const camera = useThree((s) => s.camera)
    const gl = useThree((s) => s.gl)
    const touchdown = useMemo(() => new THREE.Vector3(), [])
    const steps = scripted ? LOOP_SCRIPT : ROUTINE
    const s = useRef({
        index: 0,
        time: 0,
        duration: 0,
        started: false,
        x: HOME[0],
        z: HOME[1],
        fromX: HOME[0],
        fromZ: HOME[1],
        y: 0,
        vy: 0,
        yaw: CAMERA[layout].azimuth,
        mode: 'routine' as 'routine' | 'leaving' | 'away' | 'returning',
        pointer: { x: 0, y: 0 },
        karate: 0,
        linger: 0,
    })

    useEffect(() => {
        const move = (event: PointerEvent) => {
            s.current.pointer.x = (event.clientX / window.innerWidth) * 2 - 1
            s.current.pointer.y = (event.clientY / window.innerHeight) * 2 - 1
        }
        window.addEventListener('pointermove', move, { passive: true })
        return () => window.removeEventListener('pointermove', move)
    }, [])

    useEffect(() => {
        setStage({ heroRooster: 'home' })
        return () => setStage({ heroRooster: 'away' })
    }, [])

    const cameraYaw = () => Math.atan2(camera.position.x - s.current.x, camera.position.z - s.current.z)

    useFrame((_, rawDelta) => {
        const state = s.current
        const handle = rooster.current
        const group = body.current
        if (!handle || !group) return
        const delta = Math.min(rawDelta, 0.1)
        const turn = 1 - Math.exp(-delta * 9)

        const scrollY = scripted ? 0 : window.scrollY

        // Leave on the first scroll, come back when the page is at the top again.
        if (state.mode === 'routine' && scrollY > 24) {
            state.mode = 'leaving'
            state.vy = 0
            setStage({ heroRooster: 'leaving' })
            handle.play('Run', { timeScale: 1.5, fade: 0.08 })
            handle.look(0, 0)
        }
        else if (state.mode === 'away' && scrollY < 8) {
            state.mode = 'returning'
            state.x = 0.5
            state.z = 2.55
            state.y = -2.4
            state.vy = 9.4
            state.yaw = Math.PI
            setStage({ heroRooster: 'returning' })
            handle.play('Run', { timeScale: 1.3, fade: 0.05 })
        }

        if (state.mode === 'leaving') {
            // Sprint to the front edge of the pavement, jump off it and land on the page.
            // The rooster that follows the reader takes over on that spot.
            const targetX = 0.6
            const heading = Math.atan2(targetX - state.x, 3.4 - state.z)
            if (state.z < 1.95) state.yaw = turnToward(state.yaw, heading, 1 - Math.exp(-delta * 16))
            const speed = 5.6
            state.x += Math.sin(state.yaw) * speed * delta
            state.z += Math.cos(state.yaw) * speed * delta * (state.z > 1.95 ? 0.45 : 1)
            if (state.z > 1.95) {
                if (state.vy === 0 && state.y === 0) state.vy = 2.6
                state.vy -= 15 * delta
                state.y += state.vy * delta
            }
            if (state.y < LANDING) {
                state.mode = 'away'
                state.linger = 2
                const rect = gl.domElement.getBoundingClientRect()
                const page = document.getElementById('page')?.getBoundingClientRect()
                const spot = touchdown.set(state.x, LANDING, state.z).project(camera)
                stage.landing = {
                    x: rect.left + ((spot.x + 1) / 2) * rect.width - (page?.left ?? 0),
                    y: rect.top + ((1 - spot.y) / 2) * rect.height - (page?.top ?? 0),
                }
                setStage({ heroRooster: 'away' })
            }
        }
        else if (state.mode === 'returning') {
            // Hop back up over the kerb and trot home.
            if (state.y < 0 || state.vy > 0) {
                state.vy -= 15 * delta
                state.y += state.vy * delta
                state.z -= 2.3 * delta
                if (state.y <= 0 && state.vy < 0 && state.z < 2.0) {
                    state.y = 0
                    state.vy = 0
                }
            }
            else {
                const dx = HOME[0] - state.x
                const dz = HOME[1] - state.z
                const distance = Math.hypot(dx, dz)
                if (distance < 0.08) {
                    state.mode = 'routine'
                    state.index = 0
                    state.started = false
                    setStage({ heroRooster: 'home' })
                }
                else {
                    state.yaw = turnToward(state.yaw, Math.atan2(dx, dz), turn)
                    const stepLength = Math.min(distance, 2.6 * delta)
                    state.x += (dx / distance) * stepLength
                    state.z += (dz / distance) * stepLength
                }
            }
        }
        else if (state.mode === 'routine') {
            const step = steps[state.index % steps.length]
            if (!state.started) {
                state.started = true
                state.time = 0
                if (step.kind === 'walk') {
                    handle.play('Run', { timeScale: 0.82 })
                    state.duration = step.seconds ?? Infinity
                    state.fromX = state.x
                    state.fromZ = state.z
                }
                else if (step.kind === 'clip') {
                    const clip = step.clip === 'karate' ? KARATE[state.karate++ % KARATE.length] : step.clip
                    handle.play(clip, { loop: false })
                    state.duration = CLIP_SECONDS[clip]
                }
                else {
                    handle.play('Idle')
                    state.duration = step.seconds
                }
            }
            state.time += delta
            if (step.kind === 'walk') {
                const dx = step.to[0] - state.x
                const dz = step.to[1] - state.z
                const distance = Math.hypot(dx, dz)
                if (step.seconds) {
                    const part = Math.min(1, state.time / step.seconds)
                    state.yaw = turnToward(state.yaw, Math.atan2(step.to[0] - state.fromX, step.to[1] - state.fromZ), turn)
                    state.x = state.fromX + (step.to[0] - state.fromX) * part
                    state.z = state.fromZ + (step.to[1] - state.fromZ) * part
                }
                else if (distance < 0.05) state.duration = 0
                else {
                    state.yaw = turnToward(state.yaw, Math.atan2(dx, dz), turn)
                    const stepLength = Math.min(distance, 1.25 * delta)
                    state.x += (dx / distance) * stepLength
                    state.z += (dz / distance) * stepLength
                }
                handle.look(0, 0)
            }
            else {
                const face = step.face ?? 'camera'
                const target = face === 'camera' ? cameraYaw() : Math.atan2(face[0] - state.x, face[1] - state.z)
                state.yaw = turnToward(state.yaw, target, turn)
                // While idling at the front the head follows the pointer a little.
                if (step.kind === 'idle' && face === 'camera' && !scripted) {
                    handle.look(state.pointer.x * 0.55, state.pointer.y * 0.22)
                }
                else handle.look(0, 0)
            }
            if (state.time >= state.duration) {
                state.index = (state.index + 1) % steps.length
                state.started = false
            }
        }

        // He stays for two more frames, so there is no gap before the follower is drawn.
        group.visible = state.mode !== 'away' || state.linger-- > 0
        group.position.set(state.x, state.y, state.z)
        group.rotation.y = state.yaw
    })

    return (
        <group ref={body} position={[HOME[0], 0, HOME[1]]}>
            <RoosterModel ref={rooster} scale={ROOSTER_SCALE} castShadow />
        </group>
    )
}

/* ------------------------------------------------------------------- scene */

function GroundShadow() {
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const g = canvas.getContext('2d')!
        const gradient = g.createRadialGradient(128, 128, 20, 128, 128, 128)
        gradient.addColorStop(0, 'rgba(60, 30, 10, 0.34)')
        gradient.addColorStop(0.55, 'rgba(60, 30, 10, 0.16)')
        gradient.addColorStop(1, 'rgba(60, 30, 10, 0)')
        g.fillStyle = gradient
        g.fillRect(0, 0, 256, 256)
        const made = new THREE.CanvasTexture(canvas)
        made.colorSpace = THREE.SRGBColorSpace
        return made
    }, [])
    useEffect(() => () => texture.dispose(), [texture])
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0.02]} renderOrder={-2}>
            <planeGeometry args={[7.9, 5.3]} />
            <meshBasicMaterial map={texture} transparent depthWrite={false} />
        </mesh>
    )
}

function Ready({ onReady }: { onReady: () => void }) {
    const done = useRef(false)
    useFrame(() => {
        if (done.current) return
        done.current = true
        onReady()
    })
    return null
}

function Lights() {
    return (
        <>
            <hemisphereLight args={[brand.white, brand.cream300, 1.15]} />
            <directionalLight
                position={[-3.6, 7.2, 5.4]}
                intensity={1.7}
                color={brand.cream50}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0004}
                shadow-normalBias={0.03}
                shadow-radius={7}
                shadow-camera-left={-4.4}
                shadow-camera-right={4.4}
                shadow-camera-top={4.6}
                shadow-camera-bottom={-3.4}
                shadow-camera-near={1}
                shadow-camera-far={22}
            />
            <directionalLight position={[6, 3, 2]} intensity={0.18} color={brand.lassi} />
            <Environment resolution={64} frames={1} environmentIntensity={0.32}>
                <color attach="background" args={[brand.cream]} />
                <Lightformer form="rect" intensity={1.6} color={brand.cream50} position={[0, 6, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
                <Lightformer form="rect" intensity={0.9} color={brand.cream} position={[-6, 2, 3]} rotation={[0, Math.PI / 2, 0]} scale={[8, 5, 1]} />
            </Environment>
        </>
    )
}

type Props = {
    layout: HeroLayout
    /** Pixels the canvas reaches below the hero. */
    below: number
    /** 'never' pauses drawing while the hero is off screen. */
    active: boolean
    onReady: () => void
    onWeak: () => void
}

export default function HeroScene({ layout, below, active, onReady, onWeak }: Props) {
    const capture = stage.capture === 'hero'

    useEffect(() => {
        if (!capture) return
        // Pre-rendering: the page steps the clock itself, one frame at a time.
        const w = window as unknown as { __gctStep?: (seconds: number) => void; __gctLoopSeconds?: number }
        w.__gctStep = (seconds: number) => advance(seconds, true)
        w.__gctLoopSeconds = LOOP_SECONDS
        return () => {
            delete w.__gctStep
        }
    }, [capture])

    return (
        <Canvas
            flat
            shadows={{ type: THREE.PCFShadowMap }}
            dpr={capture ? 1 : [1, 1.75]}
            resize={{ scroll: false, offsetSize: true }}
            frameloop={capture ? 'never' : active ? 'always' : 'never'}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture }}
            camera={{ manual: true, fov: CAMERA[layout].fov, near: 0.5, far: 60, position: cameraPosition(layout) }}
            style={{ width: '100%', height: '100%' }}
            aria-hidden="true"
        >
            <Rig layout={layout} below={below} />
            <Lights />
            <Suspense fallback={null}>
                <StreetSet fixedTime={capture} />
                <HeroRooster layout={layout} scripted={capture} />
                <GroundShadow />
                <Ready onReady={onReady} />
            </Suspense>
            {!capture && (
                <PerformanceMonitor
                    ms={300}
                    iterations={6}
                    bounds={() => [28, 200]}
                    flipflops={2}
                    onFallback={onWeak}
                    onDecline={({ fps, averages }) => {
                        // Sustained low frame rate: hand over to the pre-rendered hero.
                        if (averages.length >= 4 && fps < 24) onWeak()
                    }}
                />
            )}
        </Canvas>
    )
}
