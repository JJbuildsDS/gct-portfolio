'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { brand } from '@/lib/brand'

export const ROOSTER_URL = '/gct/models/rooster.glb'

export type ClipName = 'Idle' | 'Run' | 'Peek' | 'Wave' | 'Karate_Chop' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'

/** Everything the rig draws each frame. Positions are in world units on the z = 0 plane. */
export type Pose = {
    x: number
    y: number
    /** Rooster height in world units. */
    height: number
    /** 0 faces the camera, negative turns to the viewer's left. */
    yaw: number
    /** Mirror the model so the striking wing or leg is on the camera side when it faces left. */
    mirror: boolean
    headYaw: number
    headPitch: number
    /** 0 to 1: the red roundel behind the rooster. */
    roundel: number
    /** 0 to 1: contact shadow strength. */
    shadow: number
    visible: boolean
}

export const restPose = (): Pose => ({
    x: 0, y: 0, height: 1, yaw: 0, mirror: false, headYaw: 0, headPitch: 0, roundel: 0, shadow: 1, visible: false,
})

export type Anim = {
    /** Cross-fade to a looping clip. */
    loop: (name: ClipName, timeScale?: number) => void
    /** Play a clip once, then return to Idle. Resolves when it ends. */
    once: (name: ClipName) => Promise<void>
    /** Jump to an exact time of a clip with no blending. Used for pre-rendering. */
    freeze: (name: ClipName, time: number) => void
    duration: (name: ClipName) => number
    current: () => ClipName
}

const TILT = 0.13 // lean the ground toward the viewer a little, so the top of the body and the shadow show

function makeShadowTexture()
{
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(0,0,0,0.55)')
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.22)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
}

