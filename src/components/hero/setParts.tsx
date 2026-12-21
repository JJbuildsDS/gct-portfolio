'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'

/* Shared matte materials, one per colour, so the set stays at a handful of shader programs. */
const cache = new Map<string, THREE.MeshStandardMaterial>()

export function matte(color: string, options: { roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number } = {}) {
    const key = `${color}|${options.roughness ?? 0.92}|${options.metalness ?? 0}|${options.emissive ?? ''}|${options.emissiveIntensity ?? 0}`
    let material = cache.get(key)
    if (!material) {
        material = new THREE.MeshStandardMaterial({
            color,
            roughness: options.roughness ?? 0.92,
            metalness: options.metalness ?? 0,
            emissive: options.emissive ?? '#000000',
            emissiveIntensity: options.emissiveIntensity ?? 0,
        })
        cache.set(key, material)
    }
    return material
}

export const steel = (color: string) => matte(color, { roughness: 0.38, metalness: 0.55 })

type GroupProps = ThreeElements['group']

/** A box with soft edges. Everything in the set is built from these, cylinders and turned shapes. */
export function Block({
    size,
    color,
    radius = 0.04,
    material,
    cast = true,
    receive = true,
    ...rest
}: { size: [number, number, number]; color?: string; radius?: number; material?: THREE.Material; cast?: boolean; receive?: boolean } & Omit<GroupProps, 'children'>) {
    const r = Math.min(radius, Math.min(...size) / 2 - 0.001)
    return (
        <group {...rest}>
            <RoundedBox args={size} radius={r} smoothness={3} castShadow={cast} receiveShadow={receive} material={material ?? matte(color ?? '#ffffff')} />
        </group>
    )
}

export function Rod({
    radius,
    height,
    color,
    material,
    segments = 20,
    cast = true,
    ...rest
}: { radius: number | [number, number]; height: number; color?: string; material?: THREE.Material; segments?: number; cast?: boolean } & Omit<GroupProps, 'children'>) {
    const [top, bottom] = Array.isArray(radius) ? radius : [radius, radius]
    return (
        <group {...rest}>
            <mesh castShadow={cast} receiveShadow material={material ?? matte(color ?? '#ffffff')}>
                <cylinderGeometry args={[top, bottom, height, segments]} />
            </mesh>
        </group>
    )
}

export function Ball({
    radius,
    color,
    material,
    squash = [1, 1, 1],
    cast = true,
    ...rest
}: { radius: number; color?: string; material?: THREE.Material; squash?: [number, number, number]; cast?: boolean } & Omit<GroupProps, 'children'>) {
    return (
        <group {...rest}>
            <mesh castShadow={cast} receiveShadow scale={squash} material={material ?? matte(color ?? '#ffffff')}>
                <sphereGeometry args={[radius, 24, 16]} />
            </mesh>
        </group>
    )
}

/** A shape turned on a lathe from a list of [radius, height] points, for pots, stools, bottles and cups. */
export function Turned({
    profile,
    color,
    material,
    segments = 28,
    cast = true,
    ...rest
}: { profile: [number, number][]; color?: string; material?: THREE.Material; segments?: number; cast?: boolean } & Omit<GroupProps, 'children'>) {
    const geometry = useMemo(() => {
        const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)))
        const points = curve.getPoints(Math.max(12, profile.length * 5))
        points[0].x = Math.max(points[0].x, 0)
        const lathe = new THREE.LatheGeometry(points, segments)
        lathe.computeVertexNormals()
        return lathe
    }, [profile, segments])
    useEffect(() => () => geometry.dispose(), [geometry])
    const source = material ?? matte(color ?? '#ffffff')
    const doubleSided = useMemo(() => {
        const copy = (source as THREE.MeshStandardMaterial).clone()
        copy.side = THREE.DoubleSide
        return copy
    }, [source])
    return (
        <group {...rest}>
            <mesh castShadow={cast} receiveShadow geometry={geometry} material={doubleSided} />
        </group>
    )
}

export function Ring({
    radius,
    tube,
    color,
    material,
    ...rest
}: { radius: number; tube: number; color?: string; material?: THREE.Material } & Omit<GroupProps, 'children'>) {
    return (
        <group {...rest}>
            <mesh castShadow receiveShadow material={material ?? matte(color ?? '#ffffff')}>
                <torusGeometry args={[radius, tube, 10, 28]} />
            </mesh>
        </group>
    )
}

/** A sagging line between two points: wires, garlands and strings of bulbs hang on these. */
export function useSag(from: [number, number, number], to: [number, number, number], sag: number) {
    return useMemo(() => {
        const a = new THREE.Vector3(...from)
        const b = new THREE.Vector3(...to)
        const mid = a.clone().lerp(b, 0.5)
        mid.y -= sag
        return new THREE.QuadraticBezierCurve3(a, mid, b)
    }, [from, to, sag])
}

export function Wire({ from, to, sag, radius = 0.012, color }: { from: [number, number, number]; to: [number, number, number]; sag: number; radius?: number; color: string }) {
    const curve = useSag(from, to, sag)
    const geometry = useMemo(() => new THREE.TubeGeometry(curve, 24, radius, 6, false), [curve, radius])
    useEffect(() => () => geometry.dispose(), [geometry])
    return <mesh geometry={geometry} material={matte(color)} castShadow />
}

/**
 * Text painted onto a canvas in the page's own display typeface, used for the
 * hand-painted boards in the set. Waits for the web font so the board never
 * shows a fallback face.
 */
export function useSignTexture(
    draw: (context: CanvasRenderingContext2D, width: number, height: number, family: string) => void,
    width: number,
    height: number,
    key: string,
) {
    const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null)
    useEffect(() => {
        let cancelled = false
        let made: THREE.CanvasTexture | null = null
        const family = getComputedStyle(document.documentElement).getPropertyValue('--font-unbounded').trim() || 'sans-serif'
        const paint = () => {
            if (cancelled) return
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const context = canvas.getContext('2d')
            if (!context) return
            draw(context, width, height, family)
            made = new THREE.CanvasTexture(canvas)
            made.colorSpace = THREE.SRGBColorSpace
            made.anisotropy = 4
            setTexture(made)
        }
        const fonts = document.fonts
        if (fonts?.load) {
            fonts.load(`900 64px ${family}`).then(paint, paint)
        }
        else paint()
        return () => {
            cancelled = true
            made?.dispose()
        }
        // The draw callback is stable per key.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, width, height])
    return texture
}

export function Board({
    texture,
    size,
    fallback,
    ...rest
}: { texture: THREE.Texture | null; size: [number, number]; fallback: string } & Omit<GroupProps, 'children'>) {
    const material = useMemo(() => {
        const m = new THREE.MeshStandardMaterial({ color: texture ? '#ffffff' : fallback, map: texture ?? null, roughness: 0.9 })
        return m
    }, [texture, fallback])
    useEffect(() => () => material.dispose(), [material])
    return (
        <group {...rest}>
            <mesh material={material} receiveShadow>
                <planeGeometry args={size} />
            </mesh>
        </group>
    )
}

export function Group({ children, ...rest }: GroupProps & { children: ReactNode }) {
    return <group {...rest}>{children}</group>
}
