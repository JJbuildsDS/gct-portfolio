// Studio GCT brand book values for the new site. This is the only file in the
// Next.js app that holds colour codes: CSS reads them as variables (see
// app/layout.tsx) and the 3D scene imports them directly.
// Source: Studio-GCT-Brand-Book.pdf, slides 19 to 24. See docs/phase-1/DIRECTION.md.
// lib/brand.js is left as it was: it belongs to the earlier site at /legacy.

export const brand = {
    red: '#C40042', // Tikka Red
    cream: '#FAF1E0', // Malai Cream
    black: '#0A0A0A', // Tandoor Black
    white: '#FFFFFF',
    red600: '#A80039',
    red700: '#8F0030',
    red100: '#F9D1DD',
    cream50: '#FFFCF5',
    cream200: '#F2E6CF',
    cream300: '#E8D9BC',
    cream400: '#D9C7A6',
    grey200: '#D3CDC2',
    grey400: '#8E8A83',
    grey600: '#4F4F4F',
    grey800: '#242424',
    // Accents, brand book slide 22. One per layout, never more than a tenth of it.
    ghee: '#F2B705',
    chutney: '#1F7A4D',
    tandoor: '#FF5A1F',
    masala: '#7A2E1A',
} as const

// Materials for the hero scene. Brand colours first, then the few natural
// surfaces the direction document calls for (wood, steel, clay).
export const scene = {
    wood: '#C98F5A',
    woodDark: '#A46E40',
    steel: '#C9CDD2',
    steelDark: '#8C9197',
    clay: '#B9673F',
    char: '#3B1D12',
    tikka: '#D9622B',
    leaf: brand.chutney,
    screen: '#16161A',
    shadow: '#5A001E',
} as const

/** Clients' own palettes, read off their brand pages in the deck. Used behind small images. */
export const clientColours = { heritage: '#5C4133', parchment: '#DCD2C3', yummave: '#C392C2', arcadeBlue: '#54C8E8', arcadePink: '#D92568', arcadeBlack: '#1A1A1D', film: '#000000', brewGreen: '#30432F', brewBlue: '#D6E8FE' } as const

export const cssVariables = `:root{${Object.entries(brand)
    .map(([name, value]) => `--gct-${name}:${value}`)
    .join(';')}}`
