'use client'

import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { Kitchen } from './Kitchen'
import { RoosterBrain, type Clip } from './brain'
import { setColours } from '@/lib/brand-book'
import { forcedMode, setMode } from '@/lib/mode'
import { camPitchDeg, camYawDeg, roosterSize, stage, stallFrame } from '@/lib/stage'

export type StageVariant = 'site' | 'poster' | 'sprite'

const FOV = 26
const DIST = 10.5
const LOOK = new THREE.Vector3(0.02, 0.62, 0.2)
const STALL_SPAN = 4.75 // how many metres of stall the frame width has to hold
const MODEL = '/site/models/rooster.glb'
/** The rooster model is 0.5 m tall. In the stall it is the star, so it is drawn larger. */
const BIG = 2.2
const LOOPING: Clip[] = ['Idle', 'Run']

/**
 * Watches the real frame rate. Under about 42 fps it draws fewer pixels, in two
 * steps. If that is still under about 26 fps the page moves to the pre-rendered
 * hero, so a slow machine is never left with a slow page.
 */
function useSpeedGuard(on: boolean) {
    const setDpr = useThree((s) => s.setDpr)
    const g = useRef({ warm: 0, time: 0, frames: 0, step: 0, long: 0 })
    useFrame((_, delta) => {
        const w = g.current
        if (!on || forcedMode) return
        // One long frame is a tab coming back. Several in a row is a slow machine.
        w.long = delta > 0.4 ? w.long + 1 : 0
        if (w.long === 1) return
        if (w.warm < 1.5) {
            w.warm += delta
            return
        }
        w.time += delta
        w.frames++
        if (w.time < 2) return
        const fps = w.frames / w.time
        w.time = w.frames = 0
        if (fps > 42) return
        if (fps < 12) setMode('lite')
        else if (w.step < 2) {
            w.step++
            w.warm = 1
            setDpr(Math.min(devicePixelRatio, w.step === 1 ? 1.25 : 1))
        } else if (fps < 26) setMode('lite')
    })
}

function cameraPosition() {
    const yaw = (camYawDeg * Math.PI) / 180
    const pitch = (camPitchDeg * Math.PI) / 180
    return new THREE.Vector3(
        LOOK.x + Math.sin(yaw) * Math.cos(pitch) * DIST,
        LOOK.y + Math.sin(pitch) * DIST,
        LOOK.z + Math.cos(yaw) * Math.cos(pitch) * DIST,
    )
}

function useBlobTexture() {
    return useMemo(() => {
        const c = document.createElement('canvas')
        c.width = c.height = 128
        const ctx = c.getContext('2d')!
        const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
        g.addColorStop(0, 'rgba(0,0,0,0.85)')
        g.addColorStop(0.55, 'rgba(0,0,0,0.35)')
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 128, 128)
        return new THREE.CanvasTexture(c)
    }, [])
}

