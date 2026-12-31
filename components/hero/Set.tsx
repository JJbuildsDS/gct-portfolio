'use client'

// The studio table and everything on and around it. Every prop is built from
// rounded primitives in code, so the set adds nothing to the download beyond
// two small brand images. Shapes are chunky and matte, lit like a product shot.
import { RoundedBox, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { asset } from '@/lib/asset'
import { brand, scene } from '@/lib/brandbook'
import { TABLE_Y } from '@/lib/roam'
import { calendarScreen, clapperStripes, clockFace, curtainPoster, matte, shadesPoster, steel } from './materials'

type V3 = [number, number, number]
const T = TABLE_Y

/** Props land with a small overshoot when the scene first appears. */
function Drop({ i, settle, children, position, rotation }: { i: number; settle: boolean; children: ReactNode; position?: V3; rotation?: V3 }) {
    const ref = useRef<THREE.Group>(null)
    const start = useRef<number | null>(null)
    const done = useRef(!settle)
    useFrame(({ clock }) => {
        const g = ref.current
        if (!g || done.current) return
        if (start.current === null) start.current = clock.elapsedTime
        const t = (clock.elapsedTime - start.current - 0.15 - i * 0.04) / 0.6
        if (t <= 0) {
            g.scale.setScalar(0.001)
            return
        }
        const p = Math.min(1, t)
        const c1 = 1.56
        const eased = 1 + (c1 + 1) * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2)
        g.scale.setScalar(Math.max(0.001, eased))
        if (p >= 1) done.current = true
    })
    return (
        <group position={position} rotation={rotation}>
            <group ref={ref} scale={settle ? 0.001 : 1}>
                {children}
            </group>
        </group>
    )
}

function Box({ size, position, rotation, color, radius = 0.02, material }: { size: V3; position?: V3; rotation?: V3; color?: string; radius?: number; material?: THREE.Material }) {
    return (
        <RoundedBox args={size} radius={Math.min(radius, Math.min(...size) / 2 - 0.001)} smoothness={3} position={position} rotation={rotation} castShadow receiveShadow material={material ?? matte(color ?? brand.cream)} />
    )
}

function Cyl({ r, r2, h, position, rotation, color, material, seg = 28 }: { r: number; r2?: number; h: number; position?: V3; rotation?: V3; color?: string; material?: THREE.Material; seg?: number }) {
    return (
        <mesh position={position} rotation={rotation} castShadow receiveShadow material={material ?? matte(color ?? brand.cream)}>
            <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
        </mesh>
    )
}

function Ball({ r, position, scale, color, material }: { r: number; position?: V3; scale?: V3; color?: string; material?: THREE.Material }) {
    return (
        <mesh position={position} scale={scale} castShadow receiveShadow material={material ?? matte(color ?? brand.cream)}>
            <sphereGeometry args={[r, 24, 18]} />
        </mesh>
    )
}

function Flat({ size, position, rotation, map, color }: { size: [number, number]; position?: V3; rotation?: V3; map?: THREE.Texture; color?: string }) {
    return (
        <mesh position={position} rotation={rotation}>
            <planeGeometry args={size} />
            <meshBasicMaterial map={map} color={map ? undefined : color} toneMapped={false} transparent={!!map} />
        </mesh>
    )
}

function Table() {
    const legs: V3[] = [
        [-1.52, 0.37, -0.45],
        [1.52, 0.37, -0.45],
        [-1.52, 0.37, 0.45],
        [1.52, 0.37, 0.45],
    ]
    return (
        <group>
            <Box size={[3.4, 0.09, 1.2]} position={[0, T - 0.045, 0]} color={scene.wood} radius={0.04} />
            <Box size={[3.16, 0.1, 0.06]} position={[0, T - 0.14, -0.45]} color={brand.black} />
            <Box size={[3.16, 0.1, 0.06]} position={[0, T - 0.14, 0.45]} color={brand.black} />
            {legs.map((p, i) => (
                <Box key={i} size={[0.13, 0.74, 0.13]} position={p} color={brand.black} radius={0.04} />
            ))}
            <Box size={[0.07, 0.07, 0.9]} position={[-1.52, 0.2, 0]} color={brand.black} />
            <Box size={[0.07, 0.07, 0.9]} position={[1.52, 0.2, 0]} color={brand.black} />
        </group>
    )
}

