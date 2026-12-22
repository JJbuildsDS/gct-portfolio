'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { palette, setColours } from '@/lib/brand-book'

// The stall: a small Delhi kitchen counter built from plain rounded shapes.
// Everything is matte and takes its colour from the brand book. Nothing here
// is downloaded except the studio mark on the wall sign.

import { stage } from '@/lib/stage'
import { TABLE } from './brain'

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
            black: m(setColours.counter),
            ink: m(palette.tandoorBlack, 0.6),
            steel: m(palette.grey200, 0.42, 0.55),
            steelDark: m(palette.grey400, 0.5, 0.5),
            grey: m(palette.grey600),
            masala: m(palette.masala),
            clay: m(setColours.clay),
            wood: m(setColours.wood),
            ghee: m(palette.ghee),
            chutney: m(palette.chutney),
            tandoor: m(palette.tandoor),
            lassi: m(palette.lassi),
            steam: new THREE.MeshStandardMaterial({ color: palette.cream50, emissive: palette.cream50, emissiveIntensity: 0.18, roughness: 1 }),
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
                c.fillStyle = palette.tikkaRed
                c.fillRect(0, 0, s, s)
                c.fillStyle = palette.red700
                c.fillRect(0, 0, s / 2, s / 2)
                c.fillRect(s / 2, s / 2, s / 2, s / 2)
            },
            [5, 4],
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
            <Steam p={[0.33, 0.24, 0]} m={m} size={0.032} rise={0.26} every={2} lean={0.05} />
            <Steam p={[-0.16, 0.18, 0]} m={m} size={0.045} rise={0.34} every={3} lean={0.08} />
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
/**
 * Draws everything in the stall that never moves as one mesh per material, so the
 * graphics card gets a few dozen draw calls and not several hundred. Groups
 * marked `userData.live` (clock hands, steam) are left alone.
 */
