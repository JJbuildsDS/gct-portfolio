// Shared matte materials and drawn textures for the hero scene.
// Colours come from lib/brandbook.ts only.
import * as THREE from 'three'
import { brand, scene } from '@/lib/brandbook'

const cache = new Map<string, THREE.MeshStandardMaterial>()

/** One matte material per colour, reused by every prop. */
export function matte(color: string, roughness = 0.86): THREE.MeshStandardMaterial {
    const key = `${color}/${roughness}`
    let m = cache.get(key)
    if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 })
        cache.set(key, m)
    }
    return m
}

let steelMaterial: THREE.MeshStandardMaterial | null = null
/** Brushed steel: the one reflective surface in the scene, kept soft. */
export function steel(): THREE.MeshStandardMaterial {
    if (!steelMaterial) steelMaterial = new THREE.MeshStandardMaterial({ color: scene.steel, roughness: 0.38, metalness: 0.85 })
    return steelMaterial
}

const SHADES_PATH =
    'M189.09,98.32c0,14.45-10.96,26.17-24.48,26.17s-24.48-11.72-24.48-22.72h-.26c0,11-10.96,22.72-24.48,22.72s-24.48-11.72-24.48-26.17z'

function canvas(w: number, h: number) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return [c, c.getContext('2d')!] as const
}

function texture(c: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
}

function drawShades(g: CanvasRenderingContext2D, x: number, y: number, width: number, color: string) {
    const k = width / 97.7
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    g.translate(-91.39, -98.32)
    g.fillStyle = color
    g.fill(new Path2D(SHADES_PATH))
    g.restore()
}

/** Brand book slide 39: the shades in a tight brick repeat. */
export function shadesPoster(ground: string, ink: string) {
    const [c, g] = canvas(384, 512)
    g.fillStyle = ground
    g.fillRect(0, 0, 384, 512)
    for (let row = 0; row < 12; row++) {
        for (let col = -1; col < 5; col++) {
            drawShades(g, col * 96 + (row % 2 ? 48 : 0) + 10, row * 44 + 12, 76, ink)
        }
    }
    return texture(c)
}

/** Brand book slide 37: the Curtain, two red curves around a cream centre. */
export function curtainPoster() {
    const [c, g] = canvas(384, 512)
    g.fillStyle = brand.cream
    g.fillRect(0, 0, 384, 512)
    g.fillStyle = brand.red
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(210, 250, 0, 512)
    g.closePath()
    g.fill()
    g.beginPath()
    g.moveTo(384, 0)
    g.quadraticCurveTo(174, 250, 384, 512)
    g.closePath()
    g.fill()
    drawShades(g, 144, 236, 96, brand.black)
    return texture(c)
}

/** A month of posts on the monitor: statics, carousels and reels as blocks. */
export function calendarScreen() {
    const [c, g] = canvas(512, 320)
    g.fillStyle = brand.cream
    g.fillRect(0, 0, 512, 320)
    g.fillStyle = brand.red
    g.fillRect(0, 0, 512, 44)
    drawShades(g, 20, 13, 62, brand.cream)
    const fills = [brand.cream300, brand.cream300, brand.red, brand.cream300, brand.black, brand.cream300, brand.red100]
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
            const i = row * 7 + col
            g.fillStyle = fills[(i * 5 + row) % fills.length]
            g.beginPath()
            g.roundRect(18 + col * 69, 60 + row * 62, 58, 50, 10)
            g.fill()
        }
    }
    return texture(c)
}

/** The striped arm of a film clapperboard. */
export function clapperStripes() {
    const [c, g] = canvas(256, 48)
    g.fillStyle = brand.black
    g.fillRect(0, 0, 256, 48)
    g.fillStyle = brand.cream
    for (let i = -1; i < 8; i++) {
        g.beginPath()
        g.moveTo(i * 44, 48)
        g.lineTo(i * 44 + 22, 48)
        g.lineTo(i * 44 + 46, 0)
        g.lineTo(i * 44 + 24, 0)
        g.closePath()
        g.fill()
    }
    return texture(c)
}

/** The desk clock shows the time in Delhi. Redrawn by the scene each minute. */
export function clockFace() {
    const [c, g] = canvas(256, 110)
    const tex = texture(c)
    const draw = (family: string) => {
        const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
        g.fillStyle = brand.black
        g.fillRect(0, 0, 256, 110)
        g.fillStyle = brand.cream
        g.font = `900 76px ${family}`
        g.font = `900 ${Math.floor(Math.min(76, (76 * 208) / g.measureText(time).width))}px ${family}`
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(time, 128, 59)
        tex.needsUpdate = true
    }
    return { tex, draw }
}
