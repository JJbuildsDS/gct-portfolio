'use client'

/**
 * The hero set: an oversized kitchen counter. A big steel masala tin with
 * its seven small bowls, loose spice bowls, a mortar, garlic, chillies, a
 * plate of skewers, and the working clutter of a content studio (a phone on
 * a tripod with a ring light, a clapperboard, notes on the wall, a clock set
 * to Delhi time). All of it is built from simple rounded shapes in code.
 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { palette, spices } from '@/lib/brand'
import { BOWLS, COUNTER, FOOTPRINTS, GARLIC, MORTAR, PLATE, TIN, TIN_FILLS, TRIPOD, type BowlSpec } from './layout'
import { createMaterials, fillMaterial, type SetMaterials } from './materials'
import * as shapes from './geometry'

const WALL_Z = -COUNTER.halfDepth - 0.14
const WALL_HEIGHT = 2.75

/** Seconds since the live set took over from the still. Infinity means "already settled". */
export interface SettleClock
{
    time: number
}

/**
 * A prop that hops off the counter and settles as the live set takes over. It
 * starts exactly where the still shows it, so nothing blinks on load.
 */
function Pop({ order, clock, children, ...props }: { order: number, clock: SettleClock, children: ReactNode } & Record<string, unknown>)
{
    const ref = useRef<THREE.Group>(null!)
    useFrame(() =>
    {
        const t = Math.min(Math.max((clock.time - 0.55 - order * 0.05) / 0.72, 0), 1)
        // Two bounces, the second one smaller, with a squash where it lands.
        const first = t < 0.62
        const p = first ? t / 0.62 : (t - 0.62) / 0.38
        const height = 4 * p * (1 - p) * (first ? 0.34 : 0.07)
        const squash = t > 0 && t < 1 ? Math.exp(-(((t - 0.62) / 0.06) ** 2)) * 0.1 : 0
        const still = order < 2
        ref.current.position.y = still ? 0 : height
        ref.current.scale.set(1 + (still ? 0 : squash * 0.6), 1 - (still ? 0 : squash), 1 + (still ? 0 : squash * 0.6))
    })
    return (
        <group {...props}>
            <group ref={ref}>{children}</group>
        </group>
    )
}

/** A straight round bar between two points. */
function Rod({ from, to, radius, material }: { from: [number, number, number], to: [number, number, number], radius: number, material: THREE.Material })
{
    const { position, quaternion, length } = useMemo(() =>
    {
        const a = new THREE.Vector3(...from)
        const b = new THREE.Vector3(...to)
        const direction = b.clone().sub(a)
        return {
            length: direction.length(),
            position: a.clone().add(b).multiplyScalar(0.5),
            quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()),
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [from.join(), to.join()])
    return (
        <mesh position={position} quaternion={quaternion} material={material} castShadow>
            <cylinderGeometry args={[radius, radius, length, 12]} />
        </mesh>
    )
}

function Bowl({ spec, materials, bowl, mound }: { spec: BowlSpec, materials: SetMaterials, bowl: THREE.BufferGeometry, mound: THREE.BufferGeometry })
{
    return (
        <group scale={spec.radius}>
            <mesh geometry={bowl} material={materials.steel} castShadow receiveShadow />
            <mesh geometry={mound} material={fillMaterial(materials, spec.fill)} receiveShadow />
        </group>
    )
}

/** Wall tiles drawn on a canvas, so the grid costs no extra geometry. */
function useTileTexture()
{
    return useMemo(() =>
    {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 512
        const context = canvas.getContext('2d')!
        context.fillStyle = palette.cream200
        context.fillRect(0, 0, 512, 512)
        context.strokeStyle = palette.cream400
        context.lineWidth = 5
        const step = 128
        for (let i = 0; i <= 512; i += step)
        {
            context.beginPath()
            context.moveTo(i, 0)
            context.lineTo(i, 512)
            context.moveTo(0, i)
            context.lineTo(512, i)
            context.stroke()
        }
        const texture = new THREE.CanvasTexture(canvas)
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        return texture
    }, [])
}

/** The poster on the wall: the brand's shades pattern on Tikka Red. */
function usePosterTexture()
{
    return useMemo(() =>
    {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 640
        const context = canvas.getContext('2d')!
        context.fillStyle = palette.red
        context.fillRect(0, 0, 512, 640)
        const shades = (x: number, y: number, s: number) =>
        {
            context.fillStyle = palette.black
            context.beginPath()
            // bar across the top, two lenses under it
            context.roundRect(x - 52 * s, y - 16 * s, 104 * s, 10 * s, 4 * s)
            context.fill()
            for (const side of [-1, 1])
            {
                context.beginPath()
                context.moveTo(x + side * 6 * s, y - 8 * s)
                context.lineTo(x + side * 50 * s, y - 8 * s)
                context.quadraticCurveTo(x + side * 50 * s, y + 20 * s, x + side * 28 * s, y + 20 * s)
                context.quadraticCurveTo(x + side * 8 * s, y + 20 * s, x + side * 6 * s, y - 8 * s)
                context.fill()
            }
        }
        for (let row = 0; row < 7; row++)
        {
            for (let column = -1; column < 4; column++)
                shades(90 + column * 150 + (row % 2) * 75, 70 + row * 86, 1.05)
        }
        context.strokeStyle = palette.cream
        context.lineWidth = 18
        context.strokeRect(9, 9, 494, 622)
        const texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        return texture
    }, [])
}

/** Hour and minute in Delhi, as fractions of a full turn. */
function delhiTime(): { hour: number, minute: number }
{
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date())
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 10)
    const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 10)
    return { hour: ((hour % 12) + minute / 60) / 12, minute: minute / 60 }
}

