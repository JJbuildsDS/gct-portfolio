'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { brand, sceneColours as c } from '@/lib/brand'
import { studio } from '@/content/studio'
import { Ball, Block, Board, Ring, Rod, Turned, Wire, matte, steel, useSag, useSignTexture, useStaticMerge } from './setParts'

/** Every looping motion in the set repeats inside this many seconds, so the pre-rendered loop joins cleanly. */
export const LOOP_SECONDS = 9.2
const TAU = Math.PI * 2
const beat = (t: number, cycles: number, phase = 0) => Math.sin((TAU * cycles * t) / LOOP_SECONDS + phase)

const steelLight = steel(c.steel)
const steelDark = steel(c.steelDark)

/* ------------------------------------------------------------------ ground */

function Pavement() {
    const kerb = useMemo(() => Array.from({ length: 10 }, (_, i) => i), [])
    return (
        <group>
            <Block size={[5.6, 0.3, 3.7]} radius={0.12} color={c.pavement} position={[0, -0.15, 0.05]} cast={false} />
            {/* Paving joints */}
            {[-1.86, -0.93, 0, 0.93, 1.86].map((x) => (
                <Block key={x} size={[0.02, 0.01, 3.3]} radius={0.004} color={c.pavementEdge} position={[x, 0.003, 0.05]} cast={false} />
            ))}
            {[-0.85, 0.3, 1.2].map((z) => (
                <Block key={z} size={[5.3, 0.01, 0.02]} radius={0.004} color={c.pavementEdge} position={[0, 0.003, z]} cast={false} />
            ))}
            {/* Painted kerb along the front edge */}
            {kerb.map((i) => (
                <Block
                    key={i}
                    size={[0.54, 0.16, 0.2]}
                    radius={0.035}
                    color={i % 2 ? brand.cream : brand.red}
                    position={[-2.52 + i * 0.56, -0.06, 1.98]}
                />
            ))}
        </group>
    )
}

/* ------------------------------------------------------------------- walls */

function DelhiClock({ fixedTime }: { fixedTime: boolean }) {
    const hour = useRef<THREE.Group>(null)
    const minute = useRef<THREE.Group>(null)
    const last = useRef(-1)
    useFrame(() => {
        // Delhi is UTC+5:30. The pre-rendered loop uses a fixed time so it joins cleanly.
        const now = fixedTime ? new Date(Date.UTC(2026, 0, 1, 14, 10)) : new Date()
        const stamp = Math.floor(now.getTime() / 15000)
        if (stamp === last.current) return
        last.current = stamp
        const minutes = now.getUTCHours() * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60 + 330
        if (minute.current) minute.current.rotation.z = -((minutes % 60) / 60) * TAU
        if (hour.current) hour.current.rotation.z = -(((minutes / 60) % 12) / 12) * TAU
    })
    return (
        <group>
            <Rod radius={0.2} height={0.05} color={brand.red} rotation={[Math.PI / 2, 0, 0]} />
            <Rod radius={0.165} height={0.052} color={brand.cream50} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.004]} cast={false} />
            <group ref={hour} userData={{ live: true }} position={[0, 0, 0.034]}>
                <Block size={[0.022, 0.09, 0.008]} radius={0.003} color={brand.black} position={[0, 0.04, 0]} cast={false} />
            </group>
            <group ref={minute} userData={{ live: true }} position={[0, 0, 0.04]}>
                <Block size={[0.016, 0.13, 0.008]} radius={0.003} color={brand.black} position={[0, 0.06, 0]} cast={false} />
            </group>
            <Ball radius={0.014} color={brand.red} position={[0, 0, 0.044]} cast={false} />
        </group>
    )
}