function Lamp() {
    return (
        <group>
            <Cyl r={0.11} h={0.035} position={[0, 0.018, 0]} color={brand.black} />
            <Cyl r={0.016} h={0.5} position={[0.09, 0.26, 0]} rotation={[0, 0, -0.36]} color={brand.black} />
            <Ball r={0.03} position={[0.18, 0.5, 0]} color={brand.black} />
            <Cyl r={0.016} h={0.34} position={[0.31, 0.56, 0]} rotation={[0, 0, -1.15]} color={brand.black} />
            <group position={[0.47, 0.6, 0]} rotation={[0, 0, 0.5]}>
                <Cyl r={0.05} r2={0.13} h={0.17} color={brand.red} />
                <mesh position={[0, -0.086, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.12, 24]} />
                    <meshBasicMaterial color={brand.cream50} toneMapped={false} />
                </mesh>
            </group>
        </group>
    )
}

function Laptop({ mark }: { mark: THREE.Texture }) {
    return (
        <group>
            <Box size={[0.46, 0.026, 0.31]} position={[0, 0.013, 0]} color={brand.grey800} radius={0.012} />
            <Box size={[0.38, 0.004, 0.13]} position={[0, 0.028, -0.05]} color={brand.black} radius={0.001} />
            <Box size={[0.14, 0.004, 0.08]} position={[0, 0.028, 0.09]} color={brand.grey600} radius={0.001} />
            <group position={[0, 0.026, -0.15]} rotation={[-0.3, 0, 0]}>
                <Box size={[0.46, 0.31, 0.018]} position={[0, 0.155, 0]} color={brand.grey800} radius={0.008} />
                <Flat size={[0.42, 0.27]} position={[0, 0.158, 0.0095]} color={brand.red} />
                <Flat size={[0.2, 0.2]} position={[0, 0.158, 0.0105]} map={mark} />
            </group>
        </group>
    )
}

function Books() {
    return (
        <group>
            <Box size={[0.36, 0.06, 0.26]} position={[0, 0.03, 0]} rotation={[0, 0.12, 0]} color={brand.red} radius={0.012} />
            <Box size={[0.32, 0.05, 0.24]} position={[0.01, 0.085, 0]} rotation={[0, -0.2, 0]} color={brand.cream} radius={0.012} />
            <Box size={[0.29, 0.055, 0.21]} position={[-0.01, 0.138, 0.01]} rotation={[0, 0.3, 0]} color={brand.black} radius={0.012} />
            <group position={[0.02, 0.166, 0.01]}>
                <Kulhad />
            </group>
        </group>
    )
}

/** A clay tea cup. */
function Kulhad() {
    return (
        <group>
            <Cyl r={0.05} r2={0.034} h={0.085} position={[0, 0.043, 0]} color={scene.clay} />
            <Cyl r={0.043} h={0.004} position={[0, 0.083, 0]} color={brand.masala} />
        </group>
    )
}

