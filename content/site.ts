// Studio-level copy. Every line traces to a supplied file or to a decision by
// Jasraaj. Sources are named beside each block. The full name behind GCT is
// never written out (decision of 10 Dec 2026).

export const site = {
    name: 'Studio GCT',
    url: 'https://studiogct.com',
    email: 'hello@studiogct.com',
    heroLine: 'The masala your brand needs.',
    aboutLine: 'Your CMO, on hand.',
    // Services: portfolio deck, slide 3, plus product design and events
    // (Jasraaj, 22 Dec 2026). City: brand book and deck covers.
    description: 'Studio GCT is a creative studio in Delhi. Branding, product design, social media, film, events, live and campaigns.',
    heroSupport: 'A creative studio in Delhi for branding, product design, social media, film, events, live and campaigns.',
}

// Portfolio deck, slide 3. Product design and events were added by Jasraaj on
// 22 Dec 2026. The events line is from slide 24. Product design has no supplied
// line yet, so it shows its name only. See GAPS.md.
export const services: { name: string; detail?: string }[] = [
    { name: 'Branding', detail: 'Identity, guidelines, print' },
    { name: 'Product design' },
    { name: 'Social media', detail: 'Calendars, shoots, community' },
    { name: 'Film', detail: 'Music videos, branded films' },
    { name: 'Events', detail: 'Run and captured' },
    { name: 'Live', detail: 'Full-set coverage, cutdowns' },
    { name: 'Campaigns', detail: 'WhatsApp, ads, digital' },
]

// Portfolio deck, slide 2.
export const promises = [
    { name: 'One story', detail: 'Written down, signed off, used everywhere.' },
    { name: 'One look', detail: 'So every post, print and event is recognisably you.' },
    { name: 'One team', detail: 'On hand every week, reporting every month.' },
]

// Portfolio deck, slide 3. A real sequence, so it is numbered.
export const steps = [
    { name: 'Story first', detail: 'Brand story before anything else.' },
    { name: 'One look', detail: 'Identity built from that story.' },
    { name: 'Every week', detail: 'Calendar, shoots, posts, same story.' },
    { name: 'Every month', detail: 'Plain numbers, next sprint.' },
]
