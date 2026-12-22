// Project content for the home page, as local typed data (no CMS in version 1).
//
// Rules this file follows:
// - Every sentence and figure traces to a supplied file. The source is named
//   in a comment beside each project. Nothing is estimated.
// - Results carry the dates printed with them. Where the source prints no
//   date, none is shown.
// - Media tiles are cut from the portfolio deck (tools/site/crop_deck.py),
//   because the project media folder has not been supplied yet. See GAPS.md.
// - To add a project, add an entry here. Layout code does not change.

export type ImageTile = {
    kind: 'image'
    src: string
    w: number
    h: number
    alt: string
    caption?: string
    /** Small source images sit on a colour mat near their real size. */
    mat?: string
}

/** Facts from the deck set as type, for projects with no images yet. */
export type CardTile =
    | { kind: 'list'; title: string; items: { name: string; detail?: string }[] }
    | { kind: 'mix'; title: string; parts: { n: number; name: string }[] }
    | { kind: 'month'; title: string; days: number; startsOn: number; reels: number[]; carousels: number[] }

export type Tile = ImageTile | CardTile

export type Result = {
    figure: string
    unit?: string
    label: string
    period?: string
}

export type Project = {
    id: string
    name: string
    line: string
    tags: string[]
    context: string
    approach: string
    tiles: Tile[]
    results?: Result[]
    /** Landscape stills get a lower strip, so they are not blown up. */
    landscape?: boolean
    link?: { href: string; label: string }
}

export type Discipline = {
    id: string
    title: string
    detail: string
    dark?: boolean
    projects: Project[]
}

const t = (project: string, name: string, w: number, h: number, alt: string, caption?: string, mat?: string): Tile => ({
    kind: 'image',
    src: `/work/${project}/${name}.webp`,
    w,
    h,
    alt,
    caption,
    mat,
})

// Client palettes from the deck, used only as mats behind that client's work.
const mats = { heritage: '#5C4133', parchment: '#DCD2C3', yummave: '#C392C2', arcadeBlue: '#54C8E8', arcadePink: '#D92568', arcadeBlack: '#1A1A1D', film: '#000000', brewGreen: '#30432F', brewBlue: '#D6E8FE' }

const hotel = 'Hotel Tushar Elegant, Kavi Nagar, Ghaziabad'
const summer = '23 Jun to 20 Sep 2026'
const year = 'Apr 2025 to Apr 2026'

