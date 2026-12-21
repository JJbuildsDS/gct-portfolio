'use client'

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { palette } from '@/lib/brand-book'

// The stall: a small Delhi kitchen counter built from plain rounded shapes.
// Everything is matte and takes its colour from the brand book. Nothing here
// is downloaded except the studio mark on the wall sign.

type V3 = [number, number, number]

function useMaterials() {
    return useMemo(() => {
        const m = (color: string, roughness = 0.92, metalness = 0) =>
            new THREE.MeshStandardMaterial({ color, roughness, metalness })
        return {
            cream: m(palette.malaiCream),
            cream50: m(palette.cream50),
            cream200: m(palette.cream200),
            cream300: m(palette.cream300),
            cream400: m(palette.cream400),
            red: m(palette.tikkaRed),
            red600: m(palette.red600),
            red700: m(palette.red700),
            red800: m(palette.red800),
            black: m('#1b1817'),
            ink: m(palette.tandoorBlack, 0.6),
            steel: m(palette.grey200, 0.42, 0.55),
            steelDark: m(palette.grey400, 0.5, 0.5),
            grey: m(palette.grey600),
            masala: m(palette.masala),
            clay: m('#9b4a2c'),
            wood: m('#b9814f'),
            ghee: m(palette.ghee),
            chutney: m(palette.chutney),
            tandoor: m(palette.tandoor),
            lassi: m(palette.lassi),
            ember: new THREE.MeshStandardMaterial({ color: palette.tandoor, emissive: palette.tandoor, emissiveIntensity: 1.4, roughness: 1 }),
            bulb: new THREE.MeshStandardMaterial({ color: palette.ghee, emissive: palette.ghee, emissiveIntensity: 0.9, roughness: 1 }),
        }
    }, [])
}
type Mats = ReturnType<typeof useMaterials>

function canvasTexture(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, repeat: [number, number]) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    draw(ctx, size)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
    tex.anisotropy = 8
    return tex
}

function useSurfaces() {
    return useMemo(() => {
        // Floor: two reds in a checker, like stall tiles.
        const floor = canvasTexture(
            256,
            (c, s) => {
                c.fillStyle = palette.red700
                c.fillRect(0, 0, s, s)
                c.fillStyle = palette.red800
                c.fillRect(0, 0, s / 2, s / 2)
                c.fillRect(s / 2, s / 2, s / 2, s / 2)
            },
            [6, 4],
        )
        // Wall tiles: cream squares with soft grout.
        const tiles = canvasTexture(
            256,
            (c, s) => {
                c.fillStyle = palette.cream300
                c.fillRect(0, 0, s, s)
                c.fillStyle = palette.cream50
                const g = 10
                c.beginPath()
                c.roundRect(g / 2, g / 2, s - g, s - g, 14)
                c.fill()
            },
            [14, 3],
        )
        const sideTiles = tiles.clone()
        sideTiles.repeat.set(9, 3)
        sideTiles.needsUpdate = true
        return { floor, tiles, sideTiles }
    }, [])
}

function Cyl({ r, h, p, mat, seg = 28, r2, rot }: { r: number; h: number; p: V3; mat: THREE.Material; seg?: number; r2?: number; rot?: V3 }) {
    return (
        <mesh position={p} rotation={rot} material={mat} castShadow receiveShadow>
            <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
        </mesh>
    )
}

function Ball({ r, p, mat, s }: { r: number; p: V3; mat: THREE.Material; s?: V3 }) {
    return (
        <mesh position={p} scale={s} material={mat} castShadow receiveShadow>
            <sphereGeometry args={[r, 24, 18]} />
        </mesh>
    )
}

function Block({ size, p, mat, radius = 0.02, rot, shadow = true }: { size: V3; p: V3; mat: THREE.Material; radius?: number; rot?: V3; shadow?: boolean }) {
    return (
        <RoundedBox args={size} radius={Math.min(radius, Math.min(...size) / 2 - 0.001)} smoothness={3} position={p} rotation={rot} material={mat} castShadow={shadow} receiveShadow />
    )
}

