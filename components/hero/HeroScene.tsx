'use client'

// The live hero: one long studio table full of clutter on a round Tikka Red
// rug, with the rooster on the loose. Soft studio light, matte surfaces, flat
// backdrop. Loaded only on desktops with capable graphics (see Hero.tsx).
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { brand } from '@/lib/brandbook'
import { lapFor } from '@/lib/roam'
import { stage } from '@/lib/stage'
import RoosterActor from './RoosterActor'
import Set from './Set'

export type HeroSceneProps = {
    /** Draw frames only while the hero is on screen. */
    active: boolean
    /** Capture mode: no settle, no pointer, frames stepped by hand. */
    capture?: boolean
    onReady?: () => void
    /** Called once if the scene cannot hold a usable frame rate. */
    onSlow?: () => void
}

const TARGET = new THREE.Vector3(0.1, 0.5, 0.1)
const EYE = new THREE.Vector3(2.75, 2.7, 6.1)

/** Keeps the whole set in frame at any window shape. */
function Rig({ capture }: { capture: boolean }) {
    const { camera, size } = useThree()
    const offset = useRef(new THREE.Vector2())
    useFrame((_, dt) => {
        const aspect = size.width / size.height
        const cam = camera as THREE.PerspectiveCamera
        // Wide screens: the set sits low and right, leaving the top left for
        // the headline. Tall screens: pull back so the table still fits.
        const pull = aspect > 1.2 ? Math.max(1, 1.5 / aspect) : 1.6
        const k = capture ? 1 : 1 - Math.exp(-4 * Math.min(dt, 0.1))
        offset.current.x += ((capture ? 0 : stage.pointerX * 0.18) - offset.current.x) * k
        offset.current.y += ((capture ? 0 : -stage.pointerY * 0.1) - offset.current.y) * k
        cam.position.set(EYE.x * pull + offset.current.x, EYE.y * pull + offset.current.y, EYE.z * pull)
        cam.lookAt(TARGET)
        const shiftX = aspect > 1.2 ? -0.025 : 0
        const shiftY = aspect > 1.2 ? 0.225 : 0.04
        cam.setViewOffset(size.width, size.height, size.width * shiftX, -size.height * shiftY, size.width, size.height)
    })
    return null
}

function Rug() {
    return (
        <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
                <circleGeometry args={[3.75, 96]} />
                <meshBasicMaterial color={brand.red} toneMapped={false} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
                <circleGeometry args={[3.75, 64]} />
                <shadowMaterial color={brand.black} opacity={0.34} />
            </mesh>
        </group>
    )
}

function Lights() {
    return (
        <>
            <hemisphereLight args={[brand.white, brand.cream300, 0.62]} />
            <directionalLight
                position={[-3.5, 7, 5.5]}
                intensity={1.35}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-5}
                shadow-camera-right={5}
                shadow-camera-top={5}
                shadow-camera-bottom={-5}
                shadow-camera-near={1}
                shadow-camera-far={20}
                shadow-bias={-0.0004}
                shadow-normalBias={0.03}
                shadow-radius={7}
                shadow-blurSamples={16}
            />
            <directionalLight position={[5, 3, 2]} intensity={0.22} />
            <Environment resolution={64} frames={1} environmentIntensity={0.45}>
                <color attach="background" args={[brand.cream]} />
                <Lightformer form="rect" intensity={2.2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} color={brand.white} />
                <Lightformer form="rect" intensity={1.2} position={[-6, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} color={brand.cream50} />
                <Lightformer form="rect" intensity={0.8} position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} color={brand.cream200} />
            </Environment>
        </>
    )
}

/** Watches the first seconds after load and gives up on machines that struggle. */
function Watchdog({ onSlow }: { onSlow?: () => void }) {
    const s = useRef({ t: 0, n: 0, done: false })
    useFrame((_, dt) => {
        const w = s.current
        if (w.done || !onSlow || dt > 1) return
        w.t += dt
        if (w.t < 2) return // loading and the settle
        w.n++
        if (w.t > 5) {
            w.done = true
            const forced = new URLSearchParams(window.location.search).get('hero') === 'live'
            if (w.n / 3 < 24 && !forced) onSlow()
        }
    })
    return null
}

function Ready({ onReady }: { onReady?: () => void }) {
    const fired = useRef(false)
    const frames = useRef(0)
    useFrame(() => {
        if (fired.current) return
        if (++frames.current > 2) {
            fired.current = true
            onReady?.()
        }
    })
    return null
}

/** Lets the capture script step the scene frame by frame. */
function CaptureBridge() {
    const advance = useThree((s) => s.advance)
    const length = useThree((s) => lapFor(s.size.width / s.size.height).length)
    useEffect(() => {
        let now = 0
        ;(window as unknown as { __gctHero: unknown }).__gctHero = {
            length,
            step(dt: number) {
                now += dt
                advance(now, true)
            },
        }
    }, [advance, length])
    return null
}

export default function HeroScene({ active, capture = false, onReady, onSlow }: HeroSceneProps) {
    return (
        <Canvas
            shadows="variance"
            flat
            dpr={capture ? 1 : [1, 1.75]}
            frameloop={capture ? 'never' : active ? 'always' : 'never'}
            camera={{ fov: 30, near: 0.5, far: 60, position: [EYE.x, EYE.y, EYE.z] }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture }}
            style={{ position: 'absolute', inset: 0 }}
            aria-hidden
        >
            <Rig capture={capture} />
            <Lights />
            <Suspense fallback={null}>
                <Rug />
                <Set settle={!capture} />
                <RoosterActor still={capture} />
                <Ready onReady={onReady} />
                {!capture && <Watchdog onSlow={onSlow} />}
            </Suspense>
            {capture && <CaptureBridge />}
        </Canvas>
    )
}
