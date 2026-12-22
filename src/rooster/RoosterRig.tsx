'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { brand } from '@/lib/brand'
import type { Anim, ClipName, Pose } from './types'

export const ROOSTER_URL = '/gct/models/rooster.glb'

const TILT = 0.14 // leans the ground toward the viewer, so the top of the body and the shadow show
const FADE = 0.14 // seconds to blend from one clip to the next

function makeShadowTexture()
{
    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(0,0,0,0.6)')
    gradient.addColorStop(0.5, 'rgba(0,0,0,0.26)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
    return new THREE.CanvasTexture(canvas)
}

export function RoosterRig({ pose, onReady }: { pose: React.RefObject<Pose>; onReady?: (anim: Anim) => void })
{
    const gltf = useLoader(GLTFLoader, ROOSTER_URL, (loader) => { loader.setMeshoptDecoder(MeshoptDecoder) })
    const size = useThree((state) => state.size)
    const root = useRef<THREE.Group>(null)
    const lift = useRef<THREE.Group>(null)
    const yawGroup = useRef<THREE.Group>(null)
    const modelGroup = useRef<THREE.Group>(null)
    const roundel = useRef<THREE.Mesh>(null)
    const shadow = useRef<THREE.Mesh>(null)

    const rig = useMemo(() =>
    {
        const scene = gltf.scene
        scene.updateMatrixWorld(true)
        const box = new THREE.Box3().setFromObject(scene)
        let head: THREE.Object3D | undefined
        scene.traverse((object) =>
        {
            if(object.name === 'head')
                head = object
            const mesh = object as THREE.Mesh
            if(!mesh.isMesh)
                return
            mesh.frustumCulled = false // skinned bounds do not follow the clips
            const material = mesh.material as THREE.MeshStandardMaterial
            material.metalness = 0
            material.roughness = material.name === 'Rooster_Shades' ? 0.45 : 0.95
        })

        const mixer = new THREE.AnimationMixer(scene)
        const actions = new Map<string, THREE.AnimationAction>()
        for(const clip of gltf.animations)
            actions.set(clip.name, mixer.clipAction(clip))

        return { scene, height: box.max.y - box.min.y, floor: box.min.y, head, mixer, actions, current: 'Idle' as ClipName }
    }, [gltf])

    const shadowTexture = useMemo(() => makeShadowTexture(), [])

    useEffect(() =>
    {
        const { mixer, actions } = rig
        rig.current = 'Idle'
        actions.get('Idle')?.reset().setEffectiveWeight(1).play()

        const start = (name: ClipName, timeScale: number, once: boolean) =>
        {
            const action = actions.get(name)
            if(!action)
                return
            if(once || rig.current !== name)
            {
                const weight = rig.current === name ? 1 : action.isRunning() ? action.getEffectiveWeight() : 0
                action.reset()
                action.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
                action.clampWhenFinished = once
                action.setEffectiveWeight(weight)
                action.play()
                rig.current = name
            }
            action.timeScale = timeScale
        }

        onReady?.({
            loop: (name, timeScale = 1) => start(name, timeScale, false),
            once: (name, timeScale = 1) => start(name, timeScale, true),
        })
        return () => { mixer.stopAllAction() }
    }, [rig, onReady])

    useFrame((_, rawDelta) =>
    {
        const p = pose.current
        const group = root.current
        if(!p || !group || !yawGroup.current || !modelGroup.current || !lift.current)
            return
        const delta = Math.min(rawDelta, 0.05)

        // Blend weights by hand, so any clip can interrupt any other cleanly.
        let total = 0
        rig.actions.forEach((action, name) =>
        {
            const target = name === rig.current ? 1 : 0
            const weight = action.getEffectiveWeight()
            const next = THREE.MathUtils.clamp(weight + Math.sign(target - weight) * (delta / FADE), 0, 1)
            if(target === 0 && weight > 0 && next === 0)
                action.stop()
            action.setEffectiveWeight(next)
            total += next
        })
        if(total > 0)
            rig.mixer.update(delta)

        // The mixer has just written the clip pose. Add the look on top of it.
        if(rig.head)
        {
            rig.head.rotateY(p.mirror ? -p.headYaw : p.headYaw)
            rig.head.rotateX(p.headPitch)
        }

        group.visible = p.visible
        group.position.set(p.x - size.width / 2, size.height / 2 - p.y, 0)
        const scale = p.height / rig.height
        lift.current.position.y = p.hop
        yawGroup.current.rotation.y = p.yaw
        modelGroup.current.scale.set(p.mirror ? -scale : scale, scale, scale)
        modelGroup.current.position.y = -rig.floor * scale

        if(roundel.current)
        {
            roundel.current.visible = p.roundel > 0.01
            roundel.current.scale.setScalar(Math.max(p.height * 0.62 * p.roundel, 0.0001))
            roundel.current.position.set(0, p.height * 0.48, -p.height * 1.5)
        }
        if(shadow.current)
        {
            const air = Math.min(p.hop / p.height, 1)
            const material = shadow.current.material as THREE.MeshBasicMaterial
            material.opacity = 0.62 * (1 - air * 0.8)
            shadow.current.scale.setScalar(p.height * (0.98 - air * 0.25))
        }
    })

    return (
        <group ref={root} visible={false}>
            <mesh ref={roundel} renderOrder={-2}>
                <circleGeometry args={[1, 72]} />
                <meshBasicMaterial color={brand.red} toneMapped={false} depthWrite={false} />
            </mesh>
            <group rotation-x={TILT}>
                <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.5} renderOrder={-1}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} toneMapped={false} />
                </mesh>
                <group ref={lift}>
                    <group ref={yawGroup}>
                        <group ref={modelGroup}>
                            <primitive object={rig.scene} />
                        </group>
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
            <hemisphereLight args={[brand.cream50, brand.bounce, 1.7]} />
            <directionalLight position={[-3.5, 6, 7]} intensity={1.9} />
            <directionalLight position={[6, 2, 3]} intensity={0.35} />
        </>
    )
}