function Lathe({ pts, p, mat, seg = 36 }: { pts: [number, number][]; p: V3; mat: THREE.Material; seg?: number }) {
    const points = useMemo(() => pts.map(([x, y]) => new THREE.Vector2(x, y)), [pts])
    return (
        <mesh position={p} material={mat} castShadow receiveShadow>
            <latheGeometry args={[points, seg]} />
        </mesh>
    )
}

const BOWL: [number, number][] = [
    [0, 0],
    [0.6, 0.02],
    [0.9, 0.35],
    [1, 0.8],
    [1.02, 1],
    [0.94, 1],
    [0.84, 0.4],
    [0.55, 0.14],
    [0, 0.12],
]
function Bowl({ r, h, p, mat, fill }: { r: number; h: number; p: V3; mat: THREE.Material; fill?: THREE.Material }) {
    const pts = useMemo(() => BOWL.map(([x, y]) => [x * r, y * h] as [number, number]), [r, h])
    return (
        <group position={p}>
            <Lathe pts={pts} p={[0, 0, 0]} mat={mat} seg={28} />
            {fill && <Cyl r={r * 0.86} h={0.006} p={[0, h * 0.72, 0]} mat={fill} seg={24} />}
        </group>
    )
}

function Skewer({ p, rot, m, n = 4 }: { p: V3; rot: V3; m: Mats; n?: number }) {
    return (
        <group position={p} rotation={rot}>
            <Cyl r={0.006} h={0.42} p={[0, 0, 0]} mat={m.steel} seg={8} />
            {Array.from({ length: n }).map((_, i) => (
                <Block key={i} size={[0.055, 0.05, 0.055]} radius={0.016} p={[0, -0.12 + i * 0.062, 0]} rot={[0, i * 0.7, 0]} mat={i % 3 === 1 ? m.ghee : m.tandoor} />
            ))}
            <Ball r={0.014} p={[0, 0.21, 0]} mat={m.steel} />
        </group>
    )
}

/** The plate in the middle of the counter. Shown, never named. */
function Plate({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Bowl r={0.2} h={0.03} p={[0, 0, 0]} mat={m.steel} />
            <Skewer p={[-0.03, 0.045, 0.03]} rot={[0, 0.5, Math.PI / 2]} m={m} n={5} />
            <Skewer p={[0.02, 0.05, -0.045]} rot={[0, 0.2, Math.PI / 2]} m={m} n={5} />
            <mesh position={[0.1, 0.032, 0.09]} rotation={[-Math.PI / 2, 0, 0]} material={m.lassi} castShadow>
                <torusGeometry args={[0.035, 0.008, 8, 20]} />
            </mesh>
            <mesh position={[0.075, 0.04, 0.105]} rotation={[-Math.PI / 2 + 0.3, 0.2, 0]} material={m.lassi} castShadow>
                <torusGeometry args={[0.028, 0.007, 8, 20]} />
            </mesh>
            <Ball r={0.03} p={[-0.11, 0.04, 0.1]} mat={m.ghee} s={[1.25, 0.8, 0.8]} />
            <Bowl r={0.05} h={0.035} p={[-0.1, 0.012, -0.1]} mat={m.steel} fill={m.chutney} />
        </group>
    )
}

function MasalaTin({ p, m }: { p: V3; m: Mats }) {
    const fills = [m.ghee, m.red, m.masala, m.chutney, m.tandoor, m.cream300]
    return (
        <group position={p}>
            <Bowl r={0.17} h={0.06} p={[0, 0, 0]} mat={m.steel} />
            <Bowl r={0.046} h={0.04} p={[0, 0.012, 0]} mat={m.steel} fill={m.black} />
            {fills.map((f, i) => {
                const a = (i / fills.length) * Math.PI * 2
                return <Bowl key={i} r={0.046} h={0.04} p={[Math.cos(a) * 0.1, 0.012, Math.sin(a) * 0.1]} mat={m.steel} fill={f} />
            })}
        </group>
    )
}