export function RoosterRig({ pose, onReady, autoUpdate = true }: {
    pose: React.RefObject<Pose>
    onReady?: (anim: Anim) => void
    /** Set false to step the animation by hand (pre-rendering). */
    autoUpdate?: boolean
})
{
    const gltf = useGLTF(ROOSTER_URL, false, true)
    const root = useRef<THREE.Group>(null)
    const yawGroup = useRef<THREE.Group>(null)
    const modelGroup = useRef<THREE.Group>(null)
    const roundel = useRef<THREE.Mesh>(null)
    const shadow = useRef<THREE.Mesh>(null)

    const rig = useMemo(() =>
    {
        const scene = gltf.scene
        const box = new THREE.Box3().setFromObject(scene)
        const height = box.max.y - box.min.y
        const floor = box.min.y
        let head: THREE.Object3D | null = null
        scene.traverse((object) =>
        {
            if(object.name === 'head')
                head = object
            const mesh = object as THREE.Mesh
            if(mesh.isMesh)
            {
                mesh.frustumCulled = false // skinned bounds do not follow the clips
                const material = mesh.material as THREE.MeshStandardMaterial
                material.roughness = 1
                material.metalness = 0
                material.side = THREE.FrontSide
                if(mesh.name.includes('Sunglasses'))
                    material.roughness = 0.55
            }
        })

        const mixer = new THREE.AnimationMixer(scene)
        const actions = new Map<string, THREE.AnimationAction>()
        for(const clip of gltf.animations)
            actions.set(clip.name, mixer.clipAction(clip))

        return { scene, height, floor, head: head as THREE.Object3D | null, mixer, actions }
    }, [gltf])

    const shadowTexture = useMemo(() => makeShadowTexture(), [])

    useEffect(() =>
    {
        const { mixer, actions } = rig
        let current: ClipName = 'Idle'
        let pending: { name: ClipName; resolve: () => void } | null = null
        actions.get('Idle')?.play()

        const fadeTo = (name: ClipName, seconds: number) =>
        {
            const next = actions.get(name)
            const previous = actions.get(current)
            if(!next || name === current)
                return next
            next.reset()
            next.enabled = true
            next.setEffectiveWeight(1)
            next.play()
            if(previous)
                previous.crossFadeTo(next, seconds, false)
            current = name
            return next
        }

        const onFinished = (event: { action: THREE.AnimationAction }) =>
        {
            if(pending && event.action === actions.get(pending.name))
            {
                const done = pending
                pending = null
                fadeTo('Idle', 0.2)
                done.resolve()
            }
        }
        mixer.addEventListener('finished', onFinished)

        const anim: Anim = {
            loop(name, timeScale = 1)
            {
                if(pending)
                {
                    pending.resolve()
                    pending = null
                }
                const action = name === current ? actions.get(name) : fadeTo(name, 0.18)
                if(action)
                {
                    action.setLoop(THREE.LoopRepeat, Infinity)
                    action.clampWhenFinished = false
                    action.timeScale = timeScale
                }
            },
            once(name)
            {
                return new Promise<void>((resolve) =>
                {
                    if(pending)
                        pending.resolve()
                    const idle = actions.get('Idle')
                    if(current === name && idle)
                    {
                        // Replaying the same clip: go through Idle so the cross-fade has two actions.
                        actions.get(name)?.stop()
                        idle.reset().play()
                        current = 'Idle'
                    }
                    const action = fadeTo(name, 0.14)
                    if(!action)
                    {
                        resolve()
                        return
                    }
                    action.setLoop(THREE.LoopOnce, 1)
                    action.clampWhenFinished = true
                    action.timeScale = 1
                    pending = { name, resolve }
                })
            },
            freeze(name, time)
            {
                actions.forEach((action) => action.stop())
                const action = actions.get(name)
                if(!action)
                    return
                action.reset()
                action.setLoop(THREE.LoopRepeat, Infinity)
                action.play()
                action.time = time
                current = name
                mixer.update(0)
            },
            duration: (name) => actions.get(name)?.getClip().duration ?? 0,
            current: () => current,
        }
        onReady?.(anim)

        return () =>
        {
            mixer.removeEventListener('finished', onFinished)
            mixer.stopAllAction()
        }
    }, [rig, onReady])

    useFrame((_, delta) =>
    {
        const p = pose.current
        const group = root.current
        if(!p || !group || !yawGroup.current || !modelGroup.current)
            return

        if(autoUpdate)
            rig.mixer.update(Math.min(delta, 0.05))

        // The mixer has just written the clip pose. Add the look on top of it.
        if(rig.head && (p.headYaw !== 0 || p.headPitch !== 0))
        {
            rig.head.rotateY(p.mirror ? -p.headYaw : p.headYaw)
            rig.head.rotateX(p.headPitch)
        }

        group.visible = p.visible
        group.position.set(p.x, p.y, 0)
        const scale = p.height / rig.height
        yawGroup.current.rotation.y = p.yaw
        modelGroup.current.scale.set(p.mirror ? -scale : scale, scale, scale)
        modelGroup.current.position.y = -rig.floor * scale

        if(roundel.current)
        {
            const radius = p.height * 0.62 * p.roundel
            roundel.current.visible = p.roundel > 0.01
            roundel.current.scale.setScalar(Math.max(radius, 0.0001))
            roundel.current.position.set(0, p.height * 0.5, -p.height * 0.7)
        }
        if(shadow.current)
        {
            const material = shadow.current.material as THREE.MeshBasicMaterial
            material.opacity = 0.5 * p.shadow
            shadow.current.scale.set(p.height * 0.95, p.height * 0.95, 1)
        }
    })

    return (
        <group ref={root} visible={false}>
            <mesh ref={roundel} renderOrder={-2}>
                <circleGeometry args={[1, 64]} />
                <meshBasicMaterial color={brand.red} toneMapped={false} depthWrite={false} />
            </mesh>
            <group rotation-x={TILT}>
                <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.002} renderOrder={-1}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} toneMapped={false} />
                </mesh>
                <group ref={yawGroup}>
                    <group ref={modelGroup}>
                        <primitive object={rig.scene} />
                    </group>
                </group>
            </group>
        </group>
    )
}

export function RoosterLights()
{
    return (
        <>
            <hemisphereLight args={['#ffffff', '#e9cfc0', 1.25]} />
            <directionalLight position={[-3.5, 6, 7]} intensity={1.9} />
            <directionalLight position={[5, 1.5, 4]} intensity={0.45} />
        </>
    )
}

useGLTF.preload(ROOSTER_URL, false, true)