function Plate() {
    const pieces: [number, number, number][] = [
        [-0.085, -0.02, 0.2],
        [-0.02, 0.03, 0.9],
        [0.05, -0.03, 1.7],
        [-0.04, -0.085, 0.5],
        [0.03, 0.09, 1.2],
        [0.1, 0.04, 2.3],
    ]
    return (
        <group>
            <Cyl r={0.21} r2={0.17} h={0.022} position={[0, 0.011, 0]} material={steel()} seg={40} />
            <mesh position={[0, 0.024, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={steel()}>
                <torusGeometry args={[0.205, 0.012, 10, 44]} />
            </mesh>
            {pieces.map(([x, z, r], i) => (
                <group key={i} position={[x - 0.03, 0.05, z]} rotation={[0.2 * Math.sin(i), r, 0.15 * Math.cos(i)]}>
                    <Box size={[0.07, 0.055, 0.065]} color={scene.tikka} radius={0.018} />
                    <Box size={[0.05, 0.012, 0.02]} position={[0, 0.026, 0.012]} color={scene.char} radius={0.005} />
                </group>
            ))}
            <group position={[0.11, 0.022, -0.09]}>
                <Cyl r={0.052} r2={0.04} h={0.04} position={[0, 0.02, 0]} material={steel()} />
                <Cyl r={0.045} h={0.004} position={[0, 0.039, 0]} color={scene.leaf} />
            </group>
            {[0, 1, 2].map((i) => (
                <mesh key={i} position={[-0.11 + i * 0.022, 0.03 + i * 0.006, 0.1 - i * 0.012]} rotation={[Math.PI / 2 - 0.25, 0.2 * i, 0]} castShadow material={matte(brand.red100)}>
                    <torusGeometry args={[0.034, 0.007, 8, 24]} />
                </mesh>
            ))}
            <Ball r={0.034} position={[0.1, 0.04, 0.1]} scale={[1, 0.55, 0.6]} color={brand.ghee} />
        </group>
    )
}

/** A round steel spice tin with seven small bowls. */
function SpiceTin() {
    const powders = [brand.red, brand.ghee, brand.tandoor, brand.masala, scene.leaf, brand.cream200, scene.char]
    return (
        <group>
            <Cyl r={0.185} h={0.07} position={[0, 0.035, 0]} material={steel()} seg={40} />
            <Cyl r={0.172} h={0.004} position={[0, 0.062, 0]} color={scene.steelDark} seg={40} />
            {powders.map((color, i) => {
                const a = (i / 6) * Math.PI * 2
                const p: V3 = i === 6 ? [0, 0.066, 0] : [Math.cos(a) * 0.112, 0.066, Math.sin(a) * 0.112]
                return (
                    <group key={i} position={p}>
                        <Cyl r={0.05} r2={0.042} h={0.03} material={steel()} seg={20} />
                        <Ball r={0.042} position={[0, 0.012, 0]} scale={[1, 0.42, 1]} color={color} />
                    </group>
                )
            })}
            <group position={[0.23, 0.11, -0.1]} rotation={[0, 0, -1.15]}>
                <Cyl r={0.19} h={0.02} material={steel()} seg={40} />
            </group>
        </group>
    )
}

function Kettle() {
    return (
        <group>
            <Cyl r={0.1} r2={0.125} h={0.17} position={[0, 0.085, 0]} material={steel()} />
            <Ball r={0.1} position={[0, 0.17, 0]} scale={[1, 0.5, 1]} material={steel()} />
            <Ball r={0.024} position={[0, 0.225, 0]} color={brand.black} />
            <Cyl r={0.018} r2={0.03} h={0.15} position={[0.15, 0.13, 0]} rotation={[0, 0, -0.75]} material={steel()} />
            <mesh position={[-0.12, 0.11, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={matte(brand.black)}>
                <torusGeometry args={[0.06, 0.013, 10, 24, Math.PI]} />
            </mesh>
        </group>
    )
}

/** A small glass of tea. */
function ChaiGlass() {
    return (
        <group>
            <Cyl r={0.034} r2={0.026} h={0.07} position={[0, 0.035, 0]} color={brand.masala} />
            <Cyl r={0.037} r2={0.034} h={0.012} position={[0, 0.076, 0]} color={brand.cream50} />
        </group>
    )
}

function Camera() {
    return (
        <group>
            <Box size={[0.2, 0.12, 0.09]} position={[0, 0.06, 0]} color={brand.black} radius={0.022} />
            <Box size={[0.07, 0.035, 0.07]} position={[0.02, 0.135, 0]} color={brand.black} radius={0.012} />
            <Cyl r={0.05} h={0.07} position={[0.015, 0.062, 0.075]} rotation={[Math.PI / 2, 0, 0]} color={brand.grey800} />
            <Cyl r={0.038} h={0.01} position={[0.015, 0.062, 0.112]} rotation={[Math.PI / 2, 0, 0]} color={scene.screen} />
            <Cyl r={0.014} h={0.012} position={[-0.07, 0.125, 0.01]} color={brand.red} />
        </group>
    )
}

function Clapper({ stripes }: { stripes: THREE.Texture }) {
    return (
        <group rotation={[-0.22, 0, 0]}>
            <Box size={[0.36, 0.24, 0.018]} position={[0, 0.12, 0]} color={brand.black} radius={0.008} />
            {[0.16, 0.1, 0.04].map((y) => (
                <Box key={y} size={[0.3, 0.006, 0.004]} position={[0, y, 0.011]} color={brand.cream} radius={0.001} />
            ))}
            <Flat size={[0.36, 0.05]} position={[0, 0.215, 0.0105]} map={stripes} />
            <group position={[-0.18, 0.25, 0]} rotation={[0, 0, 0.3]}>
                <Box size={[0.36, 0.05, 0.018]} position={[0.18, 0.025, 0]} color={brand.black} radius={0.008} />
                <Flat size={[0.36, 0.05]} position={[0.18, 0.025, 0.0105]} map={stripes} />
            </group>
        </group>
    )
}

function Monitor({ screen }: { screen: THREE.Texture }) {
    return (
        <group>
            <Cyl r={0.14} h={0.025} position={[0, 0.013, 0]} color={brand.cream300} />
            <Box size={[0.07, 0.16, 0.05]} position={[0, 0.1, -0.01]} color={brand.cream300} />
            <Box size={[0.62, 0.42, 0.07]} position={[0, 0.38, 0]} color={brand.cream50} radius={0.035} />
            <Flat size={[0.55, 0.345]} position={[0, 0.385, 0.0365]} map={screen} />
        </group>
    )
}

function Keyboard() {
    return (
        <group>
            <Box size={[0.44, 0.024, 0.15]} position={[0, 0.012, 0]} color={brand.cream50} radius={0.012} />
            {[0, 1, 2].map((row) => (
                <Box key={row} size={[0.4, 0.008, 0.032]} position={[0, 0.027, -0.045 + row * 0.044]} color={row === 2 ? brand.red : brand.cream300} radius={0.004} />
            ))}
        </group>
    )
}

function Plant() {
    const leaves: [number, number, number, number][] = [
        [0, 0.36, 0, 1.2],
        [0.09, 0.3, 0.03, 0.9],
        [-0.09, 0.31, -0.02, 0.95],
        [0.02, 0.29, 0.1, 0.8],
        [-0.02, 0.28, -0.1, 0.85],
    ]
    return (
        <group>
            <Cyl r={0.12} r2={0.09} h={0.17} position={[0, 0.085, 0]} color={brand.red} />
            <Cyl r={0.105} h={0.01} position={[0, 0.168, 0]} color={scene.char} />
            {leaves.map(([x, y, z, s], i) => (
                <Ball key={i} r={0.085} position={[x, y, z]} scale={[s, s * 1.15, s]} color={scene.leaf} />
            ))}
        </group>
    )
}

function PencilPot() {
    const pens: [number, number, string][] = [
        [-0.02, 0.1, brand.red],
        [0.02, -0.12, brand.black],
        [0, 0.02, brand.ghee],
    ]
    return (
        <group>
            <Cyl r={0.055} h={0.12} position={[0, 0.06, 0]} color={brand.cream50} />
            {pens.map(([x, lean, color], i) => (
                <Cyl key={i} r={0.009} h={0.2} position={[x, 0.15, (i - 1) * 0.018]} rotation={[0, 0, lean]} color={color} seg={10} />
            ))}
        </group>
    )
}

function Clock({ face }: { face: THREE.Texture }) {
    return (
        <group>
            <Box size={[0.26, 0.13, 0.09]} position={[0, 0.085, 0]} color={brand.red} radius={0.03} />
            <Flat size={[0.21, 0.09]} position={[0, 0.087, 0.0455]} map={face} />
            <Cyl r={0.012} h={0.03} position={[-0.08, 0.012, 0]} color={brand.black} seg={10} />
            <Cyl r={0.012} h={0.03} position={[0.08, 0.012, 0]} color={brand.black} seg={10} />
        </group>
    )
}

function Headphones() {
    return (
        <group>
            <mesh castShadow material={matte(brand.black)}>
                <torusGeometry args={[0.1, 0.014, 10, 28, Math.PI]} />
            </mesh>
            <Cyl r={0.045} h={0.04} position={[-0.1, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} color={brand.red} />
            <Cyl r={0.045} h={0.04} position={[0.1, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} color={brand.red} />
        </group>
    )
}

/** A freestanding board behind the table, pinned with brand graphics. */
function Pinboard({ rooster, shadesRed, shadesCream, curtain }: { rooster: THREE.Texture; shadesRed: THREE.Texture; shadesCream: THREE.Texture; curtain: THREE.Texture }) {
    const notes: [number, number, number, string][] = [
        [-0.32, 0.36, 0.1, brand.ghee],
        [-0.31, 0.19, -0.08, brand.red100],
        [0.7, 0.36, -0.06, brand.cream50],
        [0.71, 0.2, 0.08, brand.ghee],
        [-0.33, 0.02, 0.05, brand.cream50],
    ]
    return (
        <group>
            <Box size={[2.5, 1.18, 0.05]} position={[0, 1.24, 0]} color={brand.black} radius={0.03} />
            <Box size={[2.4, 1.08, 0.02]} position={[0, 1.24, 0.02]} color={brand.cream200} radius={0.012} />
            <Box size={[0.08, 0.66, 0.08]} position={[-0.9, 0.33, 0]} color={brand.black} radius={0.03} />
            <Box size={[0.08, 0.66, 0.08]} position={[0.9, 0.33, 0]} color={brand.black} radius={0.03} />
            <Box size={[0.1, 0.06, 0.6]} position={[-0.9, 0.03, 0]} color={brand.black} />
            <Box size={[0.1, 0.06, 0.6]} position={[0.9, 0.03, 0]} color={brand.black} />
            <group position={[0, 1.24, 0.032]}>
                <group position={[-0.78, 0.06, 0]} rotation={[0, 0, 0.035]}>
                    <Flat size={[0.6, 0.8]} color={brand.red} />
                    <Flat size={[0.56, 0.56]} position={[0, -0.02, 0.002]} map={rooster} />
                </group>
                <Flat size={[0.42, 0.56]} position={[0.44, 0.16, 0]} rotation={[0, 0, -0.05]} map={shadesCream} />
                <Flat size={[0.36, 0.48]} position={[0.93, 0.16, 0.001]} rotation={[0, 0, 0.06]} map={curtain} />
                <Flat size={[0.36, 0.48]} position={[0.0, 0.16, 0.002]} rotation={[0, 0, 0.04]} map={shadesRed} />
                {notes.map(([x, y, r, color], i) => (
                    <Flat key={i} size={[0.13, 0.13]} position={[x, y, 0.003]} rotation={[0, 0, r]} color={color} />
                ))}
                {[
                    [-0.36, -0.2],
                    [0.28, -0.27],
                ].map(([x, y], i) => (
                    <group key={i} position={[x, y, 0.003]} rotation={[0, 0, i ? -0.08 : 0.1]}>
                        <Flat size={[0.17, 0.2]} color={brand.cream50} />
                        <Flat size={[0.14, 0.13]} position={[0, 0.02, 0.001]} color={i ? scene.tikka : brand.masala} />
                    </group>
                ))}
            </group>
        </group>
    )
}

function Stool() {
    return (
        <group>
            <Cyl r={0.2} h={0.07} position={[0, 0.5, 0]} color={brand.red} />
            <Cyl r={0.19} h={0.02} position={[0, 0.455, 0]} color={brand.black} />
            {[0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + 0.4
                return <Cyl key={i} r={0.022} h={0.47} position={[Math.cos(a) * 0.14, 0.23, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14]} color={brand.black} seg={12} />
            })}
        </group>
    )
}

/** A carton with rolled posters sticking out. */
function Carton() {
    return (
        <group>
            <Box size={[0.5, 0.36, 0.4]} position={[0, 0.18, 0]} color={scene.wood} radius={0.02} />
            <Box size={[0.5, 0.012, 0.07]} position={[0, 0.362, 0]} color={brand.cream200} radius={0.004} />
            <Cyl r={0.04} h={0.6} position={[-0.1, 0.5, 0.05]} rotation={[0.12, 0, 0.2]} color={brand.cream50} seg={16} />
            <Cyl r={0.04} h={0.5} position={[0.06, 0.48, -0.05]} rotation={[-0.1, 0, -0.14]} color={brand.red} seg={16} />
            <Cyl r={0.035} h={0.46} position={[0.14, 0.44, 0.08]} rotation={[0.2, 0, -0.3]} color={brand.black} seg={16} />
        </group>
    )
}

/** A studio softbox on a stand. */
function Softbox() {
    return (
        <group>
            {[0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2
                return <Cyl key={i} r={0.016} h={0.5} position={[Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2]} rotation={[Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]} color={brand.black} seg={10} />
            })}
            <Cyl r={0.02} h={1.2} position={[0, 0.78, 0]} color={brand.black} seg={12} />
            <group position={[0, 1.45, 0.05]} rotation={[0.15, 0.55, 0]}>
                <Box size={[0.62, 0.62, 0.16]} color={brand.black} radius={0.05} />
                <Flat size={[0.54, 0.54]} position={[0, 0, 0.082]} color={brand.cream50} />
            </group>
        </group>
    )
}

/** A ring light with a phone in the middle, the way reels get shot. */
function RingLight() {
    return (
        <group>
            {[0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + 0.5
                return <Cyl key={i} r={0.015} h={0.44} position={[Math.cos(a) * 0.17, 0.11, Math.sin(a) * 0.17]} rotation={[Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0]} color={brand.black} seg={10} />
            })}
            <Cyl r={0.018} h={1.0} position={[0, 0.68, 0]} color={brand.black} seg={12} />
            <group position={[0, 1.42, 0]} rotation={[0, 0.1, 0]}>
                <mesh castShadow material={matte(brand.black)}>
                    <torusGeometry args={[0.24, 0.045, 12, 40]} />
                </mesh>
                <mesh position={[0, 0, 0.022]}>
                    <torusGeometry args={[0.24, 0.032, 12, 40]} />
                    <meshBasicMaterial color={brand.cream50} toneMapped={false} />
                </mesh>
                <Box size={[0.1, 0.19, 0.016]} color={brand.black} radius={0.006} />
                <Flat size={[0.085, 0.17]} position={[0, 0, 0.009]} color={brand.red} />
            </group>
        </group>
    )
}

/** A stacked steel lunchbox. */
function Tiffin() {
    return (
        <group>
            {[0, 1, 2].map((i) => (
                <group key={i} position={[0, i * 0.075, 0]}>
                    <Cyl r={0.08} h={0.07} position={[0, 0.035, 0]} material={steel()} />
                    <Cyl r={0.084} h={0.01} position={[0, 0.07, 0]} color={brand.red} />
                </group>
            ))}
            <Cyl r={0.07} h={0.02} position={[0, 0.24, 0]} material={steel()} />
            <mesh position={[0, 0.24, 0]} castShadow material={matte(brand.black)}>
                <torusGeometry args={[0.075, 0.011, 10, 24, Math.PI]} />
            </mesh>
        </group>
    )
}

/** A toy auto rickshaw in Delhi's green and yellow. */
function Auto() {
    const wheel = (p: V3) => (
        <group position={p} rotation={[Math.PI / 2, 0, 0]}>
            <Cyl r={0.085} h={0.055} color={brand.black} />
            <Cyl r={0.04} h={0.06} color={brand.cream300} />
        </group>
    )
    return (
        <group>
            <Box size={[0.62, 0.2, 0.34]} position={[-0.02, 0.2, 0]} color={scene.leaf} radius={0.07} />
            <Box size={[0.2, 0.17, 0.26]} position={[0.29, 0.19, 0]} color={scene.leaf} radius={0.07} />
            <Box size={[0.1, 0.22, 0.32]} position={[-0.27, 0.4, 0]} color={brand.ghee} radius={0.03} />
            <Box size={[0.56, 0.08, 0.36]} position={[-0.05, 0.53, 0]} color={brand.ghee} radius={0.038} />
            <Box size={[0.03, 0.26, 0.03]} position={[0.2, 0.4, 0.15]} rotation={[0, 0, 0.12]} color={brand.black} radius={0.01} />
            <Box size={[0.03, 0.26, 0.03]} position={[0.2, 0.4, -0.15]} rotation={[0, 0, 0.12]} color={brand.black} radius={0.01} />
            <Box size={[0.2, 0.09, 0.27]} position={[-0.16, 0.33, 0]} color={brand.black} radius={0.03} />
            <Ball r={0.032} position={[0.39, 0.23, 0]} color={brand.cream50} />
            {wheel([0.29, 0.085, 0])}
            {wheel([-0.2, 0.085, 0.15])}
            {wheel([-0.2, 0.085, -0.15])}
        </group>
    )
}

/** A marigold garland draped along the top of the board. One draw call. */
function Garland() {
    const ref = useRef<THREE.InstancedMesh>(null)
    const COUNT = 66
    useLayoutEffect(() => {
        const mesh = ref.current!
        const m = new THREE.Matrix4()
        const at = new THREE.Vector3()
        const turn = new THREE.Quaternion()
        const size = new THREE.Vector3()
        const color = new THREE.Color()
        for (let i = 0; i < COUNT; i++) {
            const u = i / (COUNT - 1)
            const swag = (u * 3) % 1
            const dip = u === 1 ? 0 : 4 * swag * (1 - swag)
            at.set(-1.25 + u * 2.5, 1.85 - dip * 0.13, 0.045)
            turn.setFromEuler(new THREE.Euler(i * 1.3, i * 2.1, 0))
            size.setScalar(0.031 + (i % 3) * 0.003).multiply(new THREE.Vector3(1, 0.86, 1))
            mesh.setMatrixAt(i, m.compose(at, turn, size))
            mesh.setColorAt(i, color.set(Math.floor(i / 5) % 2 ? scene.tikka : brand.ghee))
        }
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        mesh.computeBoundingSphere()
    }, [])
    return (
        <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} castShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial roughness={0.95} flatShading />
        </instancedMesh>
    )
}

/** A lemon and green chillies on a thread, hung for luck. */
function NimbuMirchi() {
    return (
        <group>
            <Cyl r={0.005} h={0.36} position={[0, -0.18, 0]} color={brand.black} seg={6} />
            <Ball r={0.042} position={[0, -0.12, 0.01]} scale={[1, 1.15, 1]} color={brand.ghee} />
            {[0, 1, 2, 3, 4].map((i) => (
                <group key={i} position={[0, -0.2 - i * 0.032, 0.01]} rotation={[0.2, 0, (i % 2 ? 1 : -1) * 1.15]}>
                    <mesh castShadow position={[0, -0.022, 0]} material={matte(i === 4 ? brand.red : scene.leaf)}>
                        <capsuleGeometry args={[0.013, 0.085, 4, 10]} />
                    </mesh>
                </group>
            ))}
        </group>
    )
}

/** Three screw-top jars of masala. */
function Jars() {
    const fills = [brand.ghee, brand.tandoor, scene.leaf]
    return (
        <group>
            {fills.map((color, i) => (
                <group key={i} position={[i * 0.125, 0, i === 1 ? 0.03 : 0]}>
                    <Cyl r={0.052} h={0.13} position={[0, 0.065, 0]} color={color} />
                    <Cyl r={0.055} h={0.035} position={[0, 0.145, 0]} color={brand.black} />
                    <Box size={[0.07, 0.05, 0.012]} position={[0, 0.065, 0.049]} color={brand.cream50} radius={0.004} />
                </group>
            ))}
        </group>
    )
}

/** Loose prints fanned out beside the laptop. */
function Prints({ red, cream }: { red: THREE.Texture; cream: THREE.Texture }) {
    return (
        <group>
            {[red, cream, null].map((map, i) => (
                <group key={i} position={[i * 0.12 - 0.1, 0.004 + i * 0.006, (i % 2) * 0.05]} rotation={[0, 0.5 - i * 0.42, 0]}>
                    <Box size={[0.21, 0.005, 0.28]} color={brand.cream50} radius={0.002} />
                    <Flat size={[0.18, 0.25]} position={[0, 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]} map={map ?? undefined} color={brand.red100} />
                </group>
            ))}
        </group>
    )
}

/** Ideas that did not make it. */
function PaperBall({ r }: { r: number }) {
    const geometry = useMemo(() => {
        const g = new THREE.IcosahedronGeometry(r, 3)
        const p = g.attributes.position
        const v = new THREE.Vector3()
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i)
            // Creases from the position itself, so shared corners stay joined.
            const k = (r * 100) % 7
            const n = Math.sin(v.x * 95 + k) * Math.sin(v.y * 88 - k) + 0.6 * Math.sin(v.z * 120 + v.x * 60)
            v.multiplyScalar(1 + n * 0.13)
            p.setXYZ(i, v.x, v.y, v.z)
        }
        g.computeVertexNormals()
        return g
    }, [r])
    return (
        <mesh position={[0, r * 0.85, 0]} geometry={geometry} castShadow receiveShadow>
            <meshStandardMaterial color={brand.cream50} roughness={0.95} flatShading />
        </mesh>
    )
}