function Kettle({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Ball r={0.1} p={[0, 0.085, 0]} mat={m.steel} s={[1, 0.85, 1]} />
            <Cyl r={0.055} h={0.02} p={[0, 0.17, 0]} mat={m.steelDark} />
            <Ball r={0.016} p={[0, 0.19, 0]} mat={m.ink} />
            <Cyl r={0.016} r2={0.011} h={0.13} p={[0.12, 0.11, 0]} rot={[0, 0, -0.85]} mat={m.steel} seg={12} />
            <mesh position={[0, 0.16, 0]} rotation={[0, Math.PI / 2, 0]} material={m.ink} castShadow>
                <torusGeometry args={[0.085, 0.01, 8, 20, Math.PI]} />
            </mesh>
        </group>
    )
}

function Tandoor({ p, m }: { p: V3; m: Mats }) {
    const body: [number, number][] = [
        [0, 0],
        [0.25, 0],
        [0.31, 0.1],
        [0.33, 0.28],
        [0.29, 0.46],
        [0.2, 0.58],
        [0.19, 0.64],
        [0.21, 0.66],
        [0.15, 0.66],
        [0.15, 0.56],
        [0, 0.56],
    ]
    return (
        <group position={p}>
            <Lathe pts={body} p={[0, 0, 0]} mat={m.clay} />
            <Cyl r={0.15} h={0.01} p={[0, 0.575, 0]} mat={m.ember} />
            <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.masala}>
                <torusGeometry args={[0.332, 0.014, 8, 40]} />
            </mesh>
            <Skewer p={[0.04, 0.72, 0.02]} rot={[0.22, 0, -0.2]} m={m} n={3} />
            <Skewer p={[-0.05, 0.7, -0.03]} rot={[-0.2, 0, 0.26]} m={m} n={3} />
            <Skewer p={[0.0, 0.74, 0.07]} rot={[0.34, 0, 0.05]} m={m} n={3} />
            {/* Lid resting against the side */}
            <Cyl r={0.19} h={0.03} p={[0.36, 0.17, 0.2]} rot={[0.3, 0, 1.15]} mat={m.masala} />
        </group>
    )
}