function Walls({ fixedTime }: { fixedTime: boolean }) {
    const roundel = useTexture('/gct/brand/gct-mark-full-colour.png')
    roundel.colorSpace = THREE.SRGBColorSpace
    roundel.anisotropy = 4

    const sign = useSignTexture(
        (g, w, h, family) => {
            g.fillStyle = brand.red
            g.fillRect(0, 0, w, h)
            g.strokeStyle = brand.cream
            g.lineWidth = 10
            g.strokeRect(18, 18, w - 36, h - 36)
            g.fillStyle = brand.cream
            g.textBaseline = 'middle'
            g.textAlign = 'center'
            g.font = `900 126px ${family}`
            g.fillText(studio.name.toUpperCase(), w / 2, h / 2 + 6)
        },
        1240,
        256,
        'sign',
    )

    const menu = useSignTexture(
        (g, w, h, family) => {
            g.fillStyle = brand.black
            g.fillRect(0, 0, w, h)
            g.fillStyle = brand.cream
            g.textBaseline = 'alphabetic'
            g.textAlign = 'left'
            g.font = `900 46px ${family}`
            studio.services.forEach((service, i) => {
                g.fillStyle = i === 0 ? brand.ghee : brand.cream
                g.fillText(service.name, 44, 96 + i * 82)
            })
        },
        512,
        512,
        'menu',
    )

    const poster = useSignTexture(
        (g, w, h) => {
            // The brand book's shades pattern: a tight brick repeat on red.
            g.fillStyle = brand.red
            g.fillRect(0, 0, w, h)
            g.fillStyle = brand.black
            const shade = (x: number, y: number, s: number) => {
                g.beginPath()
                g.roundRect(x, y, 34 * s, 5 * s, 2 * s)
                g.fill()
                g.beginPath()
                g.ellipse(x + 8.5 * s, y + 6 * s, 7.5 * s, 9 * s, 0, 0, Math.PI)
                g.fill()
                g.beginPath()
                g.ellipse(x + 25.5 * s, y + 6 * s, 7.5 * s, 9 * s, 0, 0, Math.PI)
                g.fill()
            }
            for (let row = 0; row < 9; row++) {
                for (let col = -1; col < 5; col++) shade(col * 92 + (row % 2 ? 46 : 0) + 14, row * 56 + 22, 2)
            }
        },
        384,
        512,
        'poster',
    )

    return (
        <group>
            {/* Back wall and the short return on the left, like a corner of a lane */}
            <Block size={[4.2, 3.2, 0.24]} radius={0.06} color={c.wall} position={[-0.62, 1.6, -1.62]} />
            <Block size={[0.24, 3.2, 1.5]} radius={0.06} color={c.wallShade} position={[-2.6, 1.6, -0.99]} />
            {/* Painted dado band */}
            <Block size={[4.22, 0.62, 0.26]} radius={0.05} color={brand.red} position={[-0.62, 0.31, -1.62]} cast={false} />
            <Block size={[0.26, 0.62, 1.52]} radius={0.05} color={brand.red700} position={[-2.6, 0.31, -0.99]} cast={false} />
            <Block size={[4.24, 0.05, 0.28]} radius={0.02} color={brand.cream} position={[-0.62, 0.645, -1.62]} cast={false} />
            {/* Coping */}
            <Block size={[4.34, 0.1, 0.34]} radius={0.04} color={c.pavementEdge} position={[-0.62, 3.25, -1.62]} />
            <Block size={[0.34, 0.1, 1.6]} radius={0.04} color={c.pavementEdge} position={[-2.6, 3.25, -0.99]} />

            {/* Hand-painted shop board */}
            <group position={[0.12, 2.82, -1.47]}>
                <Block size={[2.5, 0.56, 0.06]} radius={0.025} color={brand.red} />
                <Board texture={sign} size={[2.42, 0.5]} fallback={brand.red} position={[0, 0, 0.034]} />
            </group>

            {/* Roundel plate, menu of services and a pasted poster */}
            <group position={[-1.82, 2.68, -1.485]}>
                <Rod radius={0.36} height={0.05} color={brand.cream} rotation={[Math.PI / 2, 0, 0]} />
                <mesh position={[0, 0, 0.028]}>
                    <circleGeometry args={[0.33, 48]} />
                    <meshStandardMaterial map={roundel} roughness={0.9} transparent />
                </mesh>
            </group>
            <group position={[-1.94, 1.74, -1.48]} rotation={[0, 0, -0.03]}>
                <Block size={[0.78, 0.8, 0.05]} radius={0.02} color={c.woodDark} />
                <Board texture={menu} size={[0.7, 0.72]} fallback={brand.black} position={[0, 0, 0.03]} />
            </group>
            <group position={[-2.47, 1.75, -0.86]} rotation={[0, Math.PI / 2, 0.035]}>
                <Board texture={poster} size={[0.62, 0.82]} fallback={brand.red} />
            </group>

            {/* Clock that keeps Delhi time */}
            <group position={[1.12, 1.56, -1.47]}>
                <DelhiClock fixedTime={fixedTime} />
            </group>

            {/* Meter box with its tangle */}
            <group position={[-2.46, 2.62, -0.6]} rotation={[0, Math.PI / 2, 0]}>
                <Block size={[0.3, 0.38, 0.12]} radius={0.03} color={c.steelDark} />
                <Rod radius={0.07} height={0.02} color={brand.cream50} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0.065]} cast={false} />
                <Block size={[0.16, 0.05, 0.02]} radius={0.008} color={brand.black} position={[0, -0.1, 0.065]} cast={false} />
            </group>

            {/* Shelf with a radio and steel tiffin */}
            <group position={[1.08, 1.02, -1.42]}>
                <Block size={[0.72, 0.045, 0.24]} radius={0.015} color={c.wood} />
                <group position={[-0.14, 0.13, 0.01]}>
                    <Block size={[0.3, 0.2, 0.12]} radius={0.035} color={brand.cream} />
                    <Rod radius={0.055} height={0.01} color={brand.black} rotation={[Math.PI / 2, 0, 0]} position={[-0.06, 0, 0.062]} cast={false} />
                    <Block size={[0.09, 0.025, 0.01]} radius={0.005} color={brand.red} position={[0.08, 0.04, 0.062]} cast={false} />
                    <Rod radius={0.006} height={0.26} material={steelDark} position={[0.12, 0.2, -0.03]} rotation={[0, 0, -0.35]} />
                </group>
                {[0, 1, 2].map((i) => (
                    <Rod key={i} radius={0.075} height={0.075} material={steelLight} position={[0.2, 0.062 + i * 0.08, 0.01]} />
                ))}
                <Ring radius={0.05} tube={0.007} material={steelDark} position={[0.2, 0.31, 0.01]} />
            </group>
        </group>
    )
}

