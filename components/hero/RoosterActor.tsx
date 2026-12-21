'use client'

// The rooster in the hero. It follows the lap in lib/roam.ts, turns its head
// toward the pointer, runs off the nearest screen edge on the first scroll and
// runs back in when the visitor returns to the top.
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { FACE_CAMERA, newSample, ROAM_START, sampleRoam, WAVE_POINT, WAVE_TIME, type Clip } from '@/lib/roam'
import { stage } from '@/lib/stage'

const MODEL = '/models/rooster.glb'
const CLIPS: Clip[] = ['Idle', 'Run', 'Peek', 'Wave', 'Karate_Chop', 'Karate_Kick', 'Karate_Punch', 'Karate_Bow']

type Mode = 'roam' | 'exit' | 'gone' | 'enter'

const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt))
const dampAngle = (current: number, target: number, rate: number, dt: number) => {
    const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current))
    return current + diff * (1 - Math.exp(-rate * dt))
}

export default function RoosterActor({ still }: { still: boolean }) {
    const gltf = useGLTF(MODEL, false, true)
    const root = useRef<THREE.Group>(null)
    const camera = useThree((s) => s.camera)

    const rig = useMemo(() => {
        const mixer = new THREE.AnimationMixer(gltf.scene)
        const actions = {} as Record<Clip, THREE.AnimationAction>
        const lengths = {} as Record<Clip, number>
        for (const name of CLIPS) {
            const clip = THREE.AnimationClip.findByName(gltf.animations, name)!
            const action = mixer.clipAction(clip)
            action.play()
            action.setEffectiveWeight(name === 'Idle' ? 1 : 0)
            actions[name] = action
            lengths[name] = clip.duration
        }
        gltf.scene.traverse((o) => {
            const mesh = o as THREE.Mesh
            if (mesh.isMesh) {
                mesh.castShadow = true
                mesh.frustumCulled = false
            }
        })
        return { mixer, actions, lengths, head: gltf.scene.getObjectByName('head') ?? null }
    }, [gltf])

    const state = useRef({
        mode: 'roam' as Mode,
        time: ROAM_START,
        modeTime: 0,
        yaw: FACE_CAMERA,
        idlePhase: 0,
        runPhase: 0,
        weights: Object.fromEntries(CLIPS.map((c) => [c, c === 'Idle' ? 1 : 0])) as Record<Clip, number>,
        from: new THREE.Vector3(),
        dir: new THREE.Vector3(1, 0, 0),
        look: 0,
        lookY: 0,
        started: false,
    })
    const sample = useMemo(newSample, [])
    const scratch = useMemo(() => ({ right: new THREE.Vector3(), ndc: new THREE.Vector3() }), [])

    useEffect(() => () => void rig.mixer.stopAllAction(), [rig])

    useFrame((_, rawDt) => {
        const g = root.current
        if (!g) return
        const s = state.current
        const dt = Math.min(rawDt, 0.1)
        const first = !s.started
        s.started = true

        // Mode changes.
        if (!still) {
            if (stage.exited && (s.mode === 'roam' || s.mode === 'enter')) {
                s.mode = 'exit'
                s.modeTime = 0
                s.from.copy(g.position)
                scratch.ndc.copy(g.position).project(camera)
                const side = scratch.ndc.x >= 0 ? 1 : -1
                stage.exitSide = side
                scratch.right.setFromMatrixColumn(camera.matrixWorld, 0)
                s.dir.set(scratch.right.x, 0, scratch.right.z).normalize().multiplyScalar(side)
            } else if (!stage.exited && s.mode === 'gone') {
                s.mode = 'enter'
                s.modeTime = 0
                scratch.right.setFromMatrixColumn(camera.matrixWorld, 0)
                s.dir.set(scratch.right.x, 0, scratch.right.z).normalize().multiplyScalar(stage.exitSide)
                s.from.copy(WAVE_POINT).addScaledVector(s.dir, 7)
            }
        }

        let clip: Clip = 'Idle'
        let clipTime: number | null = null
        let runRate = 1
        let targetYaw = s.yaw
        let lookAmount = 0

        if (s.mode === 'roam') {
            s.time += dt
            sampleRoam(s.time, sample)
            g.position.copy(sample.pos)
            clip = sample.clip
            clipTime = sample.clipTime
            runRate = sample.runRate
            targetYaw = sample.yaw
            lookAmount = clip === 'Run' ? 0.25 : 1
            g.visible = true
        } else if (s.mode === 'exit') {
            s.modeTime += dt
            const t = s.modeTime
            // A quick hop on the spot, then a sprint for the nearest edge.
            const hop = Math.min(1, t / 0.26)
            const dash = Math.max(0, t - 0.2)
            const dist = 7.5 * dash * dash + 2.5 * dash
            const fall = Math.min(1, dash / 0.35)
            g.position.copy(s.from).addScaledVector(s.dir, dist)
            g.position.y = s.from.y * (1 - fall * fall) + 0.42 * 4 * hop * (1 - hop)
            clip = 'Run'
            runRate = 1.7
            targetYaw = Math.atan2(s.dir.x, s.dir.z)
            if (t > 1.15) {
                s.mode = 'gone'
                g.visible = false
                stage.heroRoosterGone = true
            }
        } else if (s.mode === 'enter') {
            s.modeTime += dt
            stage.heroRoosterGone = false
            g.visible = true
            const p = Math.min(1, s.modeTime / 1.1)
            const eased = 1 - Math.pow(1 - p, 2)
            g.position.lerpVectors(s.from, WAVE_POINT, eased)
            clip = 'Run'
            runRate = 1.5
            targetYaw = Math.atan2(-s.dir.x, -s.dir.z)
            if (p >= 1) {
                s.mode = 'roam'
                s.time = WAVE_TIME
            }
        } else {
            g.visible = false
        }

        // Turn, with a faster snap for the exit so it reads as a decision.
        s.yaw = first ? targetYaw : dampAngle(s.yaw, targetYaw, s.mode === 'exit' ? 18 : 9, dt)
        g.rotation.y = s.yaw

        // Blend clips by weight and drive their clocks by hand, so the motion
        // is the same whether frames are drawn live or stepped for capture.
        s.idlePhase += dt
        s.runPhase += dt * runRate
        for (const name of CLIPS) {
            const target = name === clip ? 1 : 0
            s.weights[name] = first ? target : damp(s.weights[name], target, 12, dt)
            const action = rig.actions[name]
            action.setEffectiveWeight(s.weights[name])
            const len = rig.lengths[name]
            if (name === 'Idle') action.time = s.idlePhase % len
            else if (name === 'Run') action.time = s.runPhase % len
            else if (name === clip && clipTime !== null) action.time = Math.min(clipTime, len - 0.001)
        }
        rig.mixer.update(0)

        // The head follows the pointer a little, as the mark on reference B does.
        if (rig.head && !still) {
            const local = Math.atan2(Math.sin(FACE_CAMERA - s.yaw), Math.cos(FACE_CAMERA - s.yaw))
            const facing = Math.max(0, Math.cos(local))
            s.look = damp(s.look, stage.pointerX * 0.55 * lookAmount * facing, 6, dt)
            s.lookY = damp(s.lookY, stage.pointerY * 0.22 * lookAmount * facing, 6, dt)
            rig.head.rotation.y += s.look
            rig.head.rotation.x += s.lookY
        }
    })

    return (
        <group ref={root}>
            <primitive object={gltf.scene} />
        </group>
    )
}

useGLTF.preload(MODEL, false, true)
