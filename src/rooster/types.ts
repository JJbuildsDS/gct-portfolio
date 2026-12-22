export type ClipName = 'Idle' | 'Run' | 'Peek' | 'Wave' | 'Karate_Chop' | 'Karate_Kick' | 'Karate_Punch' | 'Karate_Bow'

/** What the renderer draws each frame. Positions are CSS pixels in the viewport. */
export type Pose = {
    /** Centre of the rooster. */
    x: number
    /** Ground line under the feet. */
    y: number
    /** Height off the ground during a hop. */
    hop: number
    /** Rooster height in pixels. */
    height: number
    /** Radians. 0 faces the viewer, positive turns to the viewer's right. */
    yaw: number
    /** Mirrors the model, so the striking wing and leg are on the other side. */
    mirror: boolean
    headYaw: number
    headPitch: number
    /** 0 to 1: size of the red roundel behind the rooster. */
    roundel: number
    visible: boolean
}

export const restPose = (): Pose => ({
    x: -9999, y: 0, hop: 0, height: 100, yaw: 0, mirror: false, headYaw: 0, headPitch: 0, roundel: 0, visible: false,
})

/** Implemented by the live 3D rig and by the pre-rendered sprite player. */
export type Anim = {
    loop: (name: ClipName, timeScale?: number) => void
    once: (name: ClipName, timeScale?: number) => void
}

/** Seconds, read from rooster.glb. */
export const DURATION: Record<ClipName, number> = {
    Idle: 3, Run: 0.4, Peek: 1.3, Wave: 1.5, Karate_Chop: 1.733, Karate_Kick: 1.667, Karate_Punch: 1.767, Karate_Bow: 1.833,
}

/** Seconds into the clip when the strike lands. */
export const IMPACT = { Karate_Kick: 0.63, Karate_Chop: 0.7, Karate_Punch: 0.97 } as const