/* -------------------------------------------------------------------- cart */

function Wheel(props: { position: [number, number, number] }) {
    const spokes = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI), [])
    return (
        <group position={props.position}>
            <Ring radius={0.36} tube={0.055} color={c.rubber} />
            <Ring radius={0.31} tube={0.022} color={brand.red} />
            {spokes.map((angle) => (
                <Block key={angle} size={[0.62, 0.022, 0.022]} radius={0.01} material={steelDark} rotation={[0, 0, angle]} cast={false} />
            ))}
            <Rod radius={0.06} height={0.12} color={brand.red} rotation={[Math.PI / 2, 0, 0]} />
        </group>
    )
}

function Skewer({ z, phase }: { z: number; phase: number }) {
    return (
        <group position={[0, 0.115, z]}>
            <Rod radius={0.008} height={0.62} material={steelDark} rotation={[0, 0, Math.PI / 2]} cast={false} />
            {[-0.18, -0.08, 0.02, 0.12].map((x, i) => (
                <Block
                    key={x}
                    size={[0.075, 0.068, 0.07]}
                    radius={0.022}
                    color={(i + phase) % 3 === 0 ? c.tikkaChar : c.tikka}
                    position={[x, 0, 0]}
                    rotation={[0.3 * i + phase, 0, 0]}
                />
            ))}
        </group>
    )
}

function Grill() {
    const glow = useRef<THREE.MeshStandardMaterial>(null)
    const light = useRef<THREE.PointLight>(null)
    useFrame(({ clock }) => {
        const t = clock.elapsedTime
        const flicker = 1.6 + beat(t, 7) * 0.25 + beat(t, 13, 1.3) * 0.18
        if (glow.current) glow.current.emissiveIntensity = flicker
        if (light.current) light.current.intensity = 0.5 + flicker * 0.22
    })
    return (
        <group>
            <Block size={[0.78, 0.18, 0.46]} radius={0.04} color={c.charcoal} position={[0, 0.02, 0]} />
            {[-0.33, 0.33].map((x) => (
                <Rod key={x} radius={0.02} height={0.14} color={c.charcoal} position={[x, -0.13, 0.17]} />
            ))}
            <mesh position={[0, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.68, 0.36]} />
                <meshStandardMaterial ref={glow} color={c.tikkaChar} emissive={c.ember} emissiveIntensity={1.6} roughness={1} />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <Ball key={i} radius={0.035} color={i % 2 ? c.charcoal : c.tikkaChar} position={[-0.27 + i * 0.09, 0.118, i % 2 ? 0.07 : -0.08]} squash={[1, 0.6, 1]} cast={false} />
            ))}
            <pointLight ref={light} position={[0, 0.35, 0]} color={c.ember} intensity={0.9} distance={1.6} decay={2} />
            <group position={[0, 0.06, 0]}>
                <Skewer z={-0.12} phase={0} />
                <Skewer z={0} phase={1} />
                <Skewer z={0.12} phase={2} />
            </group>
        </group>
    )
}