function Pen({ color }: { color: string }) {
    return (
        <group rotation={[0, 0, Math.PI / 2]}>
            <Cyl r={0.013} h={0.15} color={color} seg={12} />
            <Cyl r={0.014} h={0.05} position={[0, 0.06, 0]} color={brand.black} seg={12} />
        </group>
    )
}

export default function Set({ settle }: { settle: boolean }) {
    const [mark, rooster] = useTexture([asset('/brand/gct-mark-full-colour.png'), asset('/brand/gct-chicken-mono-cream.png')])
    const tex = useMemo(() => {
        mark.colorSpace = THREE.SRGBColorSpace
        rooster.colorSpace = THREE.SRGBColorSpace
        return {
            calendar: calendarScreen(),
            stripes: clapperStripes(),
            shadesRed: shadesPoster(brand.red, brand.black),
            shadesCream: shadesPoster(brand.cream, brand.black),
            curtain: curtainPoster(),
            clock: clockFace(),
        }
    }, [mark, rooster])

    useEffect(() => {
        const family = getComputedStyle(document.documentElement).getPropertyValue('--font-unbounded') || 'sans-serif'
        const draw = () => tex.clock.draw(family)
        draw()
        document.fonts?.ready.then(draw)
        const id = window.setInterval(draw, 20000)
        return () => window.clearInterval(id)
    }, [tex])

    let i = 0
    const d = () => i++
    return (
        <group>
            <Table />
            <Drop i={d()} settle={settle} position={[-0.25, 0, -1.0]}>
                <Pinboard rooster={rooster} shadesRed={tex.shadesRed} shadesCream={tex.shadesCream} curtain={tex.curtain} />
                <Garland />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.47, T, -0.44]} rotation={[0, -0.75, 0]}>
                <Lamp />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.36, T, -0.16]}>
                <PencilPot />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.52, T, 0.02]}>
                <Tiffin />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.95, 0, 1.3]} rotation={[0, 0.25, 0]}>
                <Auto />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.98, T, -0.2]} rotation={[0, 0.3, 0]}>
                <Laptop mark={mark} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.56, T, -0.42]}>
                <Books />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.63, T, -0.08]} rotation={[0, 0.2, 0]}>
                <Box size={[0.11, 0.03, 0.11]} position={[0, 0.015, 0]} color={brand.ghee} radius={0.004} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.16, T, -0.4]}>
                <SpiceTin />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.27, T, -0.02]}>
                <Plate />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.26, T, -0.52]} rotation={[0, 0.15, 0]}>
                <Clapper stripes={tex.stripes} />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.63, T, -0.44]} rotation={[0, 0.6, 0]}>
                <Kettle />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.52, T, -0.24]}>
                <ChaiGlass />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.62, T, -0.17]}>
                <ChaiGlass />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.7, T, 0.03]} rotation={[0, 0.5, 0]}>
                <Camera />
            </Drop>
            <Drop i={d()} settle={settle} position={[1.1, T, -0.36]} rotation={[0, 0.12, 0]}>
                <Monitor screen={tex.calendar} />
                <group position={[0.27, 0.66, 0.0]} rotation={[0, 0, -0.5]}>
                    <Headphones />
                </group>
            </Drop>
            <Drop i={d()} settle={settle} position={[1.08, T, 0.02]} rotation={[0, 0.08, 0]}>
                <Keyboard />
            </Drop>
            <Drop i={d()} settle={settle} position={[1.42, T, 0.04]} rotation={[0, 0.3, 0]}>
                <Ball r={0.035} position={[0, 0.02, 0]} scale={[1, 0.6, 1.5]} color={brand.cream50} />
            </Drop>
            <Drop i={d()} settle={settle} position={[1.5, T, -0.44]}>
                <Plant />
            </Drop>
            <Drop i={d()} settle={settle} position={[1.52, T, -0.14]} rotation={[0, 0.45, 0]}>
                <Clock face={tex.clock.tex} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.42, T, 0.08]} rotation={[0, 0.1, 0]}>
                <Prints red={tex.shadesRed} cream={tex.shadesCream} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.27, T, 0.12]}>
                <Kulhad />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.52, T, 0.17]} rotation={[0, 0.5, 0]}>
                <group position={[0, 0.014, 0]}>
                    <Pen color={brand.red} />
                </group>
                <group position={[0.03, 0.014, 0.05]} rotation={[0, -0.7, 0]}>
                    <Pen color={brand.ghee} />
                </group>
            </Drop>
            <Drop i={d()} settle={settle} position={[0.72, T, -0.23]}>
                <Jars />
            </Drop>
            <Drop i={d()} settle={settle} position={[1.0, T - 0.05, 0.62]}>
                <NimbuMirchi />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.42, 0, 0.85]}>
                <PaperBall r={0.075} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-1.35, 0, 1.75]}>
                <PaperBall r={0.06} />
            </Drop>
            <Drop i={d()} settle={settle} position={[2.0, 0, -0.95]}>
                <PaperBall r={0.07} />
            </Drop>
            <Drop i={d()} settle={settle} position={[-0.95, 0, 1.2]}>
                <Stool />
            </Drop>
            <Drop i={d()} settle={settle} position={[0.45, 0, -0.05]} rotation={[0, 0.3, 0]}>
                <Carton />
            </Drop>
            <Drop i={d()} settle={settle} position={[-2.15, 0, -1.35]} rotation={[0, 0.2, 0]}>
                <Softbox />
            </Drop>
            <Drop i={d()} settle={settle} position={[2.1, 0, -1.55]}>
                <RingLight />
            </Drop>
        </group>
    )
}
