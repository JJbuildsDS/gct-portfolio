'use client'

/**
 * The GCT rooster: one rigged model with eight clips (Idle, Run, Peek, Wave
 * and four karate moves). It always wears its sunglasses, which are part of
 * the model.
 *
 * The component does not play clips by itself. Whoever owns it calls
 * `pose()` every frame with the clips, times and weights to show. That keeps
 * the hero loop repeatable frame for frame, which the pre-rendered phone
 * version relies on.
 */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

export const ROOSTER_URL = '/site/models/rooster.glb'

export type RoosterClip =
    | 'Idle'
    | 'Run'
    | 'Peek'
    | 'Wave'
    | 'Karate_Chop'
    | 'Karate_Kick'
    | 'Karate_Punch'
    | 'Karate_Bow'

export interface ClipLayer
{
    clip: RoosterClip
    /** seconds into the clip; looping clips wrap, the others hold their last frame */
    time: number
    weight: number
}

export interface RoosterHandle
{
    group: THREE.Group
    durations: Record<RoosterClip, number>
    pose: (layers: ClipLayer[]) => void
}

const LOOPING: RoosterClip[] = ['Idle', 'Run']

interface RoosterProps
{
    /** model height is 0.5 units; scale multiplies it */
    scale?: number
    castShadow?: boolean
    onReady?: (handle: RoosterHandle) => void
}

export const Rooster = forwardRef<RoosterHandle, RoosterProps>(function Rooster(
    { scale = 1, castShadow = true, onReady },
    ref
)
{
    // Meshopt-compressed, no Draco: the second argument turns the Draco decoder off.
    const gltf = useGLTF(ROOSTER_URL, false, true)
    const groupRef = useRef<THREE.Group>(null!)

    const { model, mixer, actions, durations } = useMemo(() =>
    {
        const model = cloneSkinned(gltf.scene) as THREE.Group
        model.traverse((object) =>
        {
            const mesh = object as THREE.SkinnedMesh
            if (mesh.isMesh)
            {
                mesh.castShadow = castShadow
                mesh.receiveShadow = false
                mesh.frustumCulled = false
                const material = (mesh.material as THREE.MeshStandardMaterial).clone()
                material.side = THREE.FrontSide
                mesh.material = material
            }
        })
        const mixer = new THREE.AnimationMixer(model)
        const actions = {} as Record<RoosterClip, THREE.AnimationAction>
        const durations = {} as Record<RoosterClip, number>
        for (const clip of gltf.animations)
        {
            const action = mixer.clipAction(clip)
            action.play()
            action.setEffectiveWeight(0)
            actions[clip.name as RoosterClip] = action
            durations[clip.name as RoosterClip] = clip.duration
        }
        return { model, mixer, actions, durations }
    }, [gltf, castShadow])

    const handle = useMemo<RoosterHandle>(() => ({
        get group()
        {
            return groupRef.current
        },
        durations,
        pose(layers)
        {
            for (const name of Object.keys(actions) as RoosterClip[])
                actions[name].setEffectiveWeight(0)
            for (const layer of layers)
            {
                const action = actions[layer.clip]
                if (!action || layer.weight <= 0)
                    continue
                const duration = durations[layer.clip]
                action.time = LOOPING.includes(layer.clip)
                    ? ((layer.time % duration) + duration) % duration
                    : Math.min(Math.max(layer.time, 0), duration - 0.001)
                action.setEffectiveWeight(layer.weight)
            }
            mixer.update(0)
        },
    }), [actions, durations, mixer])

    useImperativeHandle(ref, () => handle, [handle])

    useEffect(() =>
    {
        handle.pose([{ clip: 'Idle', time: 0, weight: 1 }])
        onReady?.(handle)
    }, [handle, onReady])

    return (
        <group ref={groupRef} scale={scale}>
            <primitive object={model} />
        </group>
    )
})

useGLTF.preload(ROOSTER_URL, false, true)