/** The shared plate. It is shown and never named. */
function Plate() {
    const pieces: [number, number, number][] = [
        [-0.07, 0, -0.03],
        [0.02, 0, -0.07],
        [0.08, 0, 0.0],
        [-0.02, 0, 0.03],
        [0.03, 0.055, -0.02],
        [-0.045, 0.05, -0.015],
    ]
    return (
        <group>
            <Turned profile={[[0, 0], [0.2, 0], [0.235, 0.02], [0.24, 0.035]]} material={steelLight} />
            {pieces.map((p, i) => (
                <Block key={i} size={[0.085, 0.07, 0.075]} radius={0.024} color={i % 4 === 1 ? c.tikkaChar : c.tikka} position={[p[0], 0.05 + p[1], p[2]]} rotation={[0.2 * i, 0.9 * i, 0.15 * i]} />
            ))}
            {[0, 1, 2].map((i) => (
                <Ring key={i} radius={0.045 - i * 0.008} tube={0.008} color={c.onion} position={[0.12 - i * 0.012, 0.03 + i * 0.012, 0.1 - i * 0.02]} rotation={[Math.PI / 2 - 0.25 * i, 0, 0]} />
            ))}
            <Ball radius={0.04} color={c.lemon} position={[-0.13, 0.04, 0.09]} squash={[1, 0.6, 0.7]} />
            <Turned profile={[[0, 0], [0.035, 0], [0.055, 0.04]]} material={steelDark} position={[-0.12, 0.012, -0.11]} />
            <Rod radius={0.046} height={0.008} color={brand.chutney} position={[-0.12, 0.045, -0.11]} cast={false} />
        </group>
    )
}

function Canopy() {
    const stripes = useMemo(() => Array.from({ length: 8 }, (_, i) => i), [])
    const garland = useSag([-1.06, 1.94, 0.56], [1.06, 1.94, 0.56], 0.34)
    const flowers = useMemo(() => garland.getSpacedPoints(26), [garland])
    const bulbsCurve = useSag([-1.16, 2.02, 0.7], [1.16, 2.02, 0.7], 0.12)
    const bulbs = useMemo(() => bulbsCurve.getSpacedPoints(8).slice(1, 8), [bulbsCurve])
    const bulbRefs = useRef<(THREE.Group | null)[]>([])
    const charm = useRef<THREE.Group>(null)
    useFrame(({ clock }) => {
        const t = clock.elapsedTime
        bulbRefs.current.forEach((bulb, i) => {
            if (bulb) bulb.rotation.z = beat(t, 3, i * 0.9) * 0.1
        })
        if (charm.current) charm.current.rotation.z = beat(t, 2, 0.4) * 0.12
    })
    return (
        <group>
            {[[-1.08, -0.5], [1.08, -0.5], [-1.08, 0.5], [1.08, 0.5]].map(([x, z]) => (
                <Rod key={`${x}${z}`} radius={0.028} height={1.22} color={c.woodDark} position={[x, 1.51, z]} />
            ))}
            {/* Striped awning, tilted to the front */}
            <group position={[0, 2.16, 0.02]} rotation={[0.13, 0, 0]}>
                {stripes.map((i) => (
                    <Block key={i} size={[0.3, 0.07, 1.42]} radius={0.028} color={i % 2 ? brand.cream : brand.red} position={[-1.05 + i * 0.3, 0, 0]} />
                ))}
                {/* Scalloped edge */}
                {stripes.map((i) => (
                    <Rod key={`s${i}`} radius={0.15} height={0.05} color={i % 2 ? brand.cream : brand.red} position={[-1.05 + i * 0.3, -0.075, 0.71]} rotation={[Math.PI / 2, 0, 0]} />
                ))}
            </group>
            {/* Marigold garland */}
            {flowers.map((p, i) => (
                <Ball key={i} radius={0.045} color={i % 3 === 1 ? brand.tandoor : brand.ghee} position={[p.x, p.y, p.z]} squash={[1, 0.85, 1]} cast={false} />
            ))}
            {/* String of bulbs */}
            <Wire from={[-1.16, 2.02, 0.7]} to={[1.16, 2.02, 0.7]} sag={0.12} radius={0.007} color={c.rubber} />
            {bulbs.map((p, i) => (
                <group key={i} userData={{ live: true }} position={[p.x, p.y, p.z]} ref={(node) => { bulbRefs.current[i] = node }}>
                    <Rod radius={0.018} height={0.04} color={c.rubber} position={[0, -0.02, 0]} cast={false} />
                    <Ball radius={0.042} material={matte(c.bulb, { emissive: c.bulb, emissiveIntensity: 1.1, roughness: 0.6 })} position={[0, -0.075, 0]} cast={false} />
                </group>
            ))}
            {/* Lemon and chillies on a thread, hung for luck */}
            <group ref={charm} userData={{ live: true }} position={[0.72, 1.92, 0.66]}>
                <Rod radius={0.004} height={0.24} color={c.rubber} position={[0, -0.12, 0]} cast={false} />
                <Ball radius={0.05} color={c.lemon} position={[0, -0.27, 0]} squash={[1, 0.85, 1]} />
                {[-0.03, 0, 0.03].map((x, i) => (
                    <Rod key={x} radius={[0.012, 0.004]} height={0.12} color={brand.chutney} position={[x, -0.37 - (i % 2) * 0.01, 0]} rotation={[0, 0, x * 5]} />
                ))}
            </group>
        </group>
    )
}

