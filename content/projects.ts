import type { Credit, Project } from './types'

// Every line and figure below is taken from a file supplied by Studio GCT.
// "Deck" is Studio-GCT-Portfolio-Deck.pdf (30 slides, exported 10 Dec 2026).
// Nothing is estimated. Where a project has no verified figures it has no
// results row. Open items are listed in GAPS.md.

const w = (path: string) => `/site/work/${path}.webp`

export const projects: Project[] = [
    {
        slug: 'pepper-pods',
        discipline: 'brands',
        name: 'Pepper Pods',
        line: 'a restaurant branded into the city’s premium table.',
        tags: ['Branding', 'Social media', 'Print'],
        context:
            'Pepper Pods is the restaurant at Hotel Tushar Elegant in Kavi Nagar, Ghaziabad. Before we started, it looked like every other restaurant in the city.',
        approach:
            'We wrote the story first, then built one look from it: a 23 page brand playbook, a 15 page menu and a pamphlet, all designed and typeset in-house. The feed is designed and shot in-house too. August 2026 ran 4 reels, 8 carousels and 19 statics.',
        media: [
            { src: w('pepper-pods/feed-after'), width: 833, height: 459, alt: 'Three Pepper Pods Instagram posts in the new look, shown on phones', caption: 'After: one story across the feed' },
            { src: w('pepper-pods/feed-before'), width: 622, height: 823, alt: 'Nine older Pepper Pods posts, each in a different style', caption: 'Before we started' },
            { src: w('pepper-pods/menu'), width: 856, height: 896, alt: 'Spreads from the Pepper Pods menu', caption: 'Menu, 15 pages' },
            { src: w('pepper-pods/reel-makkhan'), width: 433, height: 577, alt: 'A frame from a Pepper Pods kitchen reel', caption: 'Reel: Makkhan ki Nazaakat' },
            { src: w('pepper-pods/pamphlet-1'), width: 397, height: 492, alt: 'Pepper Pods pamphlet, page one', caption: 'Pamphlet, page 1' },
            { src: w('pepper-pods/pamphlet-2'), width: 397, height: 492, alt: 'Pepper Pods pamphlet, page two', caption: 'Pamphlet, page 2' },
            { src: w('pepper-pods/shot-in-house'), width: 433, height: 577, alt: 'A bowl of dal photographed from above', caption: 'Shot in-house' },
            { src: w('pepper-pods/logo-grounds'), width: 440, height: 312, alt: 'The Pepper Pods mark on four colour grounds', caption: 'Mark on brand colours' },
            { src: w('pepper-pods/logo-safe-zone'), width: 439, height: 257, alt: 'The Pepper Pods logo with its safe zone', caption: 'Logo and safe zone' },
        ],
        results: [
            { figure: '+460', unit: '%', label: 'Instagram follower growth, 250 to 1,400' },
            { figure: '33,669', label: 'views in 90 days', period: '23 Jun to 20 Sep 2026' },
            { figure: '61.7', unit: '%', label: 'of views from non-followers', period: '23 Jun to 20 Sep 2026' },
            { figure: '+10.7', unit: '%', label: 'more accounts reached', period: '23 Jun to 20 Sep 2026' },
            { figure: '2,001', label: 'interactions', period: '23 Jun to 20 Sep 2026' },
        ],
        source: 'Deck slides 6 to 11 and 28',
    },
    {
        slug: 'pepper-mint',
        discipline: 'brands',
        name: 'Pepper Mint',
        line: 'a play zone with one instruction: press play on joy.',
        tags: ['Branding', 'Social media'],
        context:
            'Pepper Mint is the play zone at the same address in Kavi Nagar: VR gaming, soft play, arcade and bowling under one roof.',
        approach:
            'We gave it a voice, “Press play on joy”, and 21 pages of brand guidelines to keep it steady. The Instagram is designed in-house, with a birthday campaign and a series called Pick your zone.',
        media: [
            { src: w('pepper-mint/instagram'), width: 829, height: 455, alt: 'Three Pepper Mint Instagram posts shown on phones', caption: 'Instagram, designed in-house' },
            { src: w('pepper-mint/reel-birthdays'), width: 433, height: 577, alt: 'A frame from the Pepper Mint birthdays reel', caption: 'Reel: Birthdays' },
            { src: w('pepper-mint/birthday-campaign'), width: 828, height: 233, alt: 'Four posts from the Pepper Mint birthday campaign', caption: 'Birthday campaign' },
            { src: w('pepper-mint/pick-your-zone'), width: 864, height: 228, alt: 'Four posts for VR gaming, soft play, arcade and bowling', caption: 'Series: Pick your zone' },
            { src: w('pepper-mint/logo-grounds'), width: 434, height: 303, alt: 'The Pepper Mint logo on four colour grounds', caption: 'Logo on brand colours' },
            { src: w('pepper-mint/logo-clear-space'), width: 433, height: 249, alt: 'The Pepper Mint logo with its clear space', caption: 'Logo and clear space' },
        ],
        source: 'Deck slides 12 to 14',
    },
    {
        slug: 'brew-pods',
        discipline: 'brands',
        name: 'Brew Pods',
        line: 'a coffee brand that puts coffee first.',
        tags: ['Branding', 'Social media'],
        context: 'Brew Pods is the coffee brand at the same Kavi Nagar address. Its line is short: “Coffee first.”',
        approach:
            'An identity built around one round mark, set on four colour grounds, with Sentient and General Sans as its typefaces. The calendar planned for 1 to 15 September 2026 held 10 feed posts and 3 stories.',
        media: [
            { src: w('brew-pods/cup-mockup'), width: 886, height: 576, alt: 'The Brew Pods mark on a paper coffee cup under an espresso machine', caption: 'Mark on cup, mockup' },
            { src: w('brew-pods/logo-grounds'), width: 434, height: 302, alt: 'The Brew Pods logo on four colour grounds', caption: 'Logo on brand colours' },
            { src: w('brew-pods/primary-logo'), width: 433, height: 242, alt: 'The Brew Pods primary logo with its clear space', caption: 'Primary logo' },
        ],
        cards: [
            { title: 'Four colours', tone: 'cream', lines: [], swatches: ['#583A2F', '#D6E8FE', '#30432F', '#FAECBD'] },
            { title: 'Planned, 1 to 15 September 2026', tone: 'ink', lines: ['10 feed posts', '3 stories'] },
        ],
        source: 'Deck slides 15 and 16',
    },
    {
        slug: 'omniyat',
        discipline: 'social',
        name: 'OMNIYAT',
        line: 'thirteen months of social content.',
        tags: ['Social media', 'Apr 2025 to Apr 2026'],
        context:
            'From April 2025 to April 2026 we published 123 posts for OMNIYAT in Dubai: 79 carousels, 43 reels and 1 static.',
        approach:
            'The captions run on five pillars: launches, residences, milestones, partners, and nation and events. In January 2026 the 20 year series ran 13 posts, with four partner reels for Dorchester Collection, Gilles & Boissier, Foster + Partners and Zaha Hadid Architects.',
        media: [
            { src: w('omniyat/reel-cover'), width: 433, height: 300, alt: 'Cover frame of an OMNIYAT reel showing a tower', caption: 'Top reel by engagement, October 2025' },
        ],
        cards: [
            { title: 'Five pillars', tone: 'red', lines: ['Launches', 'Residences', 'Milestones', 'Partners', 'Nation and events'] },
            { title: 'The 20 year series', tone: 'cream', lines: ['Dorchester Collection', 'Gilles & Boissier', 'Foster + Partners', 'Zaha Hadid Architects'] },
            { title: 'What 123 posts were', tone: 'ink', lines: ['79 carousels', '43 reels', '1 static'] },
        ],
        results: [
            { figure: '123', label: 'posts published', period: 'Apr 2025 to Apr 2026' },
            { figure: '17.5', unit: 'M', label: 'reel plays across 43 reels, 6.6M of it on two reels', period: 'Apr 2025 to Apr 2026' },
            { figure: '65', unit: 'K', label: 'likes and comments', period: 'Apr 2025 to Apr 2026' },
            { figure: '7', unit: 'x', label: 'engagement per post, 167 to 1,212, lowest to peak month', period: 'Apr to Oct 2025' },
            { figure: '2.74', unit: 'M', label: 'plays on the top reel by engagement', period: 'Oct 2025' },
            { figure: '1.82', unit: 'M', label: 'plays on the anniversary reel', period: '16 Jan 2026' },
        ],
        source: 'Deck slides 17 to 19',
    },
    {
        slug: 'avantus',
        discipline: 'social',
        name: 'Avantus',
        line: 'an Instagram grid designed as nine carousels.',
        tags: ['Social media', 'Design preview'],
        context:
            'Avantus describes itself as a full-funnel growth stack working across India and the UAE. The grid explains what it does, one case per carousel.',
        approach:
            'Nine carousels of six slides each, built as a grid you can tap through before anything is posted. This is a design preview: the photography is placeholder stock and some items still need Avantus sign-off before posting.',
        media: [9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => ({
            src: w(`avantus/post-0${n}`),
            width: 800,
            height: 1000,
            alt: `Cover of Avantus carousel ${n}`,
        })),
        link: { label: 'Open the grid preview', href: '/avantus_v2' },
        source: 'The grid preview in this repository, static/avantus_v2',
    },
    {
        slug: 'ekaya-decors',
        discipline: 'social',
        name: 'Ekaya Decors',
        line: 'an Instagram calendar for late November.',
        tags: ['Social media', '16 Nov to 2 Dec 2026'],
        context: 'Fifteen posts made for the calendar that ran from 16 November to 2 December 2026.',
        approach: 'The calendar included a reel, published on 18 November 2026.',
        media: [{ src: w('ekaya/logo'), width: 834, height: 507, alt: 'Ekaya Decors logo' }],
        cards: [{ title: '16 November to 2 December 2026', tone: 'red', lines: ['15 posts', '1 reel, published 18 November'] }],
        source: '7-CONTENT-NOTES.txt. The post images have not been supplied yet',
    },
    {
        slug: 'keep-hunting',
        discipline: 'film',
        name: 'Gully Labs x Royal Enfield',
        line: '“Keep Hunting”, a product campaign.',
        tags: ['Film', 'Production', 'Post-production'],
        context: 'A product campaign for the Gully Labs and Royal Enfield Hunter 350 collaboration, April 2025.',
        approach: 'Our role was production and post-production.',
        media: [
            { src: w('keep-hunting/campaign'), width: 886, height: 911, alt: 'Campaign artwork with a green and yellow sneaker over a street scene', caption: 'Product campaign' },
            { src: w('keep-hunting/launch-creative'), width: 433, height: 577, alt: 'Launch artwork with a white sneaker', caption: 'Launch creative' },
        ],
        source: 'Deck slide 25',
    },
]

