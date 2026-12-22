// One rooster: a private copy of the model with every clip loaded, blended by
// weight and clocked by hand so motion is identical live and when captured.
import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Clip } from '@/lib/roam'
import { damp, dampAngle } from './math'

const MODEL = '/models/rooster.glb'
const CLIPS: Clip[] = ['Idle', 'Run', 'Peek', 'Wave', 'Karate_Chop', 'Karate_Kick', 'Karate_Punch', 'Karate_Bow']

export { damp, dampAngle }

export class RoosterRig {
    scene: THREE.Object3D
    head: THREE.Object3D | null
    private mixer: THREE.AnimationMixer
    private actions = {} as Record<Clip, THREE.AnimationAction>
    private lengths = {} as Record<Clip, number>
    private weights = {} as Record<Clip, number>
    private idlePhase = 0
    private runPhase = 0
    private first = true

    constructor(source: THREE.Object3D, clips: THREE.AnimationClip[]) {
        this.scene = clone(source)
        this.mixer = new THREE.AnimationMixer(this.scene)
        for (const name of CLIPS) {
            const clip = THREE.AnimationClip.findByName(clips, name)!
            const action = this.mixer.clipAction(clip)
            action.play()
            this.actions[name] = action
            this.lengths[name] = clip.duration
            this.weights[name] = name === 'Idle' ? 1 : 0
        }
        this.scene.traverse((o) => {
            const mesh = o as THREE.Mesh
            if (mesh.isMesh) {
                mesh.castShadow = true
                mesh.frustumCulled = false
            }
        })
        this.head = this.scene.getObjectByName('head') ?? null
    }

    update(dt: number, clip: Clip, clipTime: number | null, runRate: number, snap = false) {
        this.idlePhase += dt
        this.runPhase += dt * runRate
        for (const name of CLIPS) {
            const target = name === clip ? 1 : 0
            this.weights[name] = this.first || snap ? target : damp(this.weights[name], target, 14, dt)
            const action = this.actions[name]
            action.setEffectiveWeight(this.weights[name])
            const len = this.lengths[name]
            if (name === 'Idle') action.time = this.idlePhase % len
            else if (name === 'Run') action.time = this.runPhase % len
            else if (name === clip && clipTime !== null) action.time = Math.min(clipTime, len - 0.001)
        }
        this.first = false
        this.mixer.update(0)
    }

    dispose() {
        this.mixer.stopAllAction()
    }
}

export function useRoosterRig() {
    const gltf = useGLTF(MODEL, false, true)
    const rig = useMemo(() => new RoosterRig(gltf.scene, gltf.animations), [gltf])
    useEffect(() => () => rig.dispose(), [rig])
    return rig
}

useGLTF.preload(MODEL, false, true)