function WallClock({ materials, fixedTime }: { materials: SetMaterials, fixedTime: boolean })
{
    const hourHand = useRef<THREE.Group>(null!)
    const minuteHand = useRef<THREE.Group>(null!)
    useEffect(() =>
    {
        const set = () =>
        {
            // ten past ten for the pre-rendered loop, the real time in Delhi otherwise
            const time = fixedTime ? { hour: (10 + 10 / 60) / 12, minute: 10 / 60 } : delhiTime()
            hourHand.current.rotation.z = -time.hour * Math.PI * 2
            minuteHand.current.rotation.z = -time.minute * Math.PI * 2
        }
        set()
        if (fixedTime)
            return
        const id = window.setInterval(set, 20000)
        return () => window.clearInterval(id)
    }, [fixedTime])
    return (
        <group>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.red} castShadow>
                <cylinderGeometry args={[0.46, 0.46, 0.09, 48]} />
            </mesh>
            <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={materials.paper}>
                <cylinderGeometry args={[0.39, 0.39, 0.02, 48]} />
            </mesh>
            {Array.from({ length: 12 }, (_, i) => (
                <mesh key={i} position={[Math.sin((i / 12) * Math.PI * 2) * 0.32, Math.cos((i / 12) * Math.PI * 2) * 0.32, 0.065]} material={materials.black}>
                    <sphereGeometry args={[i % 3 === 0 ? 0.024 : 0.013, 10, 8]} />
                </mesh>
            ))}
            <group ref={hourHand} position={[0, 0, 0.07]}>
                <mesh position={[0, 0.09, 0]} material={materials.black}>
                    <boxGeometry args={[0.045, 0.2, 0.012]} />
                </mesh>
            </group>
            <group ref={minuteHand} position={[0, 0, 0.082]}>
                <mesh position={[0, 0.14, 0]} material={materials.black}>
                    <boxGeometry args={[0.03, 0.3, 0.012]} />
                </mesh>
            </group>
            <mesh position={[0, 0, 0.09]} material={materials.red}>
                <sphereGeometry args={[0.03, 12, 10]} />
            </mesh>
        </group>
    )
}

