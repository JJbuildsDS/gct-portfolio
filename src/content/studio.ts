/*
 * Studio-level copy. Sources: Studio-GCT-Portfolio-Deck.pdf slides 2, 3 and 27,
 * and Jasraaj's decisions of 10 Dec 2026 (tagline, second line, email).
 */
export const studio = {
    name: 'Studio GCT',
    place: 'Delhi',
    tagline: 'The masala your brand needs.',
    secondLine: 'Your CMO, on hand.',
    email: 'hello@studiogct.com',
    heroLine: 'A Delhi studio for branding, social media, film, live and campaigns.',

    services: [
        { name: 'Branding', detail: 'Identity, guidelines, print' },
        { name: 'Social Media', detail: 'Calendars, shoots, community' },
        { name: 'Film', detail: 'Music videos, branded films' },
        { name: 'Live', detail: 'Full-set coverage, cutdowns' },
        { name: 'Campaigns', detail: 'WhatsApp, ads, digital' },
    ],

    premise: 'Great product requires great branding.',
    problems: [
        { head: 'The product is good', body: 'The brand does not tell its story.' },
        { head: 'The feed is inconsistent', body: 'Every month looks like a different agency.' },
        { head: 'Nobody owns it', body: 'Marketing happens when someone remembers.' },
    ],
    changes: [
        { head: 'One story', body: 'written down, signed off, used everywhere.' },
        { head: 'One look', body: 'so every post, print and event is recognisably you.' },
        { head: 'One team', body: 'on hand every week, reporting every month.' },
    ],

    // A real sequence, so it is numbered.
    firstNinetyDays: [
        { day: '30', range: 'Days 1 to 30', body: 'Your story, written and signed off.' },
        { day: '60', range: 'Days 31 to 60', body: 'The look, the calendar, first shoot.' },
        { day: '90', range: 'Days 61 to 90', body: 'Feed live, first event, first report.' },
    ],
    rhythm: [
        { when: 'Bi-weekly', body: 'One update meeting. One team to hold accountable.' },
        { when: 'Monthly', body: 'One plain-numbers report.' },
        { when: 'Always', body: 'You approve before anything goes out.' },
    ],
} as const
