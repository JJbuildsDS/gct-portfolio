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

export type Tile = {
    src: string
    w: number
    h: number
    alt: string
    caption?: string
}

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
    link?: { href: string; label: string }
}

export type Discipline = {
    id: string
    title: string
    detail: string
    dark?: boolean
    projects: Project[]
}

const t = (project: string, name: string, w: number, h: number, alt: string, caption?: string): Tile => ({
    src: `/work/${project}/${name}.webp`,
    w,
    h,
    alt,
    caption,
})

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
                    t('pepper-pods', 'dal', 433, 562, 'A bowl of dal with a swirl of cream, seen from above', 'Shot in-house'),
                    t('pepper-pods', 'post-starters', 229, 286, 'Instagram post: a hand holds a long plate of kebabs on brown'),
                    t('pepper-pods', 'type-display', 434, 628, 'Pepper Pods display typeface specimen with the line A Legacy, Served Fresh.'),
                    t('pepper-pods', 'menu-cover', 400, 518, 'Pepper Pods menu cover with line drawings of spices and vegetables', 'Menu, 15 pages'),
                    t('pepper-pods', 'pamphlet-1', 378, 472, 'Pamphlet page with bowls of curry and breads on brown', 'Pamphlet'),
                    t('pepper-pods', 'post-reserve', 229, 286, 'Instagram post: the dining room with the line Reserve before you regret'),
                    t('pepper-pods', 'palette', 886, 304, 'Pepper Pods palette: Heritage Brown, Parchment and Yummave'),
                    t('pepper-pods', 'menu-pages', 400, 518, 'Four inside pages of the Pepper Pods menu'),
                    t('pepper-pods', 'reel-frame', 434, 562, 'A steel pan over a flame in the kitchen', 'Reel: Makkhan ki Nazaakat'),
                    t('pepper-pods', 'pamphlet-2', 377, 472, 'Pamphlet page with an offer, a guest at a table and a plate of starters'),
                    t('pepper-pods', 'logo', 433, 304, 'Pepper Pods logo inside its safe zone'),
                    t('pepper-pods', 'post-evening', 229, 286, 'Instagram post for a music evening at the restaurant'),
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
                    t('pepper-mint', 'post-zone', 229, 285, 'Instagram post: Pick your zone, with arcade machines'),
                    t('pepper-mint', 'palette', 886, 304, 'Pepper Mint palette of six colours'),
                    t('pepper-mint', 'reel-frame', 434, 562, 'A child in a VR headset plays at an arcade cabinet', 'Reel: Birthdays'),
                    t('pepper-mint', 'logo', 433, 304, 'Pepper Mint logo inside its clear space'),
                    t('pepper-mint', 'series-zones', 887, 304, 'Four posts from the series Pick your zone: VR gaming, soft play, arcade, bowling'),
                    t('pepper-mint', 'type-text', 433, 628, 'Pepper Mint text typeface specimen with the line Where fun never hits pause'),
                    t('pepper-mint', 'post-walk-in', 229, 285, 'Instagram post: You walk in Pepper Mint, where are you going?'),
                    t('pepper-mint', 'logo-grounds', 433, 304, 'Pepper Mint logo on four colour grounds'),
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
                    t('brew-pods', 'cup-mockup', 887, 629, 'Coffee pours into a pale blue paper cup that carries the Brew Pods mark', 'Mark on cup, mockup'),
                    t('brew-pods', 'logo', 433, 304, 'Brew Pods primary logo on green'),
                    t('brew-pods', 'palette', 886, 304, 'Brew Pods palette of four colours'),
                    t('brew-pods', 'logo-grounds', 433, 304, 'Brew Pods logo on four colour grounds'),
                    t('brew-pods', 'type-display', 434, 304, 'Display typeface: Sentient'),
                    t('brew-pods', 'type-text', 433, 304, 'Text typeface: General Sans'),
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
                tiles: [{ src: '/work/ekaya/logo.webp', w: 834, h: 507, alt: 'Ekaya Decors logo, white on black' }],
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
                    t('omniyat', 'engagement-by-month', 886, 466, 'Bar chart of likes and comments per month, April 2025 to April 2026, peaking at 14,546 in October'),
                    t('omniyat', 'reel-cover', 433, 467, 'Reel cover of a tower, with the figure 2.74M plays, top reel by engagement, October 2025'),
                    t('omniyat', 'pillars', 887, 466, 'The five content pillars: Launches, Residences, Milestones, Partners, Nation and events'),
                    t('omniyat', 'january-calendar', 433, 467, 'Calendar of January 2026 with 13 posts marked: 8 reels and 5 carousels'),
                    t('omniyat', 'twenty-year-series', 887, 467, 'The 20-year series, January 2026: four partner reels and 1.82M plays on the anniversary reel'),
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
                tiles: [
                    t('music-videos', 'jhaag', 433, 244, 'Still from the music video Jhaag', 'Jhaag, Chaar Diwaari'),
                    t('music-videos', 'farebi', 434, 244, 'Still from the music video Farebi', 'Farebi, Chaar Diwaari x Raftaar'),
                    t('music-videos', 'shut-up', 433, 244, 'Still from the music video Shut Up', 'Shut Up, KR$NA'),
                    t('music-videos', 'love-sex-dhokha', 433, 244, 'Still from the music video Love Sex Dhokha', 'Love Sex Dhokha, Chaar Diwaari'),
                    t('music-videos', 'thehra', 434, 244, 'Still from the music video Thehra', 'Thehra, Chaar Diwaari'),
                    t('music-videos', 'je-tu-hundi-naal', 433, 244, 'Still from the music video Je Tu Hundi Naal', 'Je Tu Hundi Naal, Burrah ft. Jizzy'),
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
                    t('gully-labs', 'campaign', 886, 953, 'A green and yellow sneaker floats over a city street, with the words Keep Hunting', 'Product campaign'),
                    t('gully-labs', 'launch', 434, 628, 'A white and black sneaker floats over a street crossing', 'Launch creative'),
                ],
            },
        ],
    },
]