export const disciplines: Discipline[] = [
    {
        id: 'brands',
        title: 'Brands, built from the story up.',
        // Deck slide 3, Branding.
        detail: 'Identity, guidelines, print.',
        projects: [
            {
                // Deck slides 6 to 11.
                id: 'pepper-pods',
                name: 'Pepper Pods',
                line: 'a restaurant branded into the city’s premium table.',
                tags: ['Brand identity', 'Social media', 'Print'],
                context: `Pepper Pods is the restaurant at ${hotel}. Before we started, it looked like every other restaurant in Ghaziabad.`,
                approach:
                    'One story across the feed, the menu and print: a 23-page brand playbook, a 15-page menu and a two-page pamphlet, designed and typeset in-house, with the food shot in-house. The August 2026 calendar ran 4 reels, 8 carousels and 19 statics.',
                tiles: [
                    t('pepper-pods', 'dal', 411, 560, 'A bowl of dal with a swirl of cream, seen from above', 'Shot in-house'),
                    t('pepper-pods', 'post-starters', 229, 286, 'Instagram post: a hand holds a long plate of kebabs on brown', 'Instagram post', mats.yummave),
                    t('pepper-pods', 'type-display', 412, 546, 'Pepper Pods display typeface specimen with the line A Legacy, Served Fresh.'),
                    t('pepper-pods', 'menu-cover', 400, 518, 'Pepper Pods menu cover with line drawings of spices and vegetables', 'Menu, 15 pages'),
                    t('pepper-pods', 'pamphlet-1', 378, 472, 'Pamphlet page with bowls of curry and breads on brown', 'Pamphlet'),
                    t('pepper-pods', 'palette', 864, 282, 'Pepper Pods palette: Heritage Brown, Parchment and Yummave'),
                    t('pepper-pods', 'reel-frame', 412, 544, 'A steel pan over a flame in the kitchen', 'Reel: Makkhan ki Nazaakat'),
                    t('pepper-pods', 'menu-pages', 400, 518, 'Four inside pages of the Pepper Pods menu'),
                    t('pepper-pods', 'post-reserve', 229, 286, 'Instagram post: the dining room with the line Reserve before you regret', 'Instagram post', mats.heritage),
                    t('pepper-pods', 'logo', 354, 228, 'Pepper Pods logo inside its safe zone', undefined, mats.parchment),
                    t('pepper-pods', 'pamphlet-2', 377, 472, 'Pamphlet page with an offer, a guest at a table and a plate of starters'),
                ],
                results: [
                    { figure: '+460', unit: '%', label: 'Instagram follower growth, 250 to 1,400' },
                    { figure: '33,669', label: 'views in 90 days', period: summer },
                    { figure: '61.7', unit: '%', label: 'views from non-followers', period: summer },
                    { figure: '+10.7', unit: '%', label: 'more accounts reached', period: summer },
                    { figure: '2,001', label: 'interactions', period: summer },
                    { figure: '100+', label: 'pieces published' },
                ],
            },
            {
                // Deck slides 12 to 14. The neon sign and illustrated walls are not
                // Studio GCT work and are left out. No results are given in the deck.
                id: 'pepper-mint',
                name: 'Pepper Mint',
                line: 'a play zone where fun never hits pause.',
                tags: ['Brand identity', 'Social media', 'Campaigns'],
                context: `Pepper Mint is the play zone at ${hotel}: VR gaming, soft play, arcade and bowling.`,
                approach:
                    'A 21-page brand guideline and a brand voice built on one line, “Press play on joy.” On Instagram, designed in-house: a birthday campaign and the series Pick your zone.',
                tiles: [
                    t('pepper-mint', 'reel-frame', 412, 568, 'A child in a VR headset plays at an arcade cabinet', 'Reel: Birthdays'),
                    t('pepper-mint', 'logo', 305, 220, 'Pepper Mint logo inside its clear space', undefined, mats.arcadeBlack),
                    t('pepper-mint', 'post-zone', 218, 274, 'Instagram post: Pick your zone, with arcade machines', 'Instagram post', mats.arcadeBlue),
                    t('pepper-mint', 'palette', 864, 282, 'Pepper Mint palette of six colours'),
                    t('pepper-mint', 'zone-vr', 158, 201, 'Series post: VR gaming', 'Series: Pick your zone', mats.arcadePink),
                    t('pepper-mint', 'zone-softplay', 157, 201, 'Series post: soft play', 'Series: Pick your zone', mats.arcadeBlack),
                    t('pepper-mint', 'zone-arcade', 155, 201, 'Series post: arcade', 'Series: Pick your zone', mats.arcadeBlue),
                    t('pepper-mint', 'type-text', 411, 546, 'Pepper Mint text typeface specimen with the line Where fun never hits pause'),
                    t('pepper-mint', 'logo-grounds', 411, 282, 'Pepper Mint logo on four colour grounds'),
                    t('pepper-mint', 'post-walk-in', 202, 274, 'Instagram post: You walk in Pepper Mint, where are you going?', 'Instagram post', mats.arcadePink),
                ],
            },
            {
                // Deck slides 15 and 16. The calendar is printed as planned, and the
                // cup is printed as a mockup, so both keep those words here.
                id: 'brew-pods',
                name: 'Brew Pods',
                line: 'coffee first.',
                tags: ['Brand identity', 'Social media'],
                context: `Brew Pods is the coffee brand at ${hotel}.`,
                approach:
                    'A primary logo that holds on four colour grounds, a four-colour palette and two typefaces: Sentient for display, General Sans for text. The calendar for 1 to 15 September 2026 was planned as 10 feed posts and 3 stories.',
                tiles: [
                    t('brew-pods', 'cup-mockup', 865, 565, 'Coffee pours into a pale blue paper cup that carries the Brew Pods mark', 'Mark on cup, mockup'),
                    t('brew-pods', 'logo', 246, 228, 'Brew Pods primary logo on green', undefined, mats.brewGreen),
                    t('brew-pods', 'palette', 864, 282, 'Brew Pods palette of four colours'),
                    t('brew-pods', 'type-display', 412, 222, 'Display typeface: Sentient', undefined, mats.brewBlue),
                    t('brew-pods', 'logo-grounds', 411, 282, 'Brew Pods logo on four colour grounds'),
                    t('brew-pods', 'type-text', 411, 222, 'Text typeface: General Sans', undefined, mats.brewBlue),
                ],
            },
            {
                // 7-CONTENT-NOTES.txt. Posts and reel are not supplied yet, so only
                // the logo is shown. Approved for the site by Jasraaj on 21 Dec 2026.
                id: 'ekaya-decors',
                name: 'Ekaya Decors',
                line: 'an Instagram calendar, 16 Nov to 2 Dec 2026.',
                tags: ['Social media'],
                context: 'A content calendar for Ekaya Decors on Instagram.',
                approach: '15 posts and two profile mockups for the 16 Nov to 2 Dec 2026 calendar, and one reel, published on 18 Nov 2026.',
                tiles: [{ kind: 'image', src: '/work/ekaya/logo.webp', w: 834, h: 507, alt: 'Ekaya Decors logo, white on black' }],
            },
        ],
    },
    {
        id: 'social',
        title: 'Social, served every week.',
        // Deck slide 3, Social Media.
        detail: 'Calendars, shoots, community.',
        projects: [
            {
                // Deck slides 17 to 19. Posts from the engagement period only, and
                // no follower total, as the brief asks. Post images are not supplied.
                id: 'omniyat',
                name: 'OMNIYAT',
                line: 'thirteen months of social content.',
                tags: ['Social media', 'Dubai', year],
                context: `OMNIYAT, Dubai. Between April 2025 and April 2026 we published 123 posts: 79 carousels, 43 reels and 1 static.`,
                approach:
                    'Five content pillars, drawn from the captions: launches, residences, milestones, partners, nation and events. For the 20-year series in January 2026: two anchor reels, four partner reels and one carousel from the evening.',
                tiles: [
                    t('omniyat', 'reel-cover', 343, 294, 'Cover frame of a reel: a tower with curved metal columns', 'Reel cover, Oct 2025'),
                    { kind: 'list', title: 'Five content pillars', items: [{ name: 'Launches' }, { name: 'Residences' }, { name: 'Milestones' }, { name: 'Partners' }, { name: 'Nation and events' }] },
                    { kind: 'mix', title: '123 posts by format', parts: [{ n: 79, name: 'carousels' }, { n: 43, name: 'reels' }, { n: 1, name: 'static' }] },
                    { kind: 'month', title: 'January 2026, 13 posts', days: 31, startsOn: 3, reels: [5, 9, 12, 13, 14, 15, 16, 19], carousels: [7, 8, 17, 27, 29] },
                    {
                        kind: 'list',
                        title: 'The 20-year series, partner reels',
                        items: [{ name: 'Dorchester Collection' }, { name: 'Gilles & Boissier' }, { name: 'Foster + Partners' }, { name: 'Zaha Hadid Architects' }],
                    },
                ],
                results: [
                    { figure: '123', label: 'posts published', period: year },
                    { figure: '17.5', unit: 'M', label: 'reel plays across 43 reels, 6.6M of it on two reels', period: year },
                    { figure: '65', unit: 'K', label: 'likes and comments', period: year },
                    { figure: '7', unit: 'x', label: 'engagement per post, 167 to 1,212, lowest to peak month', period: 'Apr to Oct 2025' },
                    { figure: '2.74', unit: 'M', label: 'plays on the top reel by engagement', period: 'Oct 2025' },
                    { figure: '1.82', unit: 'M', label: 'plays on the anniversary reel', period: '16 Jan 2026' },
                ],
            },
            {
                // The grid preview already in this repo (static/avantus_v2). Nine
                // carousels of six slides, counted from the files. The context line
                // quotes Avantus's own profile text on that page. Approved for the
                // site by Jasraaj on 21 Dec 2026.
                id: 'avantus',
                name: 'Avantus',
                line: 'thought leadership carousels for Instagram.',
                tags: ['Social media', 'Carousel design'],
                context: 'Avantus describes itself as a full-funnel growth stack, working across India and the UAE.',
                approach: 'Nine carousels of six slides each. Every cover opens on a two-line hook and names the service or the client it is about.',
                tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({
                    kind: 'image' as const,
                    src: `/work/avantus/cover-${n}.webp`,
                    w: 800,
                    h: 1000,
                    alt: `Avantus carousel cover ${n} of 9`,
                })),
                link: { href: '/avantus_v2', label: 'See the full grid' },
            },
        ],
    },
    {
        id: 'film',
        title: 'Film, from shoot to final cut.',
        // Deck slide 3, Film.
        detail: 'Music videos, branded films.',
        dark: true,
        projects: [
            {
                // Deck slide 26. Shown as production credits, released under other
                // banners. View counts are left off: they were last checked on
                // 21 Sep 2026 and the six do not add up to the deck's total. See GAPS.md.
                id: 'music-videos',
                name: 'Music videos',
                line: 'six production credits.',
                tags: ['Production credits', 'Music video'],
                context: 'Our production arm is Bewafool, led by Shaurya Singh.',
                approach: 'These are individual credits, released under other banners.',
                landscape: true,
                tiles: [
                    t('music-videos', 'jhaag', 429, 229, 'Still from the music video Jhaag', 'Jhaag, Chaar Diwaari'),
                    t('music-videos', 'farebi', 430, 229, 'Still from the music video Farebi', 'Farebi, Chaar Diwaari x Raftaar'),
                    t('music-videos', 'shut-up', 429, 168, 'Title frame from the music video Shut Up', 'Shut Up, KR$NA', mats.film),
                    t('music-videos', 'love-sex-dhokha', 429, 229, 'Still from the music video Love Sex Dhokha', 'Love Sex Dhokha, Chaar Diwaari'),
                    t('music-videos', 'thehra', 430, 229, 'Still from the music video Thehra', 'Thehra, Chaar Diwaari'),
                    t('music-videos', 'je-tu-hundi-naal', 429, 229, 'Still from the music video Je Tu Hundi Naal', 'Je Tu Hundi Naal, Burrah ft. Jizzy'),
                ],
            },
            {
                // Deck slide 25. The name Keep Hunting is from the brief and the artwork.
                id: 'gully-labs',
                name: 'Gully Labs x Royal Enfield',
                line: 'Keep Hunting.',
                tags: ['Product campaign', 'Production', 'Post-production'],
                context: 'A product campaign for the Hunter 350 collaboration, April 2025.',
                approach: 'Our role: production and post-production.',
                tiles: [
                    t('gully-labs', 'campaign', 811, 893, 'A green and yellow sneaker floats over a city street, with the words Keep Hunting', 'Product campaign'),
                    t('gully-labs', 'launch', 412, 552, 'A white and black sneaker floats over a street crossing', 'Launch creative'),
                ],
            },
        ],
    },
]
