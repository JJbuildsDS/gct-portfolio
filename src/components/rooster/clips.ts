/** Clip names and lengths in public/gct/models/rooster.glb. Kept apart from the 3D code so pages can use them without loading three.js. */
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
