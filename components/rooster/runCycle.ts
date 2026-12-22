// The rooster's run, posed in code over the model's own Run clip.
//
// The clip in the file leans back and swings each foot forward while it is on
// the ground, so at speed it reads as sliding. Here the body leans into the
// run, a planted foot travels back at ground speed, and between steps both feet
// leave the floor. Wings, tail and wattle still come from the clip.
import * as THREE from 'three'

const LEG = 0.085 // hip to ankle, in model units
const HIP = 0.11 // height of the body bone at rest
const SOLE = 0.025 // height of the ankle at rest
const STANCE = 0.35 // share of a stride that each foot spends on the ground

/** Ground speed at playback rate 1, in model units a second. */
export const STRIDE_SPEED = 1.02

const X = new THREE.Vector3(1, 0, 0)
const e = new THREE.Euler()
const q = new THREE.Quaternion()
const p = new THREE.Vector3()
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const smooth = (k: number) => k * k * (3 - 2 * k)

const reach = (rate: number) => 0.45 + 0.55 * Math.min(1, rate)
/** Strides a second, so that planted feet keep up with the ground. */
export const cadence = (rate: number) => (rate * STRIDE_SPEED * STANCE) / (2 * LEG * Math.sin(reach(rate)))

export class RunCycle {
    private bones: Record<string, THREE.Object3D | undefined> = {}

    constructor(scene: THREE.Object3D) {
        for (const name of ['body', 'head', 'legL', 'legR', 'footL', 'footR', 'wingL', 'wingR']) this.bones[name] = scene.getObjectByName(name)
    }

    /** `air` goes from 0 on the ground to 1 in a jump: legs split, wings out. */
    pose(phase: number, rate: number, weight: number, air: number) {
        const { body, head, wingL, wingR } = this.bones
        if (weight < 0.001 || !body || !head) return
        const speed = Math.min(1, rate)
        const swing = reach(rate)
        const lean = mix(0.08 + 0.16 * speed, 0.1, air)
        // Highest between steps, lowest over a planted foot.
        const bounce = -Math.cos(4 * Math.PI * (phase - STANCE / 2)) * (1 - air)
        const sway = Math.cos(2 * Math.PI * (phase - STANCE / 2)) * (1 - air)
        const height = HIP + 0.004 + 0.015 * speed * bounce

        this.turn(body, e.set(lean, -0.1 * sway, -0.06 * sway), weight)
        body.position.lerp(p.set(0, height, 0), weight)
        this.turn(head, e.set(-lean * 0.7 - 0.05 * bounce, 0.08 * sway, 0.04 * sway), weight)
        head.position.lerp(p.set(0, 0.14, 0.012 * speed * -bounce), weight)

        this.leg('L', phase, swing, lean, height, weight, air, -0.75)
        this.leg('R', phase + 0.5, swing, lean, height, weight, air, 0.95)

        if (air > 0 && wingL && wingR) {
            const flap = (0.9 + 0.45 * Math.sin(phase * Math.PI * 6)) * air * weight
            wingL.rotateZ(-flap)
            wingR.rotateZ(flap)
        }
    }

    private leg(side: 'L' | 'R', at: number, swing: number, lean: number, height: number, weight: number, air: number, split: number) {
        const leg = this.bones[`leg${side}`]
        const foot = this.bones[`foot${side}`]
        if (!leg || !foot) return
        const f = ((at % 1) + 1) % 1
        let angle: number // from straight down, positive is behind the body
        let lift = 0
        let toe = 0 // positive points the toes down
        if (f < STANCE) {
            // Planted: even speed along the ground, sole flat.
            const s = (f / STANCE) * 2 - 1
            angle = Math.asin(s * Math.sin(swing))
            toe = 0.35 * smooth(Math.max(0, s))
        } else {
            const s = (f - STANCE) / (1 - STANCE)
            angle = swing * (1 - 2 * smooth(s))
            lift = 0.05 * Math.sin(Math.PI * s)
            toe = mix(0.35, -0.2, s) + 0.75 * Math.sin(Math.PI * Math.min(1, s * 1.5))
        }
        angle = mix(angle, split, air)
        lift = mix(lift, 0.02, air)
        toe = mix(toe, split > 0 ? 0.9 : 0.1, air)
        // The hip gives way so the sole stays level with the floor.
        const hip = SOLE - height + LEG * Math.cos(angle) + lift
        leg.quaternion.slerp(q.setFromAxisAngle(X, Math.PI + angle - lean), weight)
        leg.position.lerp(p.set(leg.position.x, Math.max(-0.004, hip), -0.005), weight)
        foot.quaternion.slerp(q.setFromAxisAngle(X, -1.3 - angle + toe), weight)
    }

    private turn(bone: THREE.Object3D, euler: THREE.Euler, weight: number) {
        bone.quaternion.slerp(q.setFromEuler(euler), weight)
    }
}
