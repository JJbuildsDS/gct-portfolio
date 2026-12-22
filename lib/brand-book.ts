// Studio GCT brand book values (Studio-GCT-Brand-Book.pdf, slides 19 to 24).
// Every colour used by the new site comes from here or from the matching
// custom properties in app/globals.css. The earlier site keeps lib/brand.js.

export const palette = {
    tikkaRed: '#C40042',
    malaiCream: '#FAF1E0',
    tandoorBlack: '#0A0A0A',

    red600: '#A80039',
    red700: '#8F0030',
    red800: '#700026',
    red900: '#5A001E',

    cream50: '#FFFCF5',
    cream200: '#F2E6CF',
    cream300: '#E8D9BC',
    cream400: '#D9C7A6',

    grey200: '#D3CDC2',
    grey300: '#B8B4AC',
    grey400: '#8E8A83',
    grey600: '#4F4F4F',
    grey800: '#242424',

    // Accents (slide 22)
    ghee: '#F2B705',
    chutney: '#1F7A4D',
    tandoor: '#FF5A1F',
    lassi: '#F6C8D4',
    masala: '#7A2E1A',
} as const

export type PaletteKey = keyof typeof palette

/** Extra material colours for the 3D stall only: unfired clay, wood and the counter base. */
export const setColours = {
    counter: '#1b1817',
    clay: '#9b4a2c',
    wood: '#b9814f',
    skyLight: '#fff6e6',
    bounceLight: '#e3b88f',
    shadow: '#3a0012',
} as const