function Skewer({ materials, ...props }: { materials: SetMaterials } & Record<string, unknown>)
{
    return (
        <group {...props}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.steelSoft} castShadow>
                <cylinderGeometry args={[0.014, 0.014, 1.5, 8]} />
            </mesh>
            <mesh position={[0.78, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.steelSoft}>
                <torusGeometry args={[0.045, 0.012, 8, 16]} />
            </mesh>
            {[-0.42, -0.21, 0, 0.21, 0.42].map((x, i) => (
                <RoundedBox key={i} args={[0.17, 0.15, 0.17]} radius={0.045} smoothness={3} position={[x, 0, 0]} rotation={[i * 0.6, i * 0.4, 0]} material={i % 2 ? materials.tandoor : materials.masala} castShadow />
            ))}
        </group>
    )
}

interface SpiceSetProps
{
    clock: SettleClock
    /** true for the pre-rendered loop: the wall clock shows a fixed time */
    fixedTime?: boolean
}

export function SpiceSet({ clock, fixedTime = false }: SpiceSetProps)
{
    const materials = useMemo(() => createMaterials(), [])
    const tiles = useTileTexture()
    const poster = usePosterTexture()

    const geometry = useMemo(() => ({
        bowl: shapes.bowlGeometry(),
        mound: shapes.moundGeometry(),
        tin: shapes.tinGeometry(TIN.radius, TIN.height),
        lid: shapes.lidGeometry(TIN.radius + 0.02),
        knob: shapes.knobGeometry(),
        mortar: shapes.mortarGeometry(),
        pestle: shapes.pestleGeometry(),
        garlic: shapes.garlicGeometry(),
        clove: shapes.cloveGeometry(),
        chilli: shapes.chilliGeometry(),
        plate: shapes.plateGeometry(),
        tumbler: shapes.tumblerGeometry(),
        jar: shapes.jarGeometry(),
        ladle: shapes.ladleGeometry(),
    }), [])

    const wallMaterial = useMemo(() =>
    {
        const material = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.9, metalness: 0 })
        tiles.repeat.set(0.5, 0.5)
        return material
    }, [tiles])
    const sideWallMaterial = useMemo(() =>
    {
        const map = tiles.clone()
        map.repeat.set(0.5, 0.5)
        map.needsUpdate = true
        return new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0 })
    }, [tiles])
    const checkMaterial = useMemo(() =>
    {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 64
        const context = canvas.getContext('2d')!
        context.fillStyle = palette.cream50
        context.fillRect(0, 0, 64, 64)
        context.fillStyle = palette.red
        context.fillRect(0, 0, 32, 32)
        context.fillRect(32, 32, 32, 32)
        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        map.wrapS = map.wrapT = THREE.RepeatWrapping
        map.repeat.set(26, 1)
        map.magFilter = THREE.LinearFilter
        map.anisotropy = 8
        return new THREE.MeshStandardMaterial({ map, roughness: 0.85 })
    }, [])
    const posterMaterial = useMemo(() => new THREE.MeshStandardMaterial({ map: poster, roughness: 0.95 }), [poster])

    const tinBowls = useMemo(() =>
    {
        const ring = 0.81
        const radius = 0.35
        return TIN_FILLS.map((fill, i): BowlSpec =>
        {
            if (i === 0)
                return { x: 0, z: 0, radius, fill }
            const angle = ((i - 1) / 6) * Math.PI * 2 + 0.3
            return { x: Math.cos(angle) * ring, z: Math.sin(angle) * ring, radius, fill }
        })
    }, [])

    const { halfWidth, halfDepth, thickness, baseHeight } = COUNTER

    return (
        <group>
            {/* Counter: a red slab on a cream base with drawers */}
            <Pop order={0} clock={clock}>
                <RoundedBox args={[halfWidth * 2, thickness, halfDepth * 2]} radius={0.12} smoothness={4} position={[0, -thickness / 2, 0]} material={materials.counterTop} receiveShadow castShadow />
                <RoundedBox args={[halfWidth * 2 - 0.5, baseHeight, halfDepth * 2 - 0.5]} radius={0.1} smoothness={3} position={[0, -thickness - baseHeight / 2, -0.05]} material={materials.counterBase} receiveShadow castShadow />
                {[-3.09, -1.03, 1.03, 3.09].map((x, i) => (
                    <group key={i} position={[x, -thickness - baseHeight / 2, halfDepth - 0.28]}>
                        <RoundedBox args={[1.9, baseHeight - 0.26, 0.08]} radius={0.035} smoothness={2} material={materials.drawer} receiveShadow />
                        <mesh position={[0, 0.2, 0.09]} rotation={[0, 0, Math.PI / 2]} material={materials.steelSoft}>
                            <capsuleGeometry args={[0.035, 0.42, 6, 12]} />
                        </mesh>
                    </group>
                ))}
            </Pop>

            {/* Back wall and the short side wall, tiled */}
            <Pop order={1} clock={clock}>
                <RoundedBox args={[halfWidth * 2 + 0.3, WALL_HEIGHT + thickness + baseHeight, 0.28]} radius={0.1} smoothness={3} position={[0, (WALL_HEIGHT - thickness - baseHeight) / 2, WALL_Z]} material={wallMaterial} receiveShadow castShadow />
                <RoundedBox args={[0.28, WALL_HEIGHT + thickness + baseHeight, 2.5]} radius={0.1} smoothness={3} position={[-halfWidth - 0.01, (WALL_HEIGHT - thickness - baseHeight) / 2, WALL_Z + 1.25]} material={sideWallMaterial} receiveShadow castShadow />
            </Pop>

            {/* A checked row of tiles where the wall meets the counter */}
            <Pop order={1} clock={clock} position={[0, 0.17, WALL_Z + 0.146]}>
                <mesh material={checkMaterial} receiveShadow>
                    <planeGeometry args={[halfWidth * 2 - 0.1, 0.34]} />
                </mesh>
            </Pop>

            {/* On the wall: shelf with jars, poster, notes, clock, utensil rail */}
            <Pop order={3} clock={clock} position={[-0.55, 1.66, WALL_Z + 0.16]}>
                <mesh material={posterMaterial} castShadow>
                    <boxGeometry args={[1.25, 1.56, 0.03]} />
                </mesh>
            </Pop>
            <Pop order={4} clock={clock} position={[0.85, 2.08, WALL_Z + 0.17]}>
                <WallClock materials={materials} fixedTime={fixedTime} />
            </Pop>
            <Pop order={5} clock={clock} position={[0.55, 1.2, WALL_Z + 0.155]}>
                <mesh rotation={[0, 0, 0.08]} material={materials.ghee}>
                    <boxGeometry args={[0.36, 0.36, 0.012]} />
                </mesh>
                <mesh position={[0.42, 0.1, 0]} rotation={[0, 0, -0.1]} material={materials.lassi}>
                    <boxGeometry args={[0.36, 0.36, 0.012]} />
                </mesh>
                <mesh position={[0.2, -0.36, 0]} rotation={[0, 0, 0.04]} material={materials.paper}>
                    <boxGeometry args={[0.36, 0.36, 0.012]} />
                </mesh>
            </Pop>
            <Pop order={6} clock={clock} position={[2.75, 1.62, WALL_Z + 0.42]}>
                <RoundedBox args={[1.7, 0.09, 0.55]} radius={0.035} smoothness={2} material={materials.wood} castShadow receiveShadow />
                {[
                    { x: -0.52, fill: materials.ghee },
                    { x: 0, fill: materials.tandoor },
                    { x: 0.52, fill: materials.chutney },
                ].map((jar, i) => (
                    <group key={i} position={[jar.x, 0.045, 0]}>
                        <mesh geometry={geometry.jar} material={jar.fill} castShadow />
                        <mesh position={[0, 0.52, 0]} material={materials.red} castShadow>
                            <cylinderGeometry args={[0.185, 0.185, 0.1, 28]} />
                        </mesh>
                    </group>
                ))}
            </Pop>
            <Pop order={7} clock={clock} position={[-COUNTER.halfWidth + 0.24, 1.95, WALL_Z + 1.35]} rotation={[0, Math.PI / 2, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} material={materials.steelSoft} castShadow>
                    <capsuleGeometry args={[0.03, 1.0, 6, 12]} />
                </mesh>
                {/* ladle */}
                <group position={[-0.3, -0.03, 0.05]}>
                    <mesh position={[0, -0.42, 0]} material={materials.steel} castShadow>
                        <capsuleGeometry args={[0.022, 0.78, 6, 10]} />
                    </mesh>
                    <mesh geometry={geometry.ladle} position={[0, -0.98, 0.1]} rotation={[Math.PI / 2 - 0.3, 0, 0]} scale={0.17} material={materials.steel} castShadow />
                </group>
                {/* flat spatula */}
                <group position={[0.3, -0.03, 0.05]}>
                    <mesh position={[0, -0.36, 0]} material={materials.wood} castShadow>
                        <capsuleGeometry args={[0.026, 0.62, 6, 10]} />
                    </mesh>
                    <RoundedBox args={[0.24, 0.34, 0.025]} radius={0.01} smoothness={2} position={[0, -0.86, 0]} material={materials.steel} castShadow />
                </group>
            </Pop>

            {/* The big masala tin with its seven bowls */}
            <Pop order={2} clock={clock} position={[TIN.x, 0, TIN.z]}>
                <mesh geometry={geometry.tin} material={materials.steel} castShadow receiveShadow />
                {tinBowls.map((spec, i) => (
                    <group key={i} position={[spec.x, 0.1, spec.z]}>
                        <Bowl spec={spec} materials={materials} bowl={geometry.bowl} mound={geometry.mound} />
                    </group>
                ))}
                {/* the little spoon that lives in the tin */}
                <group position={[0.1, 0.46, 0.05]} rotation={[0, 0.7, -0.5]}>
                    <mesh rotation={[0, 0, Math.PI / 2]} position={[0.3, 0, 0]} material={materials.steelSoft} castShadow>
                        <capsuleGeometry args={[0.018, 0.56, 6, 10]} />
                    </mesh>
                    <mesh scale={[1.3, 0.3, 0.9]} material={materials.steelSoft} castShadow>
                        <sphereGeometry args={[0.09, 16, 12]} />
                    </mesh>
                </group>
            </Pop>

            {/* The tin's lid, leaning on the back wall */}
            <Pop order={4} clock={clock} position={[-2.75, 1.3, WALL_Z + 0.44]}>
                <group rotation={[Math.PI / 2 - 0.2, 0, 0]}>
                    <mesh geometry={geometry.lid} material={materials.steel} castShadow receiveShadow />
                    <mesh geometry={geometry.knob} position={[0, 0.07, 0]} material={materials.black} castShadow />
                </group>
            </Pop>

            {/* Loose bowls */}
            {BOWLS.map((spec, i) => (
                <Pop key={i} order={5 + i} clock={clock} position={[spec.x, 0, spec.z]}>
                    <Bowl spec={spec} materials={materials} bowl={geometry.bowl} mound={geometry.mound} />
                </Pop>
            ))}

            {/* Spilt spice by the ghee bowl, and the prints of whoever walked through it */}
            <Pop order={0} clock={clock}>
                {[[2.98, 0.62, 0.27], [2.76, 0.78, 0.15], [3.2, 0.92, 0.1], [2.6, 0.6, 0.06]].map(([x, z, r], i) => (
                    <mesh key={i} position={[x, 0, z]} scale={[r, r * 0.22, r * 0.82]} rotation={[0, i, 0]} material={materials.ghee} receiveShadow>
                        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    </mesh>
                ))}
                {FOOTPRINTS.map(([x, z, heading, strength], i) => (
                    <group key={i} position={[x, 0.004, z]} rotation={[0, heading, 0]} scale={strength * 1.45}>
                        {[-0.6, 0, 0.6].map((spread) => (
                            <mesh key={spread} position={[Math.sin(spread) * 0.12, 0, Math.cos(spread) * 0.12]} rotation={[0, spread, 0]} scale={[0.044, 0.006, 0.1]} material={materials.ghee}>
                                <sphereGeometry args={[1, 12, 8]} />
                            </mesh>
                        ))}
                        <mesh scale={[0.06, 0.006, 0.06]} material={materials.ghee}>
                            <sphereGeometry args={[1, 12, 8]} />
                        </mesh>
                    </group>
                ))}
            </Pop>

            {/* Two glasses of cutting chai */}
            {[[-3.32, 1.42], [-3.02, 1.12]].map(([x, z], i) => (
                <Pop key={i} order={8 + i} clock={clock} position={[x, 0, z]}>
                    <mesh position={[0, 0.17, 0]} material={materials.masala} castShadow receiveShadow>
                        <cylinderGeometry args={[0.135, 0.1, 0.3, 24]} />
                    </mesh>
                    <mesh position={[0, 0.322, 0]} material={materials.woodLight}>
                        <cylinderGeometry args={[0.128, 0.128, 0.012, 24]} />
                    </mesh>
                    <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.steelSoft}>
                        <torusGeometry args={[0.142, 0.012, 8, 32]} />
                    </mesh>
                    <mesh position={[0, 0.03, 0]} material={materials.steelSoft} castShadow>
                        <cylinderGeometry args={[0.112, 0.112, 0.06, 24]} />
                    </mesh>
                </Pop>
            ))}

            {/* The studio camera, put down between shots */}
            <Pop order={10} clock={clock} position={[4.02, 0, 2.1]} rotation={[0, 0.2, 0]}>
                <RoundedBox args={[0.66, 0.42, 0.26]} radius={0.06} smoothness={4} position={[0, 0.21, 0]} material={materials.black} castShadow receiveShadow />
                <RoundedBox args={[0.24, 0.12, 0.2]} radius={0.04} smoothness={3} position={[0, 0.45, 0]} material={materials.black} castShadow />
                <RoundedBox args={[0.67, 0.14, 0.265]} radius={0.03} smoothness={3} position={[0, 0.15, 0]} material={materials.redDeep} />
                <mesh position={[0, 0.21, 0.2]} rotation={[Math.PI / 2, 0, 0]} material={materials.screen} castShadow>
                    <cylinderGeometry args={[0.165, 0.175, 0.2, 32]} />
                </mesh>
                <mesh position={[0, 0.21, 0.302]} rotation={[Math.PI / 2, 0, 0]} material={materials.steelSoft}>
                    <torusGeometry args={[0.135, 0.018, 10, 32]} />
                </mesh>
                <mesh position={[0.22, 0.44, 0]} material={materials.ghee} castShadow>
                    <cylinderGeometry args={[0.045, 0.045, 0.05, 20]} />
                </mesh>
            </Pop>

            {/* Mortar and pestle */}
            <Pop order={6} clock={clock} position={[MORTAR.x, 0, MORTAR.z]}>
                <mesh geometry={geometry.mortar} scale={MORTAR.radius} material={materials.stone} castShadow receiveShadow />
                <mesh geometry={geometry.pestle} position={[0.05, 0.2, 0]} rotation={[0.2, 0, -0.52]} scale={0.85} material={materials.stone} castShadow />
            </Pop>

            {/* Rolling pin */}
            <Pop order={7} clock={clock} position={[1.75, 0.1, 2.3]} rotation={[0, 1.45, 0]} scale={0.72}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.wood} castShadow receiveShadow>
                    <capsuleGeometry args={[0.13, 0.9, 8, 20]} />
                </mesh>
                {[-1, 1].map((side) => (
                    <mesh key={side} position={[0, 0, side * 0.72]} rotation={[Math.PI / 2, 0, 0]} material={materials.woodLight} castShadow>
                        <capsuleGeometry args={[0.05, 0.22, 6, 12]} />
                    </mesh>
                ))}
            </Pop>

            {/* Garlic: one bulb, one on its side, a few loose cloves */}
            <Pop order={8} clock={clock} position={[GARLIC.x, 0, GARLIC.z]}>
                <mesh geometry={geometry.garlic} scale={1.25} material={materials.cream} castShadow receiveShadow />
                <mesh geometry={geometry.garlic} position={[0.42, 0.17, -0.2]} rotation={[0, 0.5, 1.35]} scale={1.05} material={materials.cream} castShadow receiveShadow />
                {[[-0.32, 0.1, 0.3], [0.2, 0.3, 1.2], [-0.12, 0.42, 2.4]].map(([x, z, turn], i) => (
                    <mesh key={i} geometry={geometry.clove} position={[x, 0.045, z]} rotation={[Math.PI / 2, 0, turn]} material={materials.cream} castShadow />
                ))}
            </Pop>

            {/* Chillies */}
            <Pop order={9} clock={clock}>
                <mesh geometry={geometry.chilli} position={[-3.35, 0, 2.0]} rotation={[0, 0.5, 0]} material={materials.red} castShadow />
                <mesh geometry={geometry.chilli} position={[-3.05, 0, 2.2]} rotation={[0, -0.3, 0]} material={materials.redDeep} castShadow />
                <mesh geometry={geometry.chilli} position={[3.98, 0, 1.0]} rotation={[0, 2.6, 0]} material={materials.chutney} castShadow />
                <mesh geometry={geometry.chilli} position={[-0.95, 0, 2.5]} rotation={[0, 2.9, 0]} material={materials.red} castShadow />
            </Pop>

            {/* Steel plate with two skewers, a lemon wedge and onion rings */}
            <Pop order={10} clock={clock} position={[PLATE.x, 0, PLATE.z]}>
                <mesh geometry={geometry.plate} scale={[PLATE.radius, PLATE.radius, PLATE.radius]} material={materials.steel} castShadow receiveShadow />
                <Skewer materials={materials} position={[-0.02, 0.13, -0.16]} rotation={[0, 0.28, 0]} scale={0.82} />
                <Skewer materials={materials} position={[0.05, 0.13, 0.14]} rotation={[0, 0.12, 0]} scale={0.82} />
                <mesh position={[-0.32, 0.075, 0.42]} rotation={[Math.PI / 2, 0, 0.3]} material={materials.lassi} castShadow>
                    <torusGeometry args={[0.11, 0.022, 8, 24]} />
                </mesh>
                <mesh position={[-0.2, 0.085, 0.47]} rotation={[Math.PI / 2 - 0.2, 0, 0.3]} material={materials.lassi} castShadow>
                    <torusGeometry args={[0.08, 0.02, 8, 24]} />
                </mesh>
                <mesh position={[0.36, 0.1, 0.42]} rotation={[0, 0.6, Math.PI / 2]} scale={[1, 1, 0.7]} material={materials.ghee} castShadow>
                    <sphereGeometry args={[0.12, 16, 12, 0, Math.PI]} />
                </mesh>
            </Pop>

            {/* Steel tumblers */}
            <Pop order={11} clock={clock} position={[-4.0, 0, 1.25]}>
                <mesh geometry={geometry.tumbler} material={materials.steel} castShadow receiveShadow />
                <mesh geometry={geometry.tumbler} position={[0.1, 0, 0.36]} material={materials.steel} castShadow receiveShadow />
            </Pop>

            {/* Phone on a tripod with a ring light, filming the tin */}
            <Pop order={12} clock={clock} position={[TRIPOD.x, 0, TRIPOD.z]} rotation={[0, -0.72, 0]}>
                {[0.5, 2.6, 4.7].map((angle) => (
                    <Rod key={angle} from={[Math.cos(angle) * 0.42, 0.02, Math.sin(angle) * 0.42]} to={[0, 0.82, 0]} radius={0.03} material={materials.black} />
                ))}
                <Rod from={[0, 0.78, 0]} to={[0, 1.5, 0]} radius={0.036} material={materials.black} />
                <group position={[0, 1.92, 0.02]} rotation={[0.16, 0, 0]}>
                    <mesh material={materials.black} position={[0, 0, -0.035]} castShadow>
                        <torusGeometry args={[0.48, 0.075, 14, 56]} />
                    </mesh>
                    <mesh material={materials.glow} position={[0, 0, 0.012]} scale={[1, 1, 0.55]}>
                        <torusGeometry args={[0.48, 0.066, 14, 56]} />
                    </mesh>
                    <RoundedBox args={[0.34, 0.66, 0.05]} radius={0.024} smoothness={3} position={[0, 0, 0.03]} material={materials.redDeep} castShadow />
                    {[0.2, 0.08].map((y) => (
                        <mesh key={y} position={[-0.08, y, 0.06]} rotation={[Math.PI / 2, 0, 0]} material={materials.black}>
                            <cylinderGeometry args={[0.042, 0.042, 0.02, 20]} />
                        </mesh>
                    ))}
                </group>
            </Pop>

            {/* Lemon and chillies on a thread, hung from the shelf as Delhi shops do */}
            <Pop order={14} clock={clock} position={[3.86, 1.56, WALL_Z + 0.46]}>
                <Rod from={[0, 0, 0]} to={[0, -0.86, 0]} radius={0.009} material={materials.black} />
                {[-0.16, -0.27, -0.38, -0.49].map((y, i) => (
                    <mesh key={y} geometry={geometry.chilli} position={[0, y, 0]} rotation={[0, i * 2.2, 0.35]} scale={0.5} material={materials.chutney} castShadow />
                ))}
                <mesh position={[0, -0.7, 0]} scale={[1, 1.2, 1]} material={materials.ghee} castShadow>
                    <sphereGeometry args={[0.12, 20, 16]} />
                </mesh>
            </Pop>

            {/* Clapperboard leaning on the back wall */}
            <Pop order={13} clock={clock} position={[2.05, 0, WALL_Z + 0.42]} rotation={[-0.2, 0.1, 0]}>
                <RoundedBox args={[1.1, 0.78, 0.06]} radius={0.02} smoothness={2} position={[0, 0.4, 0]} material={materials.black} castShadow />
                <group position={[-0.55, 0.84, 0]} rotation={[0, 0, 0.2]}>
                    <RoundedBox args={[1.1, 0.15, 0.065]} radius={0.02} smoothness={2} position={[0.55, 0.06, 0]} material={materials.black} castShadow />
                    {[0.14, 0.42, 0.7, 0.98].map((x) => (
                        <mesh key={x} position={[x, 0.06, 0.034]} rotation={[0, 0, -0.5]} material={materials.paper}>
                            <planeGeometry args={[0.1, 0.19]} />
                        </mesh>
                    ))}
                </group>
                {[0.56, 0.38, 0.2].map((y) => (
                    <mesh key={y} position={[0, y, 0.032]} material={materials.paper}>
                        <planeGeometry args={[0.92, 0.015]} />
                    </mesh>
                ))}
            </Pop>
        </group>
    )
}

/** Soft shadow under the whole counter, so it floats on the backdrop with no floor line. */
export function FloorShadow()
{
    const texture = useMemo(() =>
    {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const context = canvas.getContext('2d')!
        const gradient = context.createRadialGradient(128, 128, 10, 128, 128, 128)
        const shade = new THREE.Color(spices.masala.hex)
        const rgb = `${Math.round(shade.r * 255)}, ${Math.round(shade.g * 255)}, ${Math.round(shade.b * 255)}`
        gradient.addColorStop(0, `rgba(${rgb}, 0.34)`)
        gradient.addColorStop(0.55, `rgba(${rgb}, 0.16)`)
        gradient.addColorStop(1, `rgba(${rgb}, 0)`)
        context.fillStyle = gradient
        context.fillRect(0, 0, 256, 256)
        const map = new THREE.CanvasTexture(canvas)
        map.colorSpace = THREE.SRGBColorSpace
        return map
    }, [])
    return (
        <mesh position={[0, -COUNTER.thickness - COUNTER.baseHeight - 0.02, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[14.5, 9]} />
            <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
        </mesh>
    )
}
