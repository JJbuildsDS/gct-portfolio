/**
 * Studio GCT brand tokens for the Next.js site. Single source of truth:
 * CSS reads these through the variables written in app/layout.tsx, and the
 * 3D scene imports them directly. No colour is written anywhere else.
 *
 * Values are from the brand book (slides 19 to 24), as recorded in
 * docs/phase-1/DIRECTION.md. lib/brand.js at the repo root belongs to the
 * older site at /legacy and is left as it was.
 */

export const palette = {
    red: '#C40042', // Tikka Red
    red600: '#A80039',
    red700: '#8F0030',
    red800: '#700026',
    red100: '#F9D1DD',
    cream: '#FAF1E0', // Malai Cream
    cream50: '#FFFCF5',
    cream200: '#F2E6CF',
    cream300: '#E8D9BC',
    cream400: '#D9C7A6',
    black: '#0A0A0A', // Tandoor Black
    white: '#FFFFFF',
    grey200: '#D3CDC2',
    grey300: '#B8B4AC',
    grey400: '#8E8A83',
    grey600: '#4F4F4F',
    grey800: '#242424',
    grey900: '#121212',
} as const

/** Brand book accents (slide 22). One per layout. On this site each one colours a spice in the hero and one section of the page. */
export const spices = {
    ghee: { name: 'Ghee', hex: '#F2B705' },
    tandoor: { name: 'Tandoor', hex: '#FF5A1F' },
    chutney: { name: 'Chutney', hex: '#1F7A4D' },
    lassi: { name: 'Lassi', hex: '#F6C8D4' },
    masala: { name: 'Masala', hex: '#7A2E1A' },
} as const

export type SpiceKey = keyof typeof spices

/** Motion tokens (brand book slide 51). Seconds, and CSS curves. */
export const motion = {
    micro: 0.12,
    standard: 0.24,
    expressive: 0.48,
    entrance: 0.6,
    easeMicro: 'cubic-bezier(0, 0, 0.2, 1)',
    easeStandard: 'cubic-bezier(0.2, 0, 0, 1)',
    easeExpressive: 'cubic-bezier(0.4, 0, 0.2, 1)',
    easeEntrance: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const

export const site = {
    name: 'Studio GCT',
    domain: 'studiogct.com',
    url: 'https://studiogct.com',
    email: 'hello@studiogct.com',
    heroLine: 'The masala your brand needs.',
    secondLine: 'Your CMO, on hand.',
} as const

/** CSS custom properties for :root, generated from the tokens above. */
export function cssVariables(): string
{
    const lines: string[] = []
    for (const [key, value] of Object.entries(palette))
        lines.push(`--gct-${key}:${value};`)
    for (const [key, value] of Object.entries(spices))
        lines.push(`--gct-spice-${key}:${value.hex};`)
    lines.push(`--ease-micro:${motion.easeMicro};`)
    lines.push(`--ease-standard:${motion.easeStandard};`)
    lines.push(`--ease-expressive:${motion.easeExpressive};`)
    lines.push(`--ease-entrance:${motion.easeEntrance};`)
    return `:root{${lines.join('')}}`
}