function Steam({ position }: { position: [number, number, number] }) {
    const puffs = useRef<(THREE.Mesh | null)[]>([])
    const material = useMemo(() => new THREE.MeshBasicMaterial({ color: brand.cream50, transparent: true, opacity: 0.5, depthWrite: false }), [])
    useFrame(({ clock }) => {
        const t = clock.elapsedTime
        puffs.current.forEach((puff, i) => {
            if (!puff) return
            // Each puff rises once per loop third, offset from its neighbours.
            const life = (((t / LOOP_SECONDS) * 3 + i / 3) % 1 + 1) % 1
            puff.position.set(Math.sin(life * 5 + i) * 0.04, life * 0.5, 0)
            const s = 0.5 + life * 0.9
            puff.scale.setScalar(s)
            ;(puff.material as THREE.MeshBasicMaterial).opacity = 0.42 * Math.sin(life * Math.PI)
        })
    })
    return (
        <group position={position} userData={{ live: true }}>
            {[0, 1, 2].map((i) => (
                <mesh key={i} ref={(node) => { puffs.current[i] = node }} material={material.clone()}>
                    <sphereGeometry args={[0.07, 12, 10]} />
                </mesh>
            ))}
        </group>
    )
}

function Cart() {
    const front = useSignTexture(
        (g, w, h) => {
            // The shades mark, once, big, in the space between the wheels.
            g.fillStyle = brand.red
            g.fillRect(0, 0, w, h)
            g.strokeStyle = brand.cream
            g.lineWidth = 8
            g.strokeRect(14, 14, w - 28, h - 28)
            const cx = w / 2
            g.fillStyle = brand.black
            g.beginPath()
            g.roundRect(cx - 104, 44, 208, 22, 6)
            g.fill()
            for (const side of [-1, 1]) {
                g.beginPath()
                g.ellipse(cx + side * 52, 62, 46, 50, 0, 0, Math.PI)
                g.fill()
            }
        },
        1024,
        152,
        'cart-front',
    )
    return (
        <group position={[0.22, 0, -0.42]}>
            {/* Deck and frame */}
            <Block size={[2.3, 0.1, 1.12]} radius={0.04} color={c.wood} position={[0, 0.86, 0]} />
            <Block size={[2.24, 0.36, 0.06]} radius={0.025} color={brand.red} position={[0, 0.64, 0.5]} />
            <Board texture={front} size={[2.16, 0.32]} fallback={brand.red} position={[0, 0.64, 0.532]} />
            <Block size={[2.24, 0.36, 0.06]} radius={0.025} color={c.woodDark} position={[0, 0.64, -0.5]} />
            <Block size={[0.06, 0.36, 1.0]} radius={0.025} color={c.woodDark} position={[-1.1, 0.64, 0]} />
            <Block size={[0.06, 0.36, 1.0]} radius={0.025} color={c.woodDark} position={[1.1, 0.64, 0]} />
            <Block size={[2.1, 0.05, 0.9]} radius={0.02} color={c.woodDark} position={[0, 0.42, 0]} />
            <Rod radius={0.03} height={1.5} material={steelDark} position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <Wheel position={[-0.7, 0.42, 0.66]} />
            <Wheel position={[0.7, 0.42, 0.66]} />
            <Wheel position={[-0.7, 0.42, -0.66]} />
            <Wheel position={[0.7, 0.42, -0.66]} />
            {/* Push handle */}
            <Rod radius={0.025} height={1.0} color={c.woodDark} position={[1.42, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]} />
            {[-0.46, 0.46].map((z) => (
                <Rod key={z} radius={0.022} height={0.42} color={c.woodDark} position={[1.26, 0.94, z]} rotation={[0, 0, Math.PI / 2 - 0.2]} />
            ))}

            <Canopy />

            {/* On the deck, left to right: grill, the plate, plates and bottles, kettle */}
            <group position={[-0.62, 1.03, -0.06]}>
                <Grill />
            </group>
            <Steam position={[-0.62, 1.22, -0.06]} />
            {/* Hand fan for the coals */}
            <group position={[-0.98, 0.93, 0.36]} rotation={[-Math.PI / 2, 0, 0.5]}>
                <Rod radius={0.11} height={0.012} color={c.naan} rotation={[Math.PI / 2, 0, 0]} />
                <Rod radius={0.012} height={0.16} color={c.woodDark} position={[0, -0.17, 0]} />
            </group>
            <group position={[0.06, 0.912, 0.2]}>
                <Plate />
            </group>
            {/* Stack of steel plates */}
            {[0, 1, 2, 3, 4].map((i) => (
                <Turned key={i} profile={[[0, 0], [0.13, 0], [0.155, 0.018]]} material={i % 2 ? steelDark : steelLight} position={[0.5, 0.912 + i * 0.016, -0.26]} />
            ))}
            {/* Squeeze bottles */}
            <Turned profile={[[0, 0], [0.045, 0], [0.045, 0.14], [0.03, 0.17], [0.008, 0.23]]} color={brand.red} position={[0.44, 0.912, 0.3]} />
            <Turned profile={[[0, 0], [0.045, 0], [0.045, 0.14], [0.03, 0.17], [0.008, 0.23]]} color={brand.chutney} position={[0.56, 0.912, 0.36]} />
            {/* Masala tins */}
            {[0, 1].map((i) => (
                <group key={i} position={[0.36 + i * 0.13, 0.912, 0.02]}>
                    <Rod radius={0.045} height={0.1} material={steelLight} position={[0, 0.05, 0]} />
                    <Rod radius={0.048} height={0.022} color={i ? brand.ghee : brand.red} position={[0, 0.11, 0]} />
                </group>
            ))}
            {/* Kettle on a small burner, with a stack of clay cups */}
            <group position={[0.84, 0.912, -0.12]}>
                <Rod radius={0.12} height={0.05} color={c.charcoal} position={[0, 0.025, 0]} />
                <Turned profile={[[0, 0], [0.12, 0], [0.135, 0.1], [0.1, 0.19], [0.06, 0.2]]} material={steelLight} position={[0, 0.05, 0]} />
                <Rod radius={[0.016, 0.03]} height={0.16} material={steelLight} position={[0.15, 0.17, 0]} rotation={[0, 0, -0.9]} />
                <Ring radius={0.07} tube={0.011} color={c.charcoal} position={[0, 0.27, 0]} />
                <Ball radius={0.022} color={c.charcoal} position={[0, 0.262, 0]} />
            </group>
            <Steam position={[0.99, 1.2, -0.12]} />
            {[0, 1, 2].map((i) => (
                <Turned key={i} profile={[[0, 0], [0.032, 0], [0.045, 0.07]]} color={c.clay} position={[0.86, 0.912 + i * 0.035, 0.3]} />
            ))}
            <Turned profile={[[0, 0], [0.032, 0], [0.045, 0.07]]} color={c.clay} position={[0.98, 0.912, 0.36]} />
        </group>
    )
}

