'use client'

/**
 * The live hero: the spice set and the rooster, drawn in real time.
 *
 * Normal use: the rooster repeats its routine around the counter. When the
 * visitor scrolls, it leaps off the left side of the set; the small rooster
 * that follows the page takes over from there. Scrolling back to the top
 * brings it home.
 *
 * Capture use (`capture` prop): nothing moves by itself. The capture page
 * sets the time and asks for one frame, which is how the phone loop, the
 * poster and the screenshots are made.
 */
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { palette, spices } from '@/lib/brand'
import { getStage } from '@/lib/stage'
import { Rooster, type RoosterHandle } from '../rooster/Rooster'
import { createDirector, type Director } from './director'
import { CAMERA_DIRECTION, CAMERA_DIRECTION_TIGHT, COUNTER, STILL_TIME, ROOSTER_SCALE } from './layout'
import { FloorShadow, SpiceSet, type SettleClock } from './SpiceSet'

export interface HeroCaptureApi
{
    period: number
    /**
     * Draw the frame for this time in the routine, with the rooster left out
     * if asked. Answers where its feet are in the picture, 0 to 1 both ways.
     */
    frame: (time: number, absent?: boolean) => { x: number, y: number }
}

interface HeroSceneProps
{
    /** portrait framing for phones: closer in, centred on the tin */
    tight?: boolean
    capture?: boolean
    /** pixels per CSS pixel while capturing */
    captureScale?: number
    /** set false to stop drawing while the hero is off screen */
    active?: boolean
    onFirstFrame?: () => void
    /** called when the frame rate stays low, so the page can fall back */
    onSlow?: () => void
    onCaptureReady?: (api: HeroCaptureApi) => void
}

const CAMERA_DISTANCE = 26

function CameraRig({ tight }: { tight: boolean })
{
    const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
    const size = useThree((state) => state.size)
    useLayoutEffect(() =>
    {
        const from = tight ? CAMERA_DIRECTION_TIGHT : CAMERA_DIRECTION
        const direction = new THREE.Vector3(from.x, from.y, from.z).normalize()
        const target = tight ? new THREE.Vector3(0, 0.55, 0) : new THREE.Vector3(0, 0.36, 0)
        camera.position.copy(target).addScaledVector(direction, CAMERA_DISTANCE)
        camera.lookAt(target)
        // Fit the set: whichever of width and height is the tighter limit.
        const halfWidth = tight ? 5.05 : 5.6
        const halfHeight = tight ? 3.9 : 3.5
        const aspect = size.width / size.height
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(halfWidth / aspect, halfHeight) / CAMERA_DISTANCE))
        camera.near = 8
        camera.far = 60
        camera.updateProjectionMatrix()
    }, [camera, size, tight])
    return null
}

function Lights()
{
    return (
        <>
            <hemisphereLight args={[palette.cream50, palette.cream400, 0.95]} />
            <directionalLight
                position={[-6, 12, 9]}
                intensity={1.6}
                color={palette.cream50}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0004}
                shadow-normalBias={0.04}
                shadow-radius={7}
            >
                <orthographicCamera attach="shadow-camera" args={[-8, 8, 7, -7, 1, 40]} />
            </directionalLight>
            <directionalLight position={[8, 5, 6]} intensity={0.3} color={palette.cream} />
            {/* A studio of soft panels for the steel to reflect. Nothing is downloaded. */}
            <Environment resolution={128} frames={1} environmentIntensity={0.3}>
                <color attach="background" args={[palette.cream300]} />
                <Lightformer form="rect" intensity={2.2} color={palette.cream50} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
                <Lightformer form="rect" intensity={1.4} color={palette.cream50} position={[-9, 3, 4]} rotation={[0, Math.PI / 2, 0]} scale={[10, 6, 1]} />
                <Lightformer form="rect" intensity={0.9} color={palette.cream} position={[9, 2, 5]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 5, 1]} />
                <Lightformer form="rect" intensity={0.5} color={palette.red} position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
            </Environment>
        </>
    )
}

