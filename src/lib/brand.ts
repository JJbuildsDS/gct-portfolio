// Studio GCT brand values, read from the brand book (slides 19 to 24).
// Every colour used by the new site comes from here or from the matching
// custom properties in src/app/globals.css. Keep the two in step.

export const brand = {
    red: '#C40042', // Tikka Red
    red600: '#A80039',
    red700: '#8F0030',
    cream: '#FAF1E0', // Malai Cream
    cream50: '#FFFCF5',
    cream200: '#F2E6CF',
    black: '#0A0A0A', // Tandoor Black
    bounce: '#D9A9A0', // light bounced off the red studio floor, used only by the 3D lights
} as const

export const site = {
    name: 'Studio GCT',
    line: 'The masala your brand needs.',
    secondLine: 'Your CMO, on hand.',
    email: 'hello@studiogct.com',
    url: 'https://studiogct.com',
    intro: 'A Delhi studio for branding, social media, film, live and campaigns.',
    description: 'Studio GCT is a Delhi studio for branding, social media, film, live and campaigns.',
} as const