function Scene({ variant, frozen }: { variant: StageVariant; frozen: boolean }) {
    const gltf = useGLTF(MODEL, false, true)
    const { gl, scene, camera, size } = useThree()
    const cam = camera as THREE.PerspectiveCamera
    const kitchen = useRef<THREE.Group>(null)
    const holder = useRef<THREE.Group>(null)
    const blob = useRef<THREE.Mesh>(null)
    const blobTex = useBlobTexture()

    const brain = useMemo(
        () => new RoosterBrain(variant === 'poster' ? 'stall' : variant === 'sprite' ? 'follow' : null, variant === 'site'),
        [variant],
    )

    const rig = useMemo(() => {
        const root = gltf.scene
        root.traverse((o) => {
            const mesh = o as THREE.Mesh
            if (mesh.isMesh) {
                mesh.castShadow = true
                mesh.receiveShadow = false
                mesh.frustumCulled = false
            }
        })
        const box = new THREE.Box3().setFromObject(root)
        const mixer = new THREE.AnimationMixer(root)
        const actions = {} as Record<Clip, THREE.AnimationAction>
        for (const clip of gltf.animations) {
            const action = mixer.clipAction(clip)
            if (!LOOPING.includes(clip.name as Clip)) {
                action.setLoop(THREE.LoopOnce, 1)
                action.clampWhenFinished = true
            }
            actions[clip.name as Clip] = action
        }
        return { root, mixer, actions, height: box.max.y * BIG, head: root.getObjectByName('head') ?? null }
    }, [gltf])

    const run = useRef({ key: -1, current: null as THREE.AnimationAction | null, look: 0, lastY: 0, settle: 0, frames: 0 })

    useEffect(() => {
        cam.position.copy(cameraPosition())
        cam.lookAt(LOOK)
        cam.updateMatrixWorld()
        gl.setClearColor(0x000000, 0)
        if (typeof window !== 'undefined') {
            ;(window as unknown as { __gct: unknown }).__gct = { advance, brain, rig, stage, gl }
        }
        return () => {
            stage.live = false
        }
    }, [cam, gl, brain, rig])

    const tmp = useMemo(() => new THREE.Vector3(), [])

    useSpeedGuard(variant === 'site')

    useFrame((state, delta) => {
        const dt = Math.min(delta, 0.05)
        const vw = size.width
        const vh = size.height
        const r = run.current

        stage.time += dt

        // Scroll: the stage drives smooth scrolling so page and canvas share one clock.
        let scrollY = 0
        if (variant === 'site') {
            stage.tick?.(performance.now())
            scrollY = window.scrollY
            const v = dt > 0 ? (scrollY - r.lastY) / dt : 0
            stage.velocity += (v - stage.velocity) * (1 - Math.exp(-dt * 10))
            r.lastY = scrollY
            stage.scrollY = scrollY
        }

        if (variant === 'sprite') {
            brain.tx = vw / 2
            brain.ty = vh / 2
        }
        if (variant !== 'sprite' || !frozen) brain.update(dt, vw, vh)

        // Animation
        if (brain.clipKey !== r.key) {
            r.key = brain.clipKey
            const next = rig.actions[brain.clip]
            if (next) {
                next.reset()
                next.setEffectiveWeight(1)
                if (r.current && r.current !== next) {
                    next.crossFadeFrom(r.current, 0.16, false)
                }
                next.play()
                r.current = next
            }
        }
        if (r.current) r.current.setEffectiveTimeScale(brain.clipSpeed)
        rig.mixer.update(dt)

        const h = holder.current!
        h.position.set(brain.x, brain.y, brain.z)
        h.rotation.y = brain.yaw

        // Intrinsics for the stall and for the rooster
        const tanH = Math.tan((FOV * Math.PI) / 360)
        const zoomFor = (pxPerMetre: number) => (pxPerMetre * tanH * DIST) / (vh / 2)
        const frame = variant === 'site' ? stallFrame(vw, vh) : { cx: vw / 2, cy: vh * 0.53, width: vw * 0.94 }
        const zk = zoomFor(frame.width / STALL_SPAN)
        const okx = vw / 2 - frame.cx
        const oky = vh / 2 - frame.cy + scrollY
        const sizePx = variant === 'sprite' ? vh * 0.8 : roosterSize(vh)
        const zr = zoomFor(sizePx / rig.height)

        const setView = (zoom: number, ox: number, oy: number) => {
            cam.zoom = zoom
            cam.setViewOffset(vw, vh, ox, oy, vw, vh)
        }
        const toPx = (v: THREE.Vector3) => {
            v.project(cam)
            return { x: ((v.x + 1) / 2) * vw, y: ((1 - v.y) / 2) * vh }
        }

        // Where the follower's feet land with no offset, so the offset can put them on target.
        setView(zr, 0, 0)
        const feet = toPx(tmp.set(0, 0, 0))
        const orx = feet.x - brain.tx
        const ory = feet.y - (brain.ty + sizePx * 0.5)

        const d = brain.detach
        const zoom = zk + (zr - zk) * d
        const ox = okx + (orx - okx) * d
        const oy = oky + (ory - oky) * d

        // Settle in on load
        r.settle = Math.min(1, r.settle + dt * 1.6)
        const k = kitchen.current!
        const s = 1 - Math.pow(1 - r.settle, 3)
        k.position.y = (1 - s) * -0.25
        k.scale.setScalar(0.94 + 0.06 * s)

        const b = blob.current!
        b.position.y = -brain.y / BIG + 0.006
        ;(b.material as THREE.MeshBasicMaterial).opacity = 0.3 * d * (1 - brain.y * 1.2)

        // Head follows the pointer when the rooster is standing still
        r.look += ((brain.lookAtPointer ? 1 : 0) - r.look) * (1 - Math.exp(-dt * 6))
        if (rig.head && r.look > 0.01 && variant === 'site') {
            const dx = (stage.pointerX * vw - stage.rooster.x) / vw
            const dy = (stage.pointerY * vh - stage.rooster.y) / vh
            rig.head.rotation.y += THREE.MathUtils.clamp(dx * 1.8, -0.55, 0.55) * r.look
            rig.head.rotation.x += THREE.MathUtils.clamp(dy * 1.0, -0.2, 0.3) * r.look
        }

        // Draw
        const heroVisible = variant !== 'sprite' && scrollY < stage.heroH + 80
        gl.autoClear = false
        gl.clear()
        if (d <= 0.0001) {
            k.visible = heroVisible
            h.visible = true
            b.visible = false
            setView(zk, okx, oky)
            gl.render(scene, cam)
        } else {
            if (heroVisible) {
                h.visible = false
                k.visible = true
                setView(zk, okx, oky)
                gl.render(scene, cam)
                gl.clearDepth()
            }
            k.visible = false
            h.visible = true
            b.visible = variant !== 'sprite'
            setView(zoom, ox, oy)
            gl.render(scene, cam)
        }

        // Tell the page where the rooster is
        const mid = toPx(tmp.set(brain.x, brain.y + rig.height * 0.5, brain.z))
        stage.rooster.x = mid.x
        stage.rooster.y = mid.y
        stage.rooster.r = (zoom / zr) * sizePx * 0.55
        r.frames++
        if (r.frames === 2) {
            stage.live = true
            window.dispatchEvent(new Event('gct:stage-live'))
        }
    }, 1)

    return (
        <>
            <hemisphereLight args={[setColours.skyLight, setColours.bounceLight, 1.9]} />
            <directionalLight
                position={[2.4, 7.5, 6]}
                intensity={1.95}
                shadow-radius={5}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0005}
                shadow-normalBias={0.025}
            >
                <orthographicCamera attach="shadow-camera" args={[-3.2, 3.2, 3.2, -3.2, 0.5, 22]} />
            </directionalLight>
            <directionalLight position={[-6, 3, 4]} intensity={0.5} />
            <group ref={kitchen}>
                <Kitchen frozen={frozen} />
            </group>
            <group ref={holder} scale={BIG}>
                <primitive object={rig.root} />
                <mesh ref={blob} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
                    <planeGeometry args={[0.62, 0.62]} />
                    <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0} color={setColours.shadow} toneMapped={false} />
                </mesh>
            </group>
        </>
    )
}

export default function Stage({ variant = 'site', capture = false }: { variant?: StageVariant; capture?: boolean }) {
    return (
        <Canvas
            shadows="percentage"
            flat
            dpr={capture ? 1 : [1, 1.75]}
            frameloop={capture ? 'never' : 'always'}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: capture }}
            camera={{ fov: FOV, near: 1, far: 40 }}
            style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
        >
            <Suspense fallback={null}>
                <Scene variant={variant} frozen={capture} />
            </Suspense>
        </Canvas>
    )
}

useGLTF.preload(MODEL, false, true)