/** A burst of spice kicked up when the rooster takes off. */
function SpicePuff({ puff }: { puff: { time: number, x: number, z: number } })
{
    const ref = useRef<THREE.InstancedMesh>(null!)
    const seeds = useMemo(() => Array.from({ length: 16 }, (_, i) =>
    {
        const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.4
        return { x: Math.cos(angle), z: Math.sin(angle), up: 0.6 + ((i * 7) % 5) * 0.22, size: 0.07 + ((i * 3) % 4) * 0.03 }
    }), [])
    const dummy = useMemo(() => new THREE.Object3D(), [])
    useFrame(() =>
    {
        const t = puff.time
        const mesh = ref.current
        mesh.visible = t >= 0 && t < 0.9
        if (!mesh.visible)
            return
        const p = t / 0.9
        seeds.forEach((seed, i) =>
        {
            const spread = 0.25 + p * 1.1
            dummy.position.set(puff.x + seed.x * spread, 0.08 + seed.up * Math.sin(p * Math.PI) * 0.7, puff.z + seed.z * spread)
            dummy.scale.setScalar(seed.size * (1 - p) * Math.min(p * 8, 1) * 2.4)
            dummy.updateMatrix()
            mesh.setMatrixAt(i, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
    })
    return (
        <instancedMesh ref={ref} args={[undefined, undefined, 16]} visible={false} frustumCulled={false}>
            <sphereGeometry args={[0.5, 10, 8]} />
            <meshStandardMaterial color={spices.ghee.hex} roughness={1} />
        </instancedMesh>
    )
}

const LEAP_TIME = 0.85
const OFFSTAGE = { x: -(COUNTER.halfWidth + 4.6), y: -1.6 }

type RoosterMode = 'loop' | 'exit' | 'away' | 'enter'

function HeroRooster({ capture, captureTime, onDirector }: { capture: boolean, captureTime: { value: number, absent: boolean }, onDirector: (director: Director) => void })
{
    const handleRef = useRef<RoosterHandle | null>(null)
    const directorRef = useRef<Director | null>(null)
    const state = useRef({ mode: 'loop' as RoosterMode, time: STILL_TIME, phase: 0, from: { x: 0, z: 0, yaw: 0 }, run: 0 })
    const puff = useRef({ time: -1, x: 0, z: 0 })

    const onReady = useCallback((handle: RoosterHandle) =>
    {
        handleRef.current = handle
        directorRef.current = createDirector(handle.durations)
        onDirector(directorRef.current)
    }, [onDirector])

    useFrame((_, rawDelta) =>
    {
        const handle = handleRef.current
        const director = directorRef.current
        if (!handle || !director || !handle.group)
            return
        const group = handle.group
        const delta = Math.min(rawDelta, 0.05)
        const s = state.current
        if (puff.current.time >= 0)
            puff.current.time += delta

        if (capture)
        {
            const frame = director.sample(captureTime.value)
            group.visible = !captureTime.absent
            group.position.set(frame.x, 0, frame.z)
            group.rotation.set(0, frame.yaw, 0)
            handle.pose(frame.layers)
            return
        }

        const exited = getStage().exited

        if (s.mode === 'loop')
        {
            s.time += delta
            const frame = director.sample(s.time)
            group.visible = true
            group.position.set(frame.x, 0, frame.z)
            group.rotation.set(0, frame.yaw, 0)
            handle.pose(frame.layers)
            if (exited)
            {
                s.mode = 'exit'
                s.phase = 0
                s.from = { x: frame.x, z: frame.z, yaw: frame.yaw }
                puff.current = { time: 0, x: frame.x, z: frame.z }
            }
            return
        }

        if (s.mode === 'exit' || s.mode === 'enter')
        {
            s.phase += delta
            s.run += delta
            const leaving = s.mode === 'exit'
            const p = Math.min(s.phase / LEAP_TIME, 1)
            // Leaving goes from the counter to offstage; coming home runs the same arc backwards.
            const k = leaving ? p : 1 - p
            const on = leaving ? s.from : director.home
            const endZ = on.z * 0.4 + 1.6
            const x = THREE.MathUtils.lerp(on.x, OFFSTAGE.x, k * k * 0.35 + k * 0.65)
            const z = THREE.MathUtils.lerp(on.z, endZ, k)
            const y = THREE.MathUtils.lerp(0, OFFSTAGE.y, k * k) + Math.sin(k * Math.PI) * 2.3
            const heading = leaving ? Math.atan2(OFFSTAGE.x - on.x, endZ - on.z) : Math.atan2(on.x - OFFSTAGE.x, on.z - endZ)
            const turn = Math.min(s.phase / 0.16, 1)
            const startYaw = leaving ? s.from.yaw : heading
            let d = (heading - startYaw) % (Math.PI * 2)
            if (d > Math.PI)
                d -= Math.PI * 2
            if (d < -Math.PI)
                d += Math.PI * 2
            group.visible = true
            group.position.set(x, y, z)
            group.rotation.set(-Math.sin(k * Math.PI) * 0.35 * (leaving ? 1 : -1), startYaw + d * turn, 0)
            handle.pose([{ clip: 'Run', time: s.run * 1.8, weight: 1 }])
            if (p >= 1)
            {
                if (leaving)
                {
                    s.mode = 'away'
                    group.visible = false
                }
                else
                {
                    s.mode = 'loop'
                    s.time = 0
                }
            }
            return
        }

        // away: wait offstage until the visitor is back at the top
        group.visible = false
        if (!exited)
        {
            s.mode = 'enter'
            s.phase = 0
        }
    })

    return (
        <>
            <Rooster scale={ROOSTER_SCALE} onReady={onReady} />
            <SpicePuff puff={puff.current} />
        </>
    )
}

/** The whole set leans a few degrees toward the pointer. */
function PointerLean({ enabled, children }: { enabled: boolean, children: React.ReactNode })
{
    const ref = useRef<THREE.Group>(null!)
    const target = useRef({ x: 0, y: 0 })
    useEffect(() =>
    {
        if (!enabled)
            return
        const onMove = (event: PointerEvent) =>
        {
            target.current.x = (event.clientX / window.innerWidth) * 2 - 1
            target.current.y = (event.clientY / window.innerHeight) * 2 - 1
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => window.removeEventListener('pointermove', onMove)
    }, [enabled])
    useFrame((_, delta) =>
    {
        if (!enabled)
            return
        const ease = 1 - Math.exp(-delta * 3)
        ref.current.rotation.y += (target.current.x * 0.045 - ref.current.rotation.y) * ease
        ref.current.rotation.x += (target.current.y * 0.02 - ref.current.rotation.x) * ease
    })
    return <group ref={ref}>{children}</group>
}

function Stage({ tight, capture, onFirstFrame, onCaptureReady }: Required<Pick<HeroSceneProps, 'tight' | 'capture'>> & Pick<HeroSceneProps, 'onFirstFrame' | 'onCaptureReady'>)
{
    const clock = useRef<SettleClock>({ time: capture ? Infinity : 0 }).current
    const captureTime = useRef({ value: 0, absent: false }).current
    const advance = useThree((state) => state.advance)
    const camera = useThree((state) => state.camera)
    const reported = useRef(false)

    useFrame((_, delta) =>
    {
        if (!capture)
            clock.time += Math.min(delta, 0.05)
        if (!reported.current)
        {
            reported.current = true
            onFirstFrame?.()
        }
    })

    const onDirector = useCallback((director: Director) =>
    {
        if (!capture)
            return
        onCaptureReady?.({
            period: director.period,
            frame: (time, absent = false) =>
            {
                captureTime.value = time
                captureTime.absent = absent
                advance(performance.now())
                const { x, z } = director.sample(time)
                const feet = new THREE.Vector3(x, 0, z).project(camera)
                return { x: feet.x / 2 + 0.5, y: 0.5 - feet.y / 2 }
            },
        })
    }, [advance, camera, capture, captureTime, onCaptureReady])

    return (
        <>
            <CameraRig tight={tight} />
            <Lights />
            <PointerLean enabled={!capture}>
                <SpiceSet clock={clock} fixedTime={capture} />
                <HeroRooster capture={capture} captureTime={captureTime} onDirector={onDirector} />
                <FloorShadow />
            </PointerLean>
        </>
    )
}

export default function HeroScene({ tight = false, capture = false, captureScale = 1, active = true, onFirstFrame, onSlow, onCaptureReady }: HeroSceneProps)
{
    return (
        <Canvas
            flat
            shadows="percentage"
            dpr={capture ? captureScale : [1, 1.75]}
            frameloop={capture ? 'never' : active ? 'always' : 'never'}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture }}
            camera={{ fov: 16, position: [10, 11, 21] }}
            style={{ width: '100%', height: '100%' }}
            aria-hidden="true"
        >
            <Suspense fallback={null}>
                <Stage tight={tight} capture={capture} onFirstFrame={onFirstFrame} onCaptureReady={onCaptureReady} />
            </Suspense>
            {!capture && onSlow && (
                <PerformanceMonitor ms={300} iterations={8} bounds={() => [28, 200]} flipflops={1} onDecline={onSlow} />
            )}
        </Canvas>
    )
}
