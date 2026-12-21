'use client'

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useGraph } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib'
import { brand } from '@/lib/brand'

export const ROOSTER_URL = '/gct/models/rooster.glb'

export type RoosterClip =
    | 'Idle'
    | 'Run'
    | 'Peek'
    | 'Wave'
    | 'Karate_Chop'
    | 'Karate_Kick'
    | 'Karate_Punch'
    | 'Karate_Bow'

export const CLIP_SECONDS: Record<RoosterClip, number> = {
    Idle: 3,
    Run: 0.4,
    Peek: 1.3,
    Wave: 1.5,
    Karate_Chop: 1.733,
    Karate_Kick: 1.667,
    Karate_Punch: 1.767,
    Karate_Bow: 1.833,
}

export const KARATE: RoosterClip[] = ['Karate_Chop', 'Karate_Kick', 'Karate_Punch', 'Karate_Bow']

export type RoosterHandle = {
    /** Cross-fade to a clip. One-shot clips hold their last frame until the next call. */
    play: (clip: RoosterClip, options?: { loop?: boolean; fade?: number; timeScale?: number }) => void
    /** Change the speed of the clip that is playing. */
    setTimeScale: (value: number) => void
    /** Extra head turn, in radians, added on top of the clip. */
    look: (yaw: number, pitch: number) => void
    /** Pose every bone at an exact time of a clip, with the mixer stopped. For pre-rendering. */
    poseAt: (clip: RoosterClip, seconds: number) => void
    current: () => RoosterClip
}

type Props = {
    /** Black sticker outline, for when the rooster stands on the cream page. */
    outline?: number
    castShadow?: boolean
    scale?: number
}

/**
 * The GCT rooster. One GLB (206 KB, 12 bones, eight clips), sunglasses always on.
 * The model is cloned so the hero and the page follower can each have their own.
 */
export const RoosterModel = forwardRef<RoosterHandle, Props>(function RoosterModel(
    { outline = 0, castShadow = false, scale = 1 },
    ref,
) {
    const group = useRef<THREE.Group>(null)
    const { scene, animations } = useGLTF(ROOSTER_URL, false, true)
    const clone = useMemo(() => SkeletonUtils.clone(scene), [scene])
    const { nodes } = useGraph(clone)
    const { actions, mixer } = useAnimations(animations, group)

    const state = useRef({ clip: 'Idle' as RoosterClip, yaw: 0, pitch: 0, yawNow: 0, pitchNow: 0, frozen: false })

    useEffect(() => {
        clone.traverse((object) => {
            const mesh = object as THREE.SkinnedMesh
            if (!mesh.isSkinnedMesh) return
            mesh.castShadow = castShadow
            mesh.receiveShadow = false
            mesh.frustumCulled = false
            const material = mesh.material as THREE.MeshStandardMaterial
            // Single sided is enough for a closed toy and avoids shadow acne.
            material.side = THREE.FrontSide
            material.shadowSide = THREE.FrontSide
        })
    }, [clone, castShadow])

    // Sticker outline: a second, back-facing copy of each mesh pushed out along its normals.
    useEffect(() => {
        if (!outline) return
        const added: THREE.SkinnedMesh[] = []
        const material = new THREE.MeshBasicMaterial({ color: brand.black, side: THREE.BackSide })
        material.onBeforeCompile = (shader) => {
            shader.uniforms.uOutline = { value: outline }
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nuniform float uOutline;')
                .replace(
                    '#include <skinning_vertex>',
                    '#include <skinning_vertex>\ntransformed += normalize(objectNormal) * uOutline;',
                )
        }
        clone.traverse((object) => {
            const mesh = object as THREE.SkinnedMesh
            if (!mesh.isSkinnedMesh || mesh.userData.isOutline) return
            const hull = new THREE.SkinnedMesh(mesh.geometry, material)
            hull.bind(mesh.skeleton, mesh.bindMatrix)
            hull.frustumCulled = false
            hull.userData.isOutline = true
            hull.renderOrder = -1
            added.push(hull)
        })
        const parent = (nodes.Rooster_Body?.parent ?? clone) as THREE.Object3D
        added.forEach((hull) => parent.add(hull))
        return () => {
            added.forEach((hull) => hull.removeFromParent())
            material.dispose()
        }
    }, [clone, nodes, outline])

    useEffect(() => {
        actions.Idle?.reset().play()
        return () => {
            mixer.stopAllAction()
        }
    }, [actions, mixer])

    useImperativeHandle(
        ref,
        () => ({
            play(clip, options = {}) {
                const { loop = clip === 'Idle' || clip === 'Run', fade = 0.16, timeScale = 1 } = options
                const next = actions[clip]
                if (!next) return
                const previous = actions[state.current.clip]
                state.current.frozen = false
                mixer.timeScale = 1
                if (state.current.clip === clip && next.isRunning() && loop) {
                    next.timeScale = timeScale
                    return
                }
                next.reset()
                next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1)
                next.clampWhenFinished = !loop
                next.timeScale = timeScale
                next.enabled = true
                next.setEffectiveWeight(1)
                if (previous && previous !== next) {
                    next.crossFadeFrom(previous, fade, false)
                }
                next.play()
                state.current.clip = clip
            },
            setTimeScale(value) {
                const action = actions[state.current.clip]
                if (action) action.timeScale = value
            },
            look(yaw, pitch) {
                state.current.yaw = yaw
                state.current.pitch = pitch
            },
            poseAt(clip, seconds) {
                Object.values(actions).forEach((action) => action?.stop())
                const action = actions[clip]
                if (!action) return
                action.reset()
                action.setLoop(THREE.LoopRepeat, Infinity)
                action.setEffectiveWeight(1)
                action.play()
                mixer.timeScale = 1
                mixer.setTime(seconds)
                mixer.timeScale = 0
                state.current.frozen = true
                state.current.clip = clip
            },
            current: () => state.current.clip,
        }),
        [actions, mixer],
    )

    // Head turn on top of the clip. The mixer only rewrites a bone when its value
    // changed, so the clip's own pose is remembered and the turn is applied to that,
    // never to the result of the previous frame.
    const headBase = useRef(new THREE.Quaternion())
    const headWritten = useRef(new THREE.Quaternion())
    const headOffset = useMemo(() => new THREE.Quaternion(), [])
    const headEuler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), [])
    useFrame((_, delta) => {
        const head = nodes.head as THREE.Bone | undefined
        if (!head) return
        const s = state.current
        const ease = 1 - Math.exp(-delta * 8)
        s.yawNow += (s.yaw - s.yawNow) * ease
        s.pitchNow += (s.pitch - s.pitchNow) * ease
        if (s.frozen) return
        if (!head.quaternion.equals(headWritten.current)) headBase.current.copy(head.quaternion)
        headEuler.set(s.pitchNow, s.yawNow, 0)
        headOffset.setFromEuler(headEuler)
        head.quaternion.copy(headBase.current).multiply(headOffset)
        headWritten.current.copy(head.quaternion)
    })

    return (
        <group ref={group} scale={scale} dispose={null}>
            <primitive object={clone} />
        </group>
    )
})

useGLTF.preload(ROOSTER_URL, false, true)
