/**
 * Shapes for the hero set, built in code so the whole set costs no download.
 * Everything is rounded: lathes for bowls and jars, rounded boxes for slabs.
 */
import * as THREE from 'three'

const v = (x: number, y: number) => new THREE.Vector2(x, y)

const lathe = (points: THREE.Vector2[], segments = 48) =>
{
    const geometry = new THREE.LatheGeometry(points, segments)
    geometry.computeVertexNormals()
    return geometry
}

/** A steel bowl (katori) of unit radius. Scale it to size. Height is 0.62. */
export function bowlGeometry()
{
    const curve = new THREE.SplineCurve([
        v(0.001, 0), v(0.5, 0), v(0.82, 0.16), v(0.97, 0.42), v(1, 0.6),
    ])
    const outer = curve.getPoints(18)
    const inner = curve.getPoints(18).reverse().map((p) => v(Math.max(p.x - 0.055, 0.001), p.y + 0.05))
    const rim = [v(1.0, 0.62), v(0.97, 0.635), v(0.945, 0.62)]
    return lathe([...outer, ...rim, ...inner.filter((p) => p.y < 0.62)], 56)
}

/** The heap of spice inside a unit bowl: a low, slightly peaked mound. */
export function moundGeometry()
{
    const points: THREE.Vector2[] = []
    for (let i = 0; i <= 14; i++)
    {
        const t = i / 14
        const r = 0.9 * Math.sin((t * Math.PI) / 2)
        const y = 0.46 + 0.22 * Math.cos((t * Math.PI) / 2) ** 1.4
        points.push(v(Math.max(r, 0.001), y))
    }
    return lathe(points.reverse(), 40)
}

/** The big masala tin: a wide, low steel drum, open at the top. */
export function tinGeometry(radius: number, height: number)
{
    const wall = 0.06
    return lathe([
        v(0.001, 0), v(radius - 0.06, 0), v(radius, 0.06), v(radius, height - 0.03),
        v(radius - wall / 2, height), v(radius - wall, height - 0.03),
        v(radius - wall, 0.1), v(0.001, 0.1),
    ], 96)
}

/** The tin's lid: a shallow steel disc with a rolled edge. */
export function lidGeometry(radius: number)
{
    return lathe([
        v(0.001, 0.09), v(radius * 0.3, 0.09), v(radius * 0.34, 0.06), v(radius * 0.38, 0.06), v(radius * 0.42, 0.085),
        v(radius * 0.72, 0.075), v(radius * 0.76, 0.045), v(radius * 0.8, 0.045), v(radius * 0.84, 0.065),
        v(radius - 0.05, 0.05), v(radius + 0.03, 0), v(radius + 0.03, -0.07), v(radius - 0.02, -0.07),
        v(radius - 0.02, 0), v(0.001, 0.01),
    ], 96)
}

export function knobGeometry()
{
    return lathe([v(0.001, 0), v(0.07, 0), v(0.06, 0.06), v(0.12, 0.1), v(0.13, 0.15), v(0.08, 0.19), v(0.001, 0.2)], 32)
}

/** Stone mortar, unit radius. */
export function mortarGeometry()
{
    return lathe([
        v(0.001, 0), v(0.62, 0), v(0.68, 0.05), v(0.7, 0.14), v(0.92, 0.5), v(1, 0.9), v(0.97, 0.96),
        v(0.86, 0.94), v(0.74, 0.5), v(0.5, 0.26), v(0.001, 0.22),
    ], 48)
}

export function pestleGeometry()
{
    return lathe([
        v(0.001, 0), v(0.13, 0.02), v(0.17, 0.12), v(0.15, 0.3), v(0.09, 0.6), v(0.075, 1.0), v(0.09, 1.12), v(0.001, 1.16),
    ], 24)
}

/** A garlic bulb, about 0.3 across. */
export function garlicGeometry()
{
    const geometry = lathe([
        v(0.001, 0), v(0.07, 0.005), v(0.15, 0.06), v(0.165, 0.13), v(0.13, 0.21), v(0.06, 0.27),
        v(0.03, 0.32), v(0.022, 0.38), v(0.001, 0.39),
    ], 36)
    // Pinch it into cloves.
    const position = geometry.attributes.position
    for (let i = 0; i < position.count; i++)
    {
        const x = position.getX(i)
        const z = position.getZ(i)
        const angle = Math.atan2(z, x)
        const k = 1 + 0.07 * Math.cos(angle * 6)
        position.setX(i, x * k)
        position.setZ(i, z * k)
    }
    geometry.computeVertexNormals()
    return geometry
}

export function cloveGeometry()
{
    const geometry = lathe([v(0.001, 0), v(0.05, 0.03), v(0.06, 0.09), v(0.035, 0.16), v(0.001, 0.2)], 16)
    geometry.scale(1, 1, 0.7)
    return geometry
}

/** A chilli: a tube that tapers to a point along a gentle curve. Length about 0.7. */
export function chilliGeometry()
{
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.06, 0),
        new THREE.Vector3(-0.12, 0.065, 0.05),
        new THREE.Vector3(0.12, 0.05, 0.03),
        new THREE.Vector3(0.36, 0.03, -0.08),
    ])
    const tubular = 24
    const radial = 10
    const geometry = new THREE.TubeGeometry(curve, tubular, 0.06, radial, false)
    const position = geometry.attributes.position
    for (let ring = 0; ring <= tubular; ring++)
    {
        const t = ring / tubular
        const centre = curve.getPointAt(t)
        const taper = Math.max(0.06, Math.sin(Math.min(t * 6, 1) * Math.PI * 0.5) * (1 - t) ** 0.7)
        for (let j = 0; j <= radial; j++)
        {
            const index = ring * (radial + 1) + j
            const p = new THREE.Vector3().fromBufferAttribute(position, index).sub(centre).multiplyScalar(taper).add(centre)
            position.setXYZ(index, p.x, p.y, p.z)
        }
    }
    geometry.computeVertexNormals()
    return geometry
}

/** Steel plate, unit radius. */
export function plateGeometry()
{
    return lathe([
        v(0.001, 0), v(0.78, 0), v(0.98, 0.07), v(1, 0.1), v(0.97, 0.105), v(0.78, 0.04), v(0.001, 0.04),
    ], 64)
}

/** Steel tumbler, about 0.3 wide and 0.5 tall. */
export function tumblerGeometry()
{
    return lathe([
        v(0.001, 0), v(0.115, 0), v(0.125, 0.02), v(0.15, 0.48), v(0.16, 0.5), v(0.14, 0.5), v(0.115, 0.04), v(0.001, 0.04),
    ], 32)
}

/** A storage jar, about 0.44 wide and 0.6 tall, with a separate lid height. */
export function jarGeometry()
{
    return lathe([
        v(0.001, 0), v(0.2, 0), v(0.22, 0.03), v(0.22, 0.42), v(0.17, 0.5), v(0.17, 0.52), v(0.001, 0.52),
    ], 32)
}

/** Ladle bowl, unit radius, opening upward. */
export function ladleGeometry()
{
    return lathe([v(0.001, 0), v(0.5, 0.06), v(0.86, 0.3), v(1, 0.62), v(0.93, 0.62), v(0.8, 0.34), v(0.46, 0.13), v(0.001, 0.08)], 28)
}
