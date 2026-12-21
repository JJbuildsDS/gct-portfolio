/**
 * Studio GCT brand tokens for the new site.
 *
 * Values are read from the brand book (Studio-GCT-Brand-Book.pdf, slides 19 to
 * 24) and recorded in docs/phase-1/DIRECTION.md. This file and the matching
 * custom properties in src/app/globals.css are the only places a brand colour
 * is written as a hex value. lib/brand.js belongs to the legacy site and is
 * left as it was.
 */
export const brand = {
    red: '#C40042', // Tikka Red
    cream: '#FAF1E0', // Malai Cream
    black: '#0A0A0A', // Tandoor Black
    white: '#FFFFFF',

    red50: '#FDEEF3',
    red200: '#F3A8BC',
    red300: '#EE7A9B',
    red600: '#A80039',
    red700: '#8F0030',
    red800: '#700026',

    cream50: '#FFFCF5',
    cream200: '#F2E6CF',
    cream300: '#E8D9BC',
    cream400: '#D9C7A6',

    grey200: '#D3CDC2',
    grey300: '#B8B4AC',
    grey400: '#8E8A83',
    grey600: '#4F4F4F',
    grey700: '#3A3A3A',
    grey800: '#242424',

    // Accents, brand book slide 22. One per layout, small areas only.
    ghee: '#F2B705',
    chutney: '#1F7A4D',
    tandoor: '#FF5A1F',
    lassi: '#F6C8D4',
    masala: '#7A2E1A',
} as const

/**
 * Colours used only inside the 3D street scene, for materials the brand book
 * does not name (wood, steel, clay, charcoal). Kept warm and matte so the set
 * sits inside the brand palette.
 */
export const sceneColours = {
    pavement: '#E3D2B4',
    pavementEdge: '#CDB995',
    wall: '#F3DDBB',
    wallShade: '#E9CFA6',
    wood: '#B9824F',
    woodDark: '#8C5A33',
    steel: '#C9CCD1',
    steelDark: '#9EA3AA',
    clay: '#C56A3D',
    clayDark: '#A4522C',
    charcoal: '#2B2623',
    ember: '#FF7A2B',
    tikka: '#D9531E',
    tikkaChar: '#8A2F12',
    onion: '#E9C9DA',
    lemon: '#F4D03F',
    naan: '#EBCB93',
    bulb: '#FFE7A8',
    rubber: '#1C1A19',
    kite: '#C40042',
} as const

export const motion = {
    micro: 0.12,
    standard: 0.24,
    expressive: 0.48,
    entrance: 0.6,
} as const
