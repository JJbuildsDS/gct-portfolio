import manifest from './media-manifest.json'
import type { Section, Tile } from './types'

// Every line and figure below is copied from a supplied file. Sources:
// - Studio-GCT-Portfolio-Deck.pdf, slide numbers in the comments
// - 7-CONTENT-NOTES.txt for Ekaya Decors
// - static/avantus/index.html for Avantus
// - YouTube pages opened on 21 Dec 2026 for the music video titles, artists and views
// Anything missing is listed in GAPS.md and left off the page.

const sizes = manifest as Record<string, number[]>

function tile(name: string, alt: string, caption?: string, extra: Partial<Tile> = {}): Tile
{
    const size = sizes[name]
    if(!size)
        throw new Error(`No media named ${name} in media-manifest.json`)
    const src = name.startsWith('avantus/') ? `/avantus/img/v2/${name.slice(8)}.webp` : `/gct/media/${name}.webp`
    return { src, width: size[0], height: size[1], alt, caption, ...extra }
}

const YOUTUBE_CHECKED = 'YouTube, checked 21 Dec 2026'
const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`

export const work: Section[] = [
    {
        id: 'brands',
        title: 'Brands',
        intro: 'Identities, guidelines, menus and feeds, built from one story per brand.',
        projects: [
            {
                // Deck slides 6 to 11.
                id: 'pepper-pods',
                name: 'Pepper Pods',
                line: 'A legacy, served fresh.',
                tags: ['Branding', 'Social media', 'Print', 'Kavi Nagar, Ghaziabad'],
                context: 'Pepper Pods is the restaurant at Hotel Tushar Elegant in Kavi Nagar. It looked like every other restaurant in Ghaziabad.',
                approach: 'We branded it into the city\u2019s premium table: a 23 page brand playbook, a 15 page menu designed and typeset in-house, print, and one story across the feed. August 2026 carried 4 reels, 8 carousels and 19 statics.',
                tiles: [
                    tile('pepper-pods/post-starters', 'Instagram post: a tray of hara bhara kebabs with the line Someone wants starters first', 'Instagram, designed in-house'),
                    tile('pepper-pods/post-reserve', 'Instagram post: the dining room with the line Reserve before you regret', 'Instagram, designed in-house'),
                    tile('pepper-pods/reel-makkhan', 'Still from a reel: steel pans on a lit stove in the kitchen', 'Reel: Makkhan ki Nazaakat'),
                    tile('pepper-pods/shot-dal', 'A bowl of dal with a swirl of cream, seen from above', 'Shot in-house'),
                    tile('pepper-pods/logo', 'Pepper Pods logo in brown on parchment, inside its safe zone', 'Logo and safe zone'),
                    tile('pepper-pods/palette', 'Three colour swatches: Heritage Brown, Parchment and Yummave', 'Palette'),
                    tile('pepper-pods/type-recia', 'Type specimen in Recia with the line A Legacy, Served Fresh.', 'Recia, display'),
                    tile('pepper-pods/logo-colourways', 'The Pepper Pods mark on four colour grounds', 'Mark on four grounds'),
                    tile('pepper-pods/menu-cover', 'Menu cover with line drawings of vegetables and spices around the logo', 'Menu, 15 pages'),
                    tile('pepper-pods/menu-pages', 'Four inside pages of the menu', 'Designed and typeset in-house'),
                    tile('pepper-pods/pamphlet-1', 'Pamphlet front: bowls of curry and breads with the line Elegance at your plate', 'Pamphlet, page 1'),
                    tile('pepper-pods/pamphlet-2', 'Pamphlet back with an offer and a plate of starters', 'Pamphlet, page 2'),
                    tile('pepper-pods/post-nandotsav', 'Instagram post for Nandotsav, a bhajan evening', 'Instagram, designed in-house'),
                ],
                results: [
                    { figure: '+460%', label: 'Instagram follower growth, 250 to 1,400' },
                    { figure: '61.7%', label: 'views from non-followers', when: '23 Jun to 20 Sep 2026' },
                    { figure: '+10.7%', label: 'more accounts reached', when: '23 Jun to 20 Sep 2026' },
                    { figure: '33,669', label: 'views in 90 days', when: '23 Jun to 20 Sep 2026' },
                    { figure: '2,001', label: 'interactions', when: '23 Jun to 20 Sep 2026' },
                    { figure: '100+', label: 'pieces published' },
                ],
            },
            {
                // Deck slides 12 to 14. No results are given on the deck.
                id: 'pepper-mint',
                name: 'Pepper Mint',
                line: 'Press play on joy.',
                tags: ['Branding', 'Social media', 'Kavi Nagar, Ghaziabad'],
                context: 'Pepper Mint is the play zone at Hotel Tushar Elegant: VR gaming, soft play, arcade and bowling.',
                approach: 'A 21 page brand guideline with the line \u201CWhere fun never hits pause\u201D, then a feed built on it: a birthday campaign and the series Pick your zone.',
                tiles: [
                    tile('pepper-mint/post-pick-your-zone', 'Instagram post: Pick your zone, only in Peppermint', 'Instagram, designed in-house'),
                    tile('pepper-mint/series-pick-your-zone', 'Four posts from a series: VR gaming, soft play, arcade and bowling', 'Series: Pick your zone'),
                    tile('pepper-mint/logo', 'Pepper Mint logo inside its clear space', 'Logo and clear space'),
                    tile('pepper-mint/palette', 'Six colour swatches from blue and pink to off-white', 'Palette'),
                    tile('pepper-mint/birthday-campaign', 'Two birthday campaign posts with speech bubbles and a cake', 'Birthday campaign'),
                    tile('pepper-mint/logo-colourways', 'The Pepper Mint logo on four colour grounds', 'Logo on four grounds'),
                    tile('pepper-mint/type-gotham', 'Type specimen in Gotham with the line Where fun never hits pause', 'Gotham, text'),
                    tile('pepper-mint/post-where-are-you-going', 'Instagram post: You walk in Pepper Mint, where are you going?', 'Instagram, designed in-house'),
                ],
            },
            {
                // Deck slides 15 and 16. No results are given on the deck.
                id: 'brew-pods',
                name: 'Brew Pods',
                line: 'Coffee first.',
                tags: ['Branding', 'Social media', 'Kavi Nagar, Ghaziabad'],
                context: 'Brew Pods is the coffee brand at Hotel Tushar Elegant.',
                approach: 'A mark built around a moka pot, set in Sentient and General Sans on four colour grounds. The first content plan covers 1 to 15 September 2026: 10 feed posts and 3 stories.',
                tiles: [
                    tile('brew-pods/cup-mockup', 'A paper cup with the Brew Pods mark under an espresso machine', 'Mark on cup, mockup'),
                    tile('brew-pods/logo', 'Brew Pods round mark with a moka pot, cream on green', 'Primary logo'),
                    tile('brew-pods/palette', 'Four colour swatches: brown, pale blue, green and cream', 'Palette'),
                    tile('brew-pods/logo-colourways', 'The Brew Pods logo on four colour grounds', 'Logo on four grounds'),
                    tile('brew-pods/type-sentient', 'Type specimen: Sentient, the primary font', 'Sentient, display'),
                    tile('brew-pods/type-general-sans', 'Type specimen: General Sans, the secondary font', 'General Sans, text'),
                ],
            },
            {
                // 7-CONTENT-NOTES.txt. Approved to show by Jasraaj on 21 Dec 2026. Post images not yet supplied.
                id: 'ekaya-decors',
                name: 'Ekaya Decors',
                line: 'An Instagram calendar, 16 November to 2 December 2026.',
                tags: ['Social media'],
                approach: 'Fifteen posts, two profile mockups and a reel published on 18 November 2026.',
                tiles: [
                    tile('ekaya/logo', 'Ekaya Decors logo, white on black', 'Ekaya Decors'),
                ],
                pending: 'Posts and reel to be added',
            },
        ],
    },
    {
        id: 'social',
        title: 'Social',
        intro: 'Calendars, carousels and reels, with the numbers that came back.',
        projects: [
            {
                // Deck slides 17 to 19. Posts from the engagement period only. No follower totals.
                id: 'omniyat',
                name: 'OMNIYAT',
                line: 'Thirteen months of social content.',
                tags: ['Social media', 'Dubai', 'Apr 2025 to Apr 2026'],
                context: 'Social content for OMNIYAT in Dubai from April 2025 to April 2026: 123 posts, made up of 79 carousels, 43 reels and 1 static.',
                approach: 'Five content pillars, taken from the captions: launches, residences, milestones, partners, nation and events. In January 2026 the 20-year series ran four partner reels, for Dorchester Collection, Gilles & Boissier, Foster + Partners and Zaha Hadid Architects.',
                tiles: [
                    tile('omniyat/top-reel-oct-2025', 'Reel cover: a rendering of a metal-clad tower, marked 2.74M plays', 'Top reel by engagement, Oct 2025'),
                    tile('omniyat/engagement-by-month', 'Bar chart of likes and comments per month, peaking at 14,546 in October', 'Likes and comments per month, 123 posts'),
                ],
                pending: 'Post images to be added',
                results: [
                    { figure: '123', label: 'posts published', when: 'Apr 2025 to Apr 2026' },
                    { figure: '17.5M', label: 'reel plays across 43 reels, 6.6M of it on two reels', when: 'Apr 2025 to Apr 2026' },
                    { figure: '65K', label: 'likes and comments', when: 'Apr 2025 to Apr 2026' },
                    { figure: '7x', label: 'engagement per post, 167 to 1,212, lowest to peak month', when: 'Apr to Oct 2025' },
                    { figure: '2.74M', label: 'plays, top reel by engagement', when: 'Oct 2025' },
                    { figure: '1.82M', label: 'plays on the anniversary reel', when: '16 Jan 2026' },
                ],
            },
            {
                // static/avantus/index.html. Approved to show by Jasraaj on 21 Dec 2026.
                id: 'avantus',
                name: 'Avantus',
                line: 'An Instagram grid, designed as nine carousels.',
                tags: ['Social media', 'Carousel design', 'Design preview'],
                context: 'Avantus is a full-funnel growth agency working in India and the UAE.',
                approach: 'Nine carousels of seven slides each, laid out as a profile grid you can tap and swipe. It is a design preview, not a live page, and its photography is placeholder stock.',
                tiles: [9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) =>
                    tile(`avantus/p0${n}-1`, `Cover slide of carousel ${n} in the Avantus grid preview`, `Carousel ${n} of 9, cover`)),
                link: { label: 'Open the grid preview', href: '/avantus' },
            },
        ],
    },
    {
        id: 'film',
        title: 'Film',
        intro: 'Production credits and product films.',
        dark: true,
        projects: [
            {
                // Deck slide 26. Titles, artists and views confirmed on each YouTube page on 21 Dec 2026.
                id: 'music-videos',
                name: 'Music videos',
                line: 'Production credits on six videos.',
                tags: ['Film', 'Production credits'],
                context: 'Our production arm is Bewafool, led by Shaurya Singh.',
                approach: 'These are individual production credits. The videos were released under other banners.',
                tiles: [
                    tile('music-videos/jhaag', 'Still from the Jhaag music video', 'Jhaag, Chaar Diwaari', { meta: '12.1M views', href: yt('Dqk2LyrtTBU') }),
                    tile('music-videos/farebi', 'Still from the Farebi music video', 'Farebi, Chaar Diwaari x Raftaar', { meta: '8.3M views', href: yt('Pirzg-F_aag') }),
                    tile('music-videos/shut-up', 'Still from the Shut Up music video', 'Shut Up, KR$NA', { meta: '6.8M views', href: yt('utBqTEBE998') }),
                    tile('music-videos/lovesexdhoka', 'Still from the LOVESEXDHOKA!!! music video', 'LOVESEXDHOKA!!!, Chaar Diwaari', { meta: '3.5M views', href: yt('42J5m3t4klw') }),
                    tile('music-videos/thehra', 'Still from the Thehra music video', 'Thehra, Chaar Diwaari', { meta: '1.2M views', href: yt('pzd31rybIuk') }),
                    tile('music-videos/je-tu-hundi-naal', 'Still from the Je Tu Hundi Naal music video', 'Je Tu Hundi Naal, Burraah ft. Jizzy', { meta: '178K views', href: yt('Ip_2x4SSxEQ') }),
                ],
                resultsNote: `Views: ${YOUTUBE_CHECKED}. Each still opens the video on YouTube.`,
            },
            {
                // Deck slide 25.
                id: 'gully-labs-royal-enfield',
                name: 'Gully Labs x Royal Enfield',
                line: 'Keep Hunting.',
                tags: ['Film', 'Product campaign', 'April 2025'],
                context: 'A product campaign for the Hunter 350 collaboration, April 2025.',
                approach: 'Our role: production and post-production.',
                tiles: [
                    tile('gully-labs/keep-hunting-1', 'A green and yellow sneaker over a street scene with the words Keep Hunting', 'Product campaign'),
                    tile('gully-labs/keep-hunting-2', 'A black and white sneaker over a street crossing with the words Keep Hunting', 'Launch creative'),
                ],
                pending: 'Film to be added',
            },
        ],
    },
    {
        id: 'events',
        title: 'Events',
        projects: [
            {
                // Named in the brief. No files or description supplied yet.
                id: 'german-embassy-christmas-carnival',
                name: 'German Embassy Christmas Carnival',
                line: '',
                tags: ['Events'],
                tiles: [],
                pending: 'Photos and details to be added',
            },
        ],
    },
]

// Deck slides 2 and 3.
export const about = {
    statement: 'Great product requires great branding.',
    changes: [
        { title: 'One story', text: 'Written down, signed off, used everywhere.' },
        { title: 'One look', text: 'So every post, print and event is recognisably you.' },
        { title: 'One team', text: 'On hand every week, reporting every month.' },
    ],
    steps: [
        { title: 'Story first', text: 'Brand story before anything else.' },
        { title: 'One look', text: 'Identity built from that story.' },
        { title: 'Every week', text: 'Calendar, shoots, posts, same story.' },
        { title: 'Every month', text: 'Plain numbers, next sprint.' },
    ],
    services: [
        { title: 'Branding', text: 'Identity, guidelines, print' },
        { title: 'Social media', text: 'Calendars, shoots, community' },
        { title: 'Film', text: 'Music videos, branded films' },
        { title: 'Live', text: 'Full-set coverage, cutdowns' },
        { title: 'Campaigns', text: 'WhatsApp, ads, digital' },
    ],
}