// Music videos. These are individual production credits, released under other banners.
export const credits: Credit[] = [
    { title: 'Jhaag', artist: 'Chaar Diwaari', image: { src: w('credits/jhaag'), width: 426, height: 184, alt: 'Still from the Jhaag music video' } },
    { title: 'Farebi', artist: 'Chaar Diwaari x Raftaar', image: { src: w('credits/farebi'), width: 425, height: 184, alt: 'Still from the Farebi music video' } },
    { title: 'Shut Up', artist: 'KR$NA', image: { src: w('credits/shut-up'), width: 424, height: 184, alt: 'Still from the Shut Up music video' } },
    { title: 'Love Sex Dhokha', artist: 'Chaar Diwaari', image: { src: w('credits/love-sex-dhokha'), width: 426, height: 184, alt: 'Still from the Love Sex Dhokha music video' } },
    { title: 'Thehra', artist: 'Chaar Diwaari', image: { src: w('credits/thehra'), width: 425, height: 184, alt: 'Still from the Thehra music video' } },
    { title: 'Je Tu Hundi Naal', artist: 'Burrah ft. Jizzy', image: { src: w('credits/je-tu-hundi-naal'), width: 424, height: 184, alt: 'Still from the Je Tu Hundi Naal music video' } },
]

export const groups: { id: 'brands' | 'social' | 'film'; title: string; intro: string }[] = [
    { id: 'brands', title: 'Brands', intro: 'Pepper Pods, Pepper Mint and Brew Pods share one address: Hotel Tushar Elegant, Kavi Nagar, Ghaziabad.' },
    { id: 'social', title: 'Social', intro: 'Calendars, shoots and community.' },
    { id: 'film', title: 'Film', intro: 'Music videos and branded films.' },
]