function useMerged(root: React.RefObject<THREE.Group | null>) {
    useEffect(() => {
        const group = root.current
        if (!group) return
        group.updateWorldMatrix(true, true)
        const toRoot = group.matrixWorld.clone().invert()
        const sets = new Map<string, { from: THREE.Mesh; parts: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>()
        const walk = (o: THREE.Object3D) => {
            if (o.userData.live || !o.visible) return
            const mesh = o as THREE.Mesh
            if (mesh.isMesh && !(mesh as THREE.InstancedMesh).isInstancedMesh) {
                const g = mesh.geometry
                const key = [(mesh.material as THREE.Material).uuid, mesh.castShadow, mesh.receiveShadow, !!g.index, Object.keys(g.attributes).sort()].join()
                const set = sets.get(key) ?? { from: mesh, parts: [], meshes: [] }
                set.parts.push(g.clone().applyMatrix4(toRoot.clone().multiply(mesh.matrixWorld)))
                set.meshes.push(mesh)
                sets.set(key, set)
            }
            o.children.forEach(walk)
        }
        group.children.forEach(walk)
        const made: THREE.Mesh[] = []
        const hidden: THREE.Mesh[] = []
        for (const { from, parts, meshes } of sets.values()) {
            const geometry = parts.length > 1 ? mergeGeometries(parts) : null
            parts.forEach((g) => g.dispose())
            if (!geometry) continue
            const mesh = new THREE.Mesh(geometry, from.material)
            mesh.castShadow = from.castShadow
            mesh.receiveShadow = from.receiveShadow
            made.push(mesh)
            hidden.push(...meshes)
        }
        // Layers, not `visible`: hiding a mesh would hide the live parts inside it.
        hidden.forEach((m) => m.layers.disableAll())
        made.forEach((m) => group.add(m))
        return () => {
            hidden.forEach((m) => m.layers.enable(0))
            made.forEach((m) => {
                group.remove(m)
                m.geometry.dispose()
            })
        }
    }, [root])
}

/** Toy steam: a few solid puffs that rise, swell and shrink away. `every` divides 12 s so the phone loop closes. */
function Steam({ p, m, size = 0.05, rise = 0.5, every = 3, lean = 0.06 }: { p: V3; m: Mats; size?: number; rise?: number; every?: number; lean?: number }) {
    const N = 4
    const group = useRef<THREE.Group>(null)
    useFrame(() => {
        group.current?.children.forEach((puff, i) => {
            const u = (stage.time / every + i / N) % 1
            const swell = Math.sin(Math.min(1, u * 1.12) * Math.PI)
            puff.position.set(Math.sin(u * 5 + i * 1.7) * lean * u, u * rise, Math.cos(u * 4 + i) * lean * 0.5 * u)
            puff.scale.setScalar(Math.max(0.001, swell * size * (0.75 + (i % 2) * 0.3)))
        })
    })
    return (
        <group ref={group} position={p} userData={{ live: true }}>
            {Array.from({ length: N }).map((_, i) => (
                <mesh key={i} material={m.steam}>
                    <sphereGeometry args={[1, 16, 12]} />
                </mesh>
            ))}
        </group>
    )
}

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
            <group ref={hour} position={[0, 0, 0.022]} userData={{ live: true }}>
                <Block size={[0.02, 0.075, 0.008]} p={[0, 0.03, 0]} mat={m.ink} radius={0.004} shadow={false} />
            </group>
            <group ref={minute} position={[0, 0, 0.03]} userData={{ live: true }}>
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

const WALL = 1.86
const TOP = 0.52 // counter height

export function Kitchen({ frozen = false }: { frozen?: boolean }) {
    const m = useMaterials()
    const s = useSurfaces()
    // Coals breathe. Both periods divide 12 s, like the steam.
    useFrame(() => {
        const t = stage.time * Math.PI * 2
        m.ember.emissiveIntensity = 1.35 + 0.35 * Math.sin(t / 2) + 0.2 * Math.sin(t / 0.75)
    })
    const floorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.floor, roughness: 0.95 }), [s])
    const tileMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.tiles, roughness: 0.8 }), [s])
    const sideTileMat = useMemo(() => new THREE.MeshStandardMaterial({ map: s.sideTiles, roughness: 0.8 }), [s])

    const bulbs = useMemo(
        () =>
            Array.from({ length: 11 }).map((_, i) => {
                const u = i / 10
                return [-1.55 + u * 3.15, WALL - 0.27 - Math.sin(u * Math.PI) * 0.07, -0.98] as V3
            }),
        [],
    )
    const valance = useMemo(() => Array.from({ length: 12 }).map((_, i) => -1.58 + i * (3.26 / 11)), [])

    const root = useRef<THREE.Group>(null)
    useMerged(root)

    return (
        <group ref={root}>
            {/* Floor */}
            <Block size={[3.86, 0.16, 2.96]} p={[0, -0.08, 0.26]} mat={m.red700} radius={0.075} />
            <mesh position={[0.04, 0.002, 0.33]} rotation={[-Math.PI / 2, 0, 0]} material={floorMat} receiveShadow>
                <planeGeometry args={[3.55, 2.74]} />
            </mesh>

            {/* Walls */}
            <Block size={[3.72, WALL, 0.14]} p={[0, WALL / 2, -1.14]} mat={m.cream200} radius={0.05} />
            <mesh position={[0.03, 0.46, -1.068]} material={tileMat} receiveShadow>
                <planeGeometry args={[3.5, 0.92]} />
            </mesh>
            <Block size={[3.5, 0.06, 0.035]} p={[0.03, 0.94, -1.06]} mat={m.red} radius={0.012} shadow={false} />
            <Block size={[0.14, WALL, 2.7]} p={[-1.8, WALL / 2, 0.14]} mat={m.cream200} radius={0.05} />
            <mesh position={[-1.728, 0.46, 0.18]} rotation={[0, Math.PI / 2, 0]} material={sideTileMat} receiveShadow>
                <planeGeometry args={[2.54, 0.92]} />
            </mesh>
            <Block size={[0.035, 0.06, 2.54]} p={[-1.72, 0.94, 0.18]} mat={m.red} radius={0.012} shadow={false} />

            {/* Valance and bulbs along the top of the back wall */}
            {valance.map((x, i) => (
                <group key={i} position={[x, WALL - 0.08, -1.03]}>
                    <Block size={[0.296, 0.18, 0.05]} p={[0, 0, 0]} mat={i % 2 ? m.cream50 : m.red} radius={0.012} shadow={false} />
                    <mesh position={[0, -0.085, 0]} rotation={[Math.PI / 2, 0, 0]} material={i % 2 ? m.cream50 : m.red} castShadow>
                        <cylinderGeometry args={[0.148, 0.148, 0.05, 24]} />
                    </mesh>
                </group>
            ))}
            {bulbs.map((b, i) => (
                <Ball key={i} r={0.032} p={b} mat={m.bulb} />
            ))}

            {/* Wall: sign, clock, shelf */}
            <group position={[-1.12, 1.2, 0]}><Sign p={[0, 0, -1.062]} /></group>
            <group position={[-0.42, 1.24, -1.05]} scale={1.15}><DelhiClock p={[0, 0, 0]} m={m} frozen={frozen} /></group>
            <Block size={[1.66, 0.05, 0.27]} p={[0.93, 1.16, -0.95]} mat={m.red} radius={0.018} />
            {[0.3, 1.56].map((x) => <Block key={x} size={[0.05, 0.16, 0.2]} p={[x, 1.07, -0.97]} mat={m.red700} radius={0.015} />)}
            <group position={[0, 1.185, -0.95]}>
                <group position={[0.3, 0, 0]} scale={1.35}><Tiffin p={[0, 0, 0]} m={m} /></group>
                <Jar p={[0.54, 0, 0]} m={m} fill={m.ghee} r={0.075} h={0.18} />
                <Jar p={[0.72, 0, 0.02]} m={m} fill={m.masala} r={0.066} h={0.13} />
                <group position={[1.06, 0, 0]} scale={1.45}><Radio p={[0, 0, 0]} m={m} /></group>
                <Jar p={[1.4, 0, 0]} m={m} fill={m.chutney} r={0.08} h={0.22} />
                <Jar p={[1.58, 0, 0.02]} m={m} fill={m.tandoor} r={0.066} h={0.14} />
            </group>

            {/* Order slips under the shelf */}
            <Cyl r={0.01} h={1.1} p={[0.92, 1.03, -0.97]} rot={[0, 0, Math.PI / 2]} mat={m.steel} seg={8} />
            {[0.5, 0.72, 0.95, 1.15, 1.34].map((x, i) => (
                <Block key={i} size={[0.15, 0.2 - (i % 2) * 0.05, 0.008]} p={[x, 0.925 + (i % 2) * 0.025, -0.965]} rot={[0.06, 0, (i - 2) * 0.03]} mat={i === 3 ? m.lassi : m.cream50} radius={0.003} shadow={false} />
            ))}

            {/* Left wall: ladles, garlic and chillies */}
            <Block size={[0.035, 0.04, 1.5]} p={[-1.71, 1.52, 0.35]} mat={m.black} radius={0.012} shadow={false} />
            {[-0.25, 0.0].map((z, i) => (
                <group key={z} position={[-1.68, 1.5, z]}>
                    <Cyl r={0.011} h={0.4} p={[0, -0.2, 0]} mat={m.steel} seg={8} />
                    <Ball r={0.075} p={[0.01, -0.45, 0]} mat={m.steel} s={[0.5, i ? 0.7 : 1, 1]} />
                </group>
            ))}
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <Ball key={i} r={0.062} p={[-1.66, 1.42 - i * 0.092, 0.36 + (i % 2) * 0.05]} mat={m.cream50} s={[0.9, 1, 0.9]} />
            ))}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <mesh key={i} position={[-1.66, 1.42 - i * 0.075, 0.78 + (i % 2) * 0.05]} rotation={[Math.PI + (i % 2 ? 0.45 : -0.45), 0, 0.2]} material={m.red} castShadow>
                    <coneGeometry args={[0.03, 0.16, 12]} />
                </mesh>
            ))}

            {/* Back counter */}
            <Block size={[2.5, TOP - 0.05, 0.4]} p={[0.5, (TOP - 0.05) / 2, -0.86]} mat={m.black} radius={0.035} />
            <Block size={[2.6, 0.06, 0.47]} p={[0.5, TOP - 0.03, -0.84]} mat={m.cream50} radius={0.025} />
            {[-0.32, 0.3, 0.92, 1.42].map((x, i) => (
                <Block key={x} size={[i === 3 ? 0.36 : 0.56, 0.32, 0.02]} p={[x, 0.24, -0.655]} mat={m.red} radius={0.01} shadow={false} />
            ))}
            {[-0.32, 0.3, 0.92, 1.42].map((x) => <Ball key={x} r={0.02} p={[x, 0.35, -0.635]} mat={m.ghee} />)}
            <group position={[-0.02, TOP, -0.85]} scale={[1.3, 1.45, 1.2]}><Stove p={[0, 0, 0]} m={m} /></group>
            <group position={[0.76, TOP, -0.83]} scale={1.2}><MasalaTin p={[0, 0, 0]} m={m} /></group>
            <Jar p={[1.12, TOP, -0.9]} m={m} fill={m.tandoor} r={0.08} h={0.2} />
            <Jar p={[1.32, TOP, -0.88]} m={m} fill={m.chutney} r={0.072} h={0.15} />
            <Jar p={[1.23, TOP, -0.72]} m={m} fill={m.ghee} r={0.06} h={0.11} />
            {/* Pressure cooker */}
            <group position={[-0.6, TOP, -0.85]} scale={1.3}>
                <Cyl r={0.12} h={0.15} p={[0, 0.075, 0]} mat={m.steel} />
                <Cyl r={0.125} h={0.025} p={[0, 0.16, 0]} mat={m.steelDark} />
                <Block size={[0.16, 0.035, 0.04]} p={[-0.17, 0.15, 0.04]} rot={[0, 0.3, 0]} mat={m.ink} radius={0.014} />
                <Cyl r={0.016} h={0.045} p={[0, 0.195, 0]} mat={m.ink} seg={10} />
            </group>
            {/* Bell at the end of the counter */}
            <group position={[1.58, TOP, -0.76]} scale={1.5}>
                <Cyl r={0.06} h={0.012} p={[0, 0.006, 0]} mat={m.ink} />
                <Ball r={0.052} p={[0, 0.012, 0]} mat={m.steel} s={[1, 0.82, 1]} />
                <Ball r={0.011} p={[0, 0.06, 0]} mat={m.ink} />
            </group>

            {/* The table the rooster runs around */}
            <group position={[TABLE[0], 0, TABLE[1]]}>
                <Cyl r={0.2} r2={0.17} h={0.05} p={[0, 0.025, 0]} mat={m.black} />
                <Cyl r={0.06} h={0.4} p={[0, 0.22, 0]} mat={m.black} seg={18} />
                <Cyl r={0.44} h={0.055} p={[0, 0.43, 0]} mat={m.red} seg={48} />
                <Cyl r={0.41} h={0.012} p={[0, 0.462, 0]} mat={m.cream50} seg={48} />
                <group position={[-0.02, 0.468, 0.02]} scale={1.45}><Plate p={[0, 0, 0]} m={m} /></group>
                {[
                    [0.3, -0.18],
                    [0.34, -0.06],
                ].map(([x, z], i) => (
                    <Cyl key={i} r={0.04} r2={0.05} h={0.12} p={[x, 0.528, z]} mat={i ? m.steel : m.steelDark} seg={18} />
                ))}
            </group>

            <group position={[-1.26, 0, 0.9]} scale={1.2}><Tandoor p={[0, 0, 0]} m={m} /></group>
            <group position={[1.62, 0, -0.36]} scale={1.2}><GasCylinder p={[0, 0, 0]} m={m} /></group>
            <group position={[1.6, 0, 1.4]} scale={0.86}><WaterPot p={[0, 0, 0]} m={m} /></group>

            {/* Flour sack and crate along the left wall */}
            <group position={[-1.38, 0, -0.68]} scale={1.35}>
                <Ball r={0.2} p={[0, 0.2, 0]} mat={m.cream300} s={[1, 1.05, 0.85]} />
                <Cyl r={0.075} r2={0.12} h={0.12} p={[0, 0.44, 0]} mat={m.cream300} seg={20} />
                <Cyl r={0.085} h={0.025} p={[0, 0.39, 0]} mat={m.red} seg={20} />
            </group>
            <group position={[-1.42, 0, 0.02]} rotation={[0, Math.PI / 2, 0]} scale={1.45}>
                <Block size={[0.36, 0.2, 0.28]} p={[0, 0.1, 0]} mat={m.ghee} radius={0.025} />
                {[-0.1, 0, 0.1].map((x) =>
                    [-0.06, 0.06].map((z) => (
                        <group key={`${x}${z}`} position={[x, 0.2, z]}>
                            <Cyl r={0.032} h={0.1} p={[0, 0.03, 0]} mat={m.masala} seg={14} />
                            <Cyl r={0.018} h={0.05} p={[0, 0.1, 0]} mat={m.masala} seg={10} />
                            <Cyl r={0.02} h={0.014} p={[0, 0.13, 0]} mat={m.cream50} seg={10} />
                        </group>
                    )),
                )}
            </group>
        </group>
    )
}
