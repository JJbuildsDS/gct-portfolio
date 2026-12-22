'use client'

// The rooster in the hero. It follows the lap in lib/roam.ts, turns its head
// toward the pointer, runs off the nearest screen edge on the first scroll and
// runs back in when the visitor returns to the top.
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { damp, dampAngle, useRoosterRig } from '@/components/rooster/rig'
import { FACE_CAMERA, lapFor, newSample, ROAM_START, sampleRoam, SCALE, type Clip } from '@/lib/roam'
import { stage } from '@/lib/stage'

type Mode = 'roam' | 'exit' | 'gone' | 'enter'

export default function RoosterActor({ still }: { still: boolean }) {
    const rig = useRoosterRig()
    const root = useRef<THREE.Group>(null)
    const camera = useThree((s) => s.camera)
    const lap = useThree((s) => lapFor(s.size.width / s.size.height))

    const state = useRef({
        mode: 'roam' as Mode,
        time: ROAM_START,
        modeTime: 0,
        yaw: FACE_CAMERA,
        from: new THREE.Vector3(),
        dir: new THREE.Vector3(1, 0, 0),
        look: 0,
        lookY: 0,
        started: false,
    })
    const sample = useMemo(newSample, [])
    const scratch = useMemo(() => ({ right: new THREE.Vector3(), ndc: new THREE.Vector3() }), [])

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
                // Always from the right: that side of the floor is clear.
                scratch.right.setFromMatrixColumn(camera.matrixWorld, 0)
                s.dir.set(scratch.right.x, 0, scratch.right.z).normalize()
                s.from.copy(lap.enterPoint).addScaledVector(s.dir, 7)
            }
        }

        let clip: Clip = 'Idle'
        let clipTime: number | null = null
        let runRate = 1
        let targetYaw = s.yaw
        let lookAmount = 0
        let air = 0
        let squash = 0

        if (s.mode === 'roam') {
            s.time += dt
            sampleRoam(lap, s.time, sample)
            g.position.copy(sample.pos)
            clip = sample.clip
            clipTime = sample.clipTime
            runRate = sample.runRate
            targetYaw = sample.yaw
            air = sample.air
            squash = sample.squash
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
            runRate = 2.4
            air = Math.min(1, hop * 4, (1 - hop) * 4)
            targetYaw = Math.atan2(s.dir.x, s.dir.z)
            if (t > 1.15 || stage.heroRoosterGone) {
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
            g.position.lerpVectors(s.from, lap.enterPoint, eased)
            clip = 'Run'
            runRate = 0.6 + 1.8 * (1 - p)
            targetYaw = Math.atan2(-s.dir.x, -s.dir.z)
            if (p >= 1) {
                s.mode = 'roam'
                s.time = lap.enterTime
            }
        } else {
            g.visible = false
        }

        // Turn, with a faster snap for the exit so it reads as a decision.
        s.yaw = first ? targetYaw : dampAngle(s.yaw, targetYaw, s.mode === 'exit' ? 18 : clip === 'Run' ? 24 : 9, dt)
        g.rotation.y = s.yaw

        g.scale.set(SCALE * (1 + squash * 0.5), SCALE * (1 - squash), SCALE * (1 + squash * 0.5))

        rig.update(dt, clip, clipTime, runRate, { air })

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
        <group ref={root} scale={SCALE}>
            <primitive object={rig.scene} />
        </group>
    )
}
