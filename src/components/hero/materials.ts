/**
 * Materials for the hero set. Matte and soft, like clay, with brushed steel
 * as the only reflective surface. Every colour comes from lib/brand.ts.
 */
import * as THREE from 'three'
import { palette, spices } from '@/lib/brand'
import type { BowlSpec } from './layout'

const matte = (color: string, roughness = 0.92) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })

export function createMaterials()
{
    return {
        counterTop: matte(palette.red, 0.82),
        counterBase: matte(palette.cream300),
        drawer: matte(palette.cream200),
        wall: matte(palette.cream200),
        wallTrim: matte(palette.cream400),
        steel: new THREE.MeshStandardMaterial({ color: palette.cream50, roughness: 0.34, metalness: 0.72, envMapIntensity: 1.5 }),
        steelSoft: new THREE.MeshStandardMaterial({ color: palette.grey200, roughness: 0.45, metalness: 0.65, envMapIntensity: 1.3 }),
        stone: matte(palette.grey400, 0.96),
        wood: matte(spices.masala.hex, 0.85),
        woodLight: matte(palette.cream400, 0.88),
        black: matte(palette.black, 0.7),
        screen: matte(palette.grey900, 0.35),
        cream: matte(palette.cream50),
        paper: matte(palette.cream50, 0.98),
        red: matte(palette.red, 0.85),
        redDeep: matte(palette.red700, 0.85),
        ghee: matte(spices.ghee.hex),
        tandoor: matte(spices.tandoor.hex),
        chutney: matte(spices.chutney.hex),
        lassi: matte(spices.lassi.hex),
        masala: matte(spices.masala.hex),
        glow: new THREE.MeshBasicMaterial({ color: palette.cream50 }),
    }
}

export type SetMaterials = ReturnType<typeof createMaterials>

export function fillMaterial(materials: SetMaterials, fill: BowlSpec['fill']): THREE.Material
{
    if (fill === 'red')
        return materials.red
    if (fill === 'cream')
        return materials.cream
    return materials[fill]
}

export function fillColor(fill: BowlSpec['fill']): string
{
    if (fill === 'red')
        return palette.red
    if (fill === 'cream')
        return palette.cream50
    return spices[fill].hex
}