/* ------------------------------------------------------------ around the cart */

function Tandoor() {
    const glow = useRef<THREE.MeshStandardMaterial>(null)
    useFrame(({ clock }) => {
        if (glow.current) glow.current.emissiveIntensity = 1.5 + beat(clock.elapsedTime, 5, 0.7) * 0.3
    })
    return (
        <group position={[-1.78, 0, -0.72]}>
            <Turned
                profile={[[0, 0], [0.4, 0], [0.47, 0.18], [0.5, 0.5], [0.44, 0.82], [0.3, 0.98], [0.26, 1.0], [0.24, 0.96]]}
                color={c.clay}
            />
            <Ring radius={0.47} tube={0.03} color={c.clayDark} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <Ring radius={0.49} tube={0.03} color={c.clayDark} position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <mesh position={[0, 0.93, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.25, 32]} />
                <meshStandardMaterial ref={glow} color={c.tikkaChar} emissive={c.ember} emissiveIntensity={1.5} roughness={1} />
            </mesh>
            <pointLight position={[0, 1.2, 0]} color={c.ember} intensity={0.7} distance={1.5} decay={2} />
            {/* Two iron rods resting in the mouth */}
            <Rod radius={0.011} height={1.0} material={steelDark} position={[0.1, 1.28, 0.02]} rotation={[0.1, 0, -0.22]} />
            <Rod radius={0.011} height={1.0} material={steelDark} position={[-0.06, 1.3, -0.04]} rotation={[-0.12, 0, 0.16]} />
            {/* Bread on a steel plate beside it */}
            <group position={[0.62, 0, 0.5]}>
                <Stool color={brand.cream} />
                <Turned profile={[[0, 0], [0.17, 0], [0.2, 0.02]]} material={steelLight} position={[0, 0.46, 0]} />
                {[0, 1, 2].map((i) => (
                    <Ball key={i} radius={0.15} color={c.naan} position={[0.01 * i, 0.49 + i * 0.022, 0]} squash={[1, 0.1, 0.78]} rotation={[0, i * 0.8, 0]} />
                ))}
            </group>
        </group>
    )
}