function GasCylinder({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Cyl r={0.15} h={0.04} p={[0, 0.02, 0]} mat={m.red700} />
            <Cyl r={0.16} h={0.3} p={[0, 0.19, 0]} mat={m.red} />
            <Ball r={0.16} p={[0, 0.34, 0]} mat={m.red} s={[1, 0.62, 1]} />
            <mesh position={[0, 0.455, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.red700} castShadow>
                <torusGeometry args={[0.085, 0.012, 8, 24]} />
            </mesh>
            <Cyl r={0.03} h={0.07} p={[0, 0.455, 0]} mat={m.steel} seg={12} />
        </group>
    )
}

function WaterPot({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Cyl r={0.17} r2={0.14} h={0.2} p={[0, 0.1, 0]} mat={m.black} seg={20} />
            <Ball r={0.2} p={[0, 0.36, 0]} mat={m.clay} s={[1, 0.86, 1]} />
            <Cyl r={0.1} r2={0.12} h={0.07} p={[0, 0.545, 0]} mat={m.clay} />
            <Cyl r={0.05} r2={0.042} h={0.1} p={[0, 0.63, 0]} mat={m.steel} seg={18} />
        </group>
    )
}

function Stove({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Block size={[0.66, 0.06, 0.34]} p={[0, 0.03, 0]} mat={m.steelDark} radius={0.02} />
            {[-0.16, 0.16].map((x) => (
                <group key={x} position={[x, 0.065, 0]}>
                    <Cyl r={0.085} h={0.012} p={[0, 0, 0]} mat={m.ink} />
                    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={m.ember}>
                        <torusGeometry args={[0.05, 0.006, 6, 20]} />
                    </mesh>
                </group>
            ))}
            {[-0.16, 0.16].map((x) => (
                <Cyl key={x} r={0.02} h={0.02} p={[x, 0.03, 0.175]} rot={[Math.PI / 2, 0, 0]} mat={m.red} seg={12} />
            ))}
            {/* Kadhai on the left burner */}
            <Bowl r={0.15} h={0.09} p={[-0.16, 0.08, 0]} mat={m.ink} fill={m.ghee} />
            <Kettle p={[0.16, 0.078, 0]} m={m} />
        </group>
    )
}

function Jar({ p, m, fill, r = 0.055, h = 0.14 }: { p: V3; m: Mats; fill: THREE.Material; r?: number; h?: number }) {
    return (
        <group position={p}>
            <Cyl r={r} h={h} p={[0, h / 2, 0]} mat={fill} seg={20} />
            <Cyl r={r * 1.04} h={0.03} p={[0, h + 0.015, 0]} mat={m.red} seg={20} />
        </group>
    )
}

function Tiffin({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            {[0, 1, 2].map((i) => (
                <Cyl key={i} r={0.07} h={0.062} p={[0, 0.033 + i * 0.066, 0]} mat={i === 1 ? m.steelDark : m.steel} seg={22} />
            ))}
            <mesh position={[0, 0.2, 0]} material={m.steel} castShadow>
                <torusGeometry args={[0.05, 0.006, 6, 18, Math.PI]} />
            </mesh>
        </group>
    )
}

function Radio({ p, m }: { p: V3; m: Mats }) {
    return (
        <group position={p}>
            <Block size={[0.24, 0.14, 0.09]} p={[0, 0.07, 0]} mat={m.red} radius={0.025} />
            <Cyl r={0.04} h={0.01} p={[-0.055, 0.07, 0.047]} rot={[Math.PI / 2, 0, 0]} mat={m.ink} />
            <Block size={[0.08, 0.035, 0.01]} p={[0.06, 0.09, 0.047]} mat={m.cream50} radius={0.006} shadow={false} />
            <Cyl r={0.012} h={0.012} p={[0.06, 0.04, 0.047]} rot={[Math.PI / 2, 0, 0]} mat={m.ghee} seg={10} />
            <Cyl r={0.004} h={0.2} p={[0.09, 0.22, -0.02]} rot={[0, 0, -0.35]} mat={m.steel} seg={6} />
        </group>
    )
}

/** Wall clock that shows the time in Delhi. */
function DelhiClock({ p, m, frozen }: { p: V3; m: Mats; frozen: boolean }) {
    const hour = useRef<THREE.Group>(null)
    const minute = useRef<THREE.Group>(null)
    const last = useRef(-1)
    useFrame(() => {
        const now = frozen ? new Date(Date.UTC(2026, 0, 1, 4, 40)) : new Date()
        const stamp = Math.floor(now.getTime() / 20000)
        if (stamp === last.current || !hour.current || !minute.current) return
        last.current = stamp
        const ist = new Date(now.getTime() + 5.5 * 3600 * 1000)
        const mins = ist.getUTCMinutes() + ist.getUTCSeconds() / 60
        const hrs = (ist.getUTCHours() % 12) + mins / 60
        minute.current.rotation.z = -(mins / 60) * Math.PI * 2
        hour.current.rotation.z = -(hrs / 12) * Math.PI * 2
    })
    return (
        <group position={p}>
            <Cyl r={0.17} h={0.035} p={[0, 0, 0]} rot={[Math.PI / 2, 0, 0]} mat={m.red} seg={40} />
            <Cyl r={0.14} h={0.037} p={[0, 0, 0.001]} rot={[Math.PI / 2, 0, 0]} mat={m.cream50} seg={40} />
            {[0, 1, 2, 3].map((i) => (
                <Ball key={i} r={0.009} p={[Math.sin((i * Math.PI) / 2) * 0.115, Math.cos((i * Math.PI) / 2) * 0.115, 0.02]} mat={m.ink} />
            ))}
            <group ref={hour} position={[0, 0, 0.022]}>
                <Block size={[0.02, 0.075, 0.008]} p={[0, 0.03, 0]} mat={m.ink} radius={0.004} shadow={false} />
            </group>
            <group ref={minute} position={[0, 0, 0.03]}>
                <Block size={[0.013, 0.11, 0.008]} p={[0, 0.048, 0]} mat={m.ink} radius={0.004} shadow={false} />
            </group>
            <Ball r={0.013} p={[0, 0, 0.036]} mat={m.red} />
        </group>
    )
}

function Sign({ p }: { p: V3 }) {
    const tex = useTexture('/site/brand/gct-mark-full-colour.png')
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return (
        <mesh position={p}>
            <circleGeometry args={[0.3, 48]} />
            <meshBasicMaterial map={tex} transparent toneMapped={false} />
        </mesh>
    )
}

export function Kitchen({ frozen = false }: { frozen?: boolean }) {
    const m = useMaterials()
    const s = useSurfaces()
    const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.floor, roughness: 0.95 }), [s])
    const tileMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.tiles, roughness: 0.8 }), [s])
    const sideTileMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.sideTiles, roughness: 0.8 }), [s])

    const bulbs = useMemo(
        () =>
            Array.from({ length: 11 }).map((_, i) => {
                const u = i / 10
                return [-1.55 + u * 3.1, 1.5 - Math.sin(u * Math.PI) * 0.14, -1.03] as V3
            }),
        [],
    )
    const valance = useMemo(() => Array.from({ length: 12 }).map((_, i) => -1.6 + i * (3.2 / 11)), [])

    return (
        <group>
            {/* Floor */}
            <Block size={[3.8, 0.14, 2.7]} p={[0, -0.07, 0.1]} mat={m.red800} radius={0.07} />
            <mesh position={[0, 0.002, 0.1]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat} receiveShadow>
                <planeGeometry args={[3.6, 2.5]} />
            </mesh>

            {/* Back wall */}
            <Block size={[3.6, 1.62, 0.14]} p={[0, 0.81, -1.14]} mat={m.cream200} radius={0.05} />
            <mesh position={[0, 0.34, -1.068]} material={tileMat} receiveShadow>
                <planeGeometry args={[3.5, 0.68]} />
            </mesh>
            <Block size={[3.5, 0.05, 0.03]} p={[0, 0.7, -1.06]} mat={m.red} radius={0.012} shadow={false} />
            {/* Left wall */}
            <Block size={[0.14, 1.62, 2.4]} p={[-1.8, 0.81, 0.0]} mat={m.cream200} radius={0.05} />
            <mesh position={[-1.728, 0.34, 0.03]} rotation={[0, Math.PI / 2, 0]} material={sideTileMat} receiveShadow>
                <planeGeometry args={[2.26, 0.68]} />
            </mesh>
            <Block size={[0.03, 0.05, 2.26]} p={[-1.72, 0.7, 0.03]} mat={m.red} radius={0.012} shadow={false} />

            {/* Valance and bulbs along the top of the back wall */}
            {valance.map((x, i) => (
                <group key={i} position={[x, 1.52, -1.045]}>
                    <Block size={[0.29, 0.16, 0.03]} p={[0, 0, 0]} mat={i % 2 ? m.cream50 : m.red} radius={0.012} shadow={false} />
                    <mesh position={[0, -0.08, 0]} material={i % 2 ? m.cream50 : m.red}>
                        <cylinderGeometry args={[0.145, 0.145, 0.03, 20, 1, false, Math.PI / 2, Math.PI]} />
                        <primitive object={new THREE.Euler(Math.PI / 2, 0, 0)} attach="rotation" />
                    </mesh>
                </group>
            ))}
            {bulbs.map((b, i) => (
                <Ball key={i} r={0.026} p={[b[0], b[1] - 0.24, b[2] + 0.06]} mat={m.bulb} />
            ))}

            {/* Wall: sign, clock, shelf */}
            <Sign p={[-0.95, 1.08, -1.066]} />
            <DelhiClock p={[-0.2, 1.12, -1.05]} m={m} frozen={frozen} />
            <Block size={[1.5, 0.04, 0.22]} p={[0.9, 0.98, -0.97]} mat={m.red} radius={0.015} />
            <Tiffin p={[0.42, 1.0, -0.97]} m={m} />
            <Jar p={[0.66, 1.0, -0.97]} m={m} fill={m.ghee} />
            <Jar p={[0.8, 1.0, -0.97]} m={m} fill={m.masala} r={0.05} h={0.11} />
            <Radio p={[1.12, 1.0, -0.97]} m={m} />
            <Jar p={[1.42, 1.0, -0.97]} m={m} fill={m.chutney} r={0.06} h={0.17} />
            <Tiffin p={[1.57, 1.0, -0.99]} m={m} />

            {/* Order slips on a rail */}
            <Cyl r={0.008} h={1.1} p={[0.45, 0.86, -1.03]} rot={[0, 0, Math.PI / 2]} mat={m.steel} seg={8} />
            {[0.02, 0.24, 0.5, 0.72, 0.9].map((x, i) => (
                <Block key={i} size={[0.13, 0.17 - (i % 2) * 0.04, 0.006]} p={[x, 0.775 + (i % 2) * 0.02, -1.022]} rot={[0.06, 0, (i - 2) * 0.02]} mat={m.cream50} radius={0.003} shadow={false} />
            ))}

            {/* Left wall: ladles, garlic and chillies */}
            <Block size={[0.03, 0.03, 1.2]} p={[-1.71, 1.2, 0.05]} mat={m.black} radius={0.01} shadow={false} />
            {[-0.35, -0.15].map((z, i) => (
                <group key={z} position={[-1.69, 1.18, z]}>
                    <Cyl r={0.008} h={0.36} p={[0, -0.18, 0]} mat={m.steel} seg={8} />
                    <Ball r={0.05} p={[0.01, -0.39, 0]} mat={m.steel} s={[0.5, i ? 0.7 : 1, 1]} />
                </group>
            ))}
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <Ball key={i} r={0.04} p={[-1.68, 1.12 - i * 0.065, 0.2 + (i % 2) * 0.03]} mat={m.cream50} s={[0.9, 1, 0.9]} />
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <mesh key={i} position={[-1.68, 1.14 - i * 0.055, 0.47 + (i % 2) * 0.03]} rotation={[Math.PI + (i % 2 ? 0.4 : -0.4), 0, 0.2]} material={m.red} castShadow>
                    <coneGeometry args={[0.018, 0.1, 10]} />
                </mesh>
            ))}

            {/* Back counter */}
            <Block size={[2.5, 0.31, 0.46]} p={[0.45, 0.155, -0.83]} mat={m.black} radius={0.03} />
            <Block size={[2.58, 0.045, 0.52]} p={[0.45, 0.332, -0.83]} mat={m.cream50} radius={0.02} />
            <Stove p={[0.1, 0.355, -0.84]} m={m} />
            <MasalaTin p={[0.86, 0.356, -0.82]} m={m} />
            <Jar p={[1.28, 0.355, -0.92]} m={m} fill={m.tandoor} />
            <Jar p={[1.44, 0.355, -0.9]} m={m} fill={m.chutney} r={0.05} h={0.11} />
            <Jar p={[1.4, 0.355, -0.74]} m={m} fill={m.ghee} r={0.045} h={0.09} />
            {/* Pressure cooker */}
            <group position={[-0.52, 0.355, -0.84]}>
                <Cyl r={0.12} h={0.15} p={[0, 0.075, 0]} mat={m.steel} />
                <Cyl r={0.125} h={0.025} p={[0, 0.16, 0]} mat={m.steelDark} />
                <Block size={[0.2, 0.03, 0.035]} p={[0.2, 0.15, 0]} mat={m.ink} radius={0.012} />
                <Cyl r={0.016} h={0.045} p={[0, 0.195, 0]} mat={m.ink} seg={10} />
            </group>

            {/* Island counter */}
            <Block size={[1.62, 0.31, 0.5]} p={[0.25, 0.155, 0.12]} mat={m.black} radius={0.03} />
            <Block size={[1.72, 0.045, 0.6]} p={[0.25, 0.332, 0.12]} mat={m.cream50} radius={0.02} />
            <Block size={[1.4, 0.03, 0.012]} p={[0.25, 0.2, 0.374]} mat={m.red} radius={0.005} shadow={false} />
            <Plate p={[0.25, 0.356, 0.13]} m={m} />
            {/* Chopping board, onion and cleaver */}
            <Block size={[0.34, 0.026, 0.24]} p={[-0.3, 0.368, 0.14]} rot={[0, 0.08, 0]} mat={m.wood} radius={0.01} />
            <Ball r={0.05} p={[-0.36, 0.4, 0.16]} mat={m.lassi} s={[1, 0.62, 1]} />
            <Ball r={0.042} p={[-0.25, 0.398, 0.2]} mat={m.lassi} s={[1, 0.5, 1]} />
            <Block size={[0.13, 0.008, 0.07]} p={[-0.22, 0.386, 0.08]} rot={[0, 0.5, 0]} mat={m.steel} radius={0.003} />
            <Block size={[0.08, 0.018, 0.022]} p={[-0.14, 0.39, 0.03]} rot={[0, 0.5, 0]} mat={m.ink} radius={0.008} />
            {/* Bell and order spike */}
            <group position={[0.82, 0.355, 0.26]}>
                <Cyl r={0.06} h={0.012} p={[0, 0.006, 0]} mat={m.ink} />
                <Ball r={0.052} p={[0, 0.012, 0]} mat={m.steel} s={[1, 0.82, 1]} />
                <Ball r={0.011} p={[0, 0.06, 0]} mat={m.ink} />
            </group>
            <group position={[0.96, 0.355, 0.02]}>
                <Cyl r={0.045} h={0.012} p={[0, 0.006, 0]} mat={m.ink} />
                <Cyl r={0.004} h={0.16} p={[0, 0.08, 0]} mat={m.steel} seg={6} />
                <Block size={[0.1, 0.004, 0.13]} p={[0, 0.03, 0]} rot={[0, 0.3, 0]} mat={m.cream50} radius={0.001} shadow={false} />
                <Block size={[0.1, 0.004, 0.13]} p={[0, 0.045, 0]} rot={[0, -0.2, 0]} mat={m.cream200} radius={0.001} shadow={false} />
            </group>
            {/* Steel glasses */}
            {[
                [0.62, -0.05],
                [0.71, -0.03],
                [0.665, 0.03],
            ].map(([x, z], i) => (
                <Cyl key={i} r={0.034} r2={0.04} h={0.09} p={[x, 0.4, z]} mat={m.steel} seg={16} />
            ))}

            <Tandoor p={[-1.34, 0, 0.6]} m={m} />
            <GasCylinder p={[1.55, 0, -0.62]} m={m} />
            <WaterPot p={[1.5, 0, 0.98]} m={m} />

            {/* Flour sack and crate in the back corner */}
            <group position={[-1.42, 0, -0.62]}>
                <Ball r={0.2} p={[0, 0.2, 0]} mat={m.cream300} s={[1, 1.05, 0.8]} />
                <Block size={[0.3, 0.05, 0.3]} p={[0, 0.2, 0]} mat={m.red} radius={0.02} shadow={false} />
                <Ball r={0.07} p={[0, 0.42, 0]} mat={m.cream300} s={[1.4, 0.6, 1]} />
            </group>
            <group position={[-1.3, 0, -0.08]}>
                <Block size={[0.36, 0.2, 0.28]} p={[0, 0.1, 0]} mat={m.ghee} radius={0.025} />
                {[-0.1, 0, 0.1].map((x) =>
                    [-0.06, 0.06].map((z) => (
                        <group key={`${x}${z}`} position={[x, 0.2, z]}>
                            <Cyl r={0.03} h={0.1} p={[0, 0.03, 0]} mat={m.cream50} seg={12} />
                            <Cyl r={0.018} h={0.05} p={[0, 0.1, 0]} mat={m.cream50} seg={10} />
                            <Cyl r={0.02} h={0.014} p={[0, 0.13, 0]} mat={m.red} seg={10} />
                        </group>
                    )),
                )}
            </group>
        </group>
    )
}