function Stool({ color }: { color: string }) {
    return (
        <group>
            <Turned profile={[[0.2, 0], [0.19, 0.02], [0.15, 0.4], [0.17, 0.44], [0.17, 0.46], [0, 0.46]]} color={color} />
            <Ring radius={0.165} tube={0.014} color={color} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} />
        </group>
    )
}

function GasCylinder() {
    return (
        <group position={[1.82, 0, -1.0]}>
            <Turned profile={[[0, 0], [0.2, 0], [0.22, 0.06], [0.22, 0.5], [0.14, 0.62], [0.07, 0.64]]} color={brand.red} />
            <Ring radius={0.19} tube={0.02} color={brand.red700} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <Ring radius={0.12} tube={0.016} color={brand.red700} position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} />
            {[0, 1, 2].map((i) => (
                <Rod key={i} radius={0.012} height={0.1} color={brand.red700} position={[Math.cos((i * TAU) / 3) * 0.12, 0.66, Math.sin((i * TAU) / 3) * 0.12]} />
            ))}
            <Rod radius={0.03} height={0.07} material={steelDark} position={[0, 0.67, 0]} />
            <Wire from={[1.82 - 1.82, 0.7, 0]} to={[-0.62, 0.72, 0.42]} sag={0.5} radius={0.014} color={brand.tandoor} />
        </group>
    )
}

function SodaCrate() {
    return (
        <group position={[2.12, 0, -0.2]} rotation={[0, -0.25, 0]}>
            <Block size={[0.56, 0.06, 0.4]} radius={0.02} color={c.wood} position={[0, 0.03, 0]} />
            {[-0.17, 0.17].map((z) => (
                <Block key={z} size={[0.56, 0.07, 0.04]} radius={0.015} color={c.wood} position={[0, 0.2, z + (z > 0 ? 0.01 : -0.01)]} />
            ))}
            {[-0.26, 0.26].map((x) => (
                <Block key={x} size={[0.04, 0.26, 0.4]} radius={0.015} color={c.woodDark} position={[x, 0.15, 0]} />
            ))}
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <group key={i} position={[-0.16 + (i % 3) * 0.16, 0.06, i < 3 ? -0.08 : 0.08]}>
                    <Turned profile={[[0, 0], [0.045, 0], [0.048, 0.17], [0.022, 0.26], [0.022, 0.33]]} material={matte(brand.chutney, { roughness: 0.35 })} segments={16} />
                    <Rod radius={0.026} height={0.02} color={i % 2 ? brand.red : brand.ghee} position={[0, 0.34, 0]} cast={false} />
                </group>
            ))}
        </group>
    )
}

function WaterPot() {
    return (
        <group position={[-2.08, 0, 0.42]}>
            {[0, 1, 2].map((i) => (
                <Rod
                    key={i}
                    radius={0.022}
                    height={0.56}
                    color={c.woodDark}
                    position={[Math.cos((i * TAU) / 3) * 0.17, 0.27, Math.sin((i * TAU) / 3) * 0.17]}
                    rotation={[Math.sin((i * TAU) / 3) * -0.22, 0, Math.cos((i * TAU) / 3) * 0.22]}
                />
            ))}
            <Ring radius={0.15} tube={0.02} color={c.woodDark} position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} />
            <Turned profile={[[0, 0.5], [0.16, 0.52], [0.27, 0.72], [0.24, 0.92], [0.12, 1.0], [0.13, 1.04]]} color={c.clay} />
            <Turned profile={[[0, 0], [0.05, 0], [0.058, 0.11]]} material={steelLight} position={[0, 1.15, 0]} rotation={[Math.PI, 0, 0]} />
        </group>
    )
}

function Pole() {
    const kite = useRef<THREE.Group>(null)
    useFrame(({ clock }) => {
        if (kite.current) {
            kite.current.rotation.z = 0.5 + beat(clock.elapsedTime, 2) * 0.08
            kite.current.rotation.y = beat(clock.elapsedTime, 3, 1) * 0.15
        }
    })
    const kiteShape = useMemo(() => {
        const shape = new THREE.Shape()
        shape.moveTo(0, 0.24)
        shape.lineTo(0.19, 0)
        shape.lineTo(0, -0.26)
        shape.lineTo(-0.19, 0)
        shape.closePath()
        return shape
    }, [])
    return (
        <group position={[2.42, 0, -1.42]}>
            <Rod radius={[0.055, 0.075]} height={3.9} color={c.woodDark} position={[0, 1.95, 0]} />
            <Block size={[0.9, 0.07, 0.07]} radius={0.02} color={c.woodDark} position={[0, 3.6, 0]} />
            {[-0.36, 0, 0.36].map((x) => (
                <Rod key={x} radius={0.03} height={0.08} color={brand.cream50} position={[x, 3.67, 0]} />
            ))}
            <Block size={[0.3, 0.36, 0.2]} radius={0.04} color={c.steelDark} position={[0, 2.95, 0.12]} />
            {/* Wires sagging back to the wall, and one that wanders off */}
            <Wire from={[-0.36, 3.7, 0]} to={[-4.6, 3.34, 0.24]} sag={0.34} color={c.rubber} />
            <Wire from={[0, 3.7, 0]} to={[-4.9, 2.8, 0.86]} sag={0.6} color={c.rubber} />
            <Wire from={[0, 2.9, 0.2]} to={[-1.05, 2.98, -0.04]} sag={0.26} color={c.rubber} />
            {/* A kite caught on the wire */}
            <group ref={kite} userData={{ live: true }} position={[-1.35, 3.34, 0.02]} rotation={[0, 0, 0.5]}>
                <mesh castShadow>
                    <shapeGeometry args={[kiteShape]} />
                    <meshStandardMaterial color={c.kite} side={THREE.DoubleSide} roughness={0.9} />
                </mesh>
                <Block size={[0.012, 0.5, 0.012]} radius={0.004} color={brand.cream} cast={false} />
                <Block size={[0.38, 0.012, 0.012]} radius={0.004} color={brand.cream} cast={false} />
                <Wire from={[0, -0.26, 0]} to={[0.12, -0.72, 0.02]} sag={-0.06} radius={0.006} color={brand.cream} />
            </group>
        </group>
    )
}

function BatAndBall() {
    return (
        <group position={[-2.36, 0, 0.02]}>
            <group rotation={[0, 0.4, -0.2]} position={[0, 0.02, 0]}>
                <Block size={[0.13, 0.62, 0.05]} radius={0.022} color={c.naan} position={[0, 0.31, 0]} />
                <Rod radius={0.022} height={0.3} color={brand.red} position={[0, 0.76, 0]} />
            </group>
            <Ball radius={0.06} color={brand.red} position={[0.24, 0.06, 0.16]} />
        </group>
    )
}

function Plant() {
    return (
        <group position={[1.55, 0, -1.28]}>
            <Turned profile={[[0, 0], [0.13, 0], [0.17, 0.22], [0.18, 0.24]]} color={brand.cream} />
            <Rod radius={0.16} height={0.02} color={c.woodDark} position={[0, 0.22, 0]} cast={false} />
            {[0, 1, 2, 3, 4].map((i) => (
                <Ball
                    key={i}
                    radius={0.11}
                    color={brand.chutney}
                    position={[Math.cos(i * 1.3) * 0.09, 0.36 + (i % 3) * 0.1, Math.sin(i * 1.3) * 0.09]}
                    squash={[1, 0.55, 0.7]}
                    rotation={[0.5, i * 1.3, 0.3]}
                />
            ))}
        </group>
    )
}

export function StreetSet({ fixedTime = false }: { fixedTime?: boolean }) {
    const root = useStaticMerge()
    return (
        <group ref={root}>
            <Pavement />
            <Walls fixedTime={fixedTime} />
            <Cart />
            <Tandoor />
            <GasCylinder />
            <SodaCrate />
            <WaterPot />
            <Pole />
            <BatAndBall />
            <Plant />
            {/* A red stool out front, with newspapers on it */}
            <group position={[2.05, 0, 1.05]}>
                <Stool color={brand.red} />
                <Block size={[0.26, 0.05, 0.2]} radius={0.012} color={brand.cream50} position={[0, 0.485, 0]} rotation={[0, 0.3, 0]} />
                <Block size={[0.27, 0.012, 0.03]} radius={0.004} color={brand.red} position={[0, 0.513, 0]} rotation={[0, 0.3, 0]} cast={false} />
            </group>
        </group>
    )
}
