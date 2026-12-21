import type { Discipline } from './types'

/*
 * Every fact below is copied from a file supplied by Jasraaj. The source for
 * each project is listed in its `sources` field. Slide numbers refer to
 * Studio-GCT-Portfolio-Deck.pdf. Nothing here is estimated.
 *
 * Tiles are crops of deck slides (tools/site/crop_media.py), because the
 * project media folder and the videos have not been supplied yet. See GAPS.md.
 */

const t = (src: string, w: number, h: number, alt: string, extra: Partial<import('./types').Tile> = {}) =>
    ({ src, w, h, alt, ...extra })

export const work: Discipline[] = [
    {
        id: 'brands',
        title: 'Brands',
        intro: 'One family business in Kavi Nagar, Ghaziabad. Hotel Tushar Elegant, and the restaurant, coffee and play brands at its address.',
        ground: 'cream',
        projects: [
            {
                slug: 'pepper-pods',
                name: 'Pepper Pods',
                line: 'a new identity, menu and feed for the restaurant at Hotel Tushar Elegant.',
                tags: ['Brand identity', 'Print', 'Social media'],
                context: [
                    'Pepper Pods looked like every other restaurant in Ghaziabad.',
                    'We branded it into the city\u2019s premium table. Its line: A legacy, served fresh.',
                ],
                approach: [
                    'A 23-page brand playbook in Heritage Brown, Parchment and Yummave, set in Recia and Supreme. A 15-page menu and a two-page pamphlet, designed and typeset in-house.',
                    'Instagram designed and shot in-house. The August 2026 calendar carried 4 reels, 8 carousels and 19 statics.',
                ],
                tiles: [
                    t('pepper-pods/shot-in-house', 433, 557, 'A bowl of dal with a swirl of cream, shot from above on a dark cloth'),
                    t('pepper-pods/post-starters', 229, 285, 'Instagram post: a hand holding a tray of hara bhara kebabs, with the line Someone wants starters first', { fit: 'frame', ground: '#5C4133' }),
                    t('pepper-pods/pamphlet-1', 378, 471, 'Pamphlet page one: bowls of curry and a naan from above, with the line Elegance at your plate'),
                    t('pepper-pods/palette', 886, 304, 'Pepper Pods palette: Heritage Brown, Parchment and Yummave'),
                    t('pepper-pods/menu-cover', 382, 498, 'Pepper Pods menu cover, a line drawing of spices and vegetables around the logo'),
                    t('pepper-pods/menu-pages', 400, 518, 'Four menu pages: inter continental, soups, veg starters and veg main course'),
                    t('pepper-pods/post-reserve', 229, 285, 'Instagram post: the dining room, with the line Reserve before you regret', { fit: 'frame', ground: '#DCD2C3' }),
                    t('pepper-pods/logo-grounds', 433, 304, 'The Pepper Pods mark on four colour grounds'),
                    t('pepper-pods/reel-frame', 434, 557, 'A frame from the reel Makkhan ki Nazaakat: steel pans on a lit stove', { caption: 'Reel: Makkhan ki Nazaakat' }),
                    t('pepper-pods/pamphlet-2', 377, 471, 'Pamphlet page two, with an offer and a line in Hindi'),
                    t('pepper-pods/type-display', 434, 628, 'Recia, the display typeface, with the line A Legacy, Served Fresh.'),
                ],
                results: [
                    { figure: '+460', unit: '%', label: 'Instagram follower growth, 250 to 1,400', period: '23 Jun to 20 Sep 2026' },
                    { figure: '33,669', label: 'views in 90 days', period: '23 Jun to 20 Sep 2026' },
                    { figure: '61.7', unit: '%', label: 'of views from non-followers', period: '23 Jun to 20 Sep 2026' },
                    { figure: '+10.7', unit: '%', label: 'more accounts reached', period: '23 Jun to 20 Sep 2026' },
                    { figure: '2,001', label: 'interactions', period: '23 Jun to 20 Sep 2026' },
                ],
                sources: ['Deck slides 6 to 11', 'Deck slide 28'],
            },
            {
                slug: 'pepper-mint',
                name: 'Pepper Mint',
                line: 'an identity and a feed for the play zone at Hotel Tushar Elegant.',
                tags: ['Brand identity', 'Social media'],
                context: [
                    'Pepper Mint is the play zone at the same address: soft play, arcade, bowling and VR gaming.',
                    'Its brand voice fits in four words: Press play on joy.',
                ],
                approach: [
                    'Brand guidelines over 21 pages, with a six-colour palette and a logo that holds on four grounds.',
                    'On Instagram, a birthday campaign and the series Pick your zone, with one post each for VR gaming, soft play, arcade and bowling.',
                ],
                tiles: [
                    t('pepper-mint/series-pick-your-zone', 845, 213, 'Four posts from the series Pick your zone: VR gaming, soft play, arcade and bowling', { fit: 'frame', ground: '#1A1A1D', caption: 'Series: Pick your zone' }),
                    t('pepper-mint/palette', 886, 304, 'Pepper Mint palette of six colours'),
                    t('pepper-mint/post-pick-your-zone', 229, 285, 'Instagram post: arcade machines and a slide, with the line Pick your zone', { fit: 'frame', ground: '#1B5B5C' }),
                    t('pepper-mint/logo-grounds', 433, 304, 'The Pepper Mint logo on four colour grounds'),
                    t('pepper-mint/birthday-2', 169, 213, 'Birthday campaign post: Birthdays go harder here', { fit: 'frame', ground: '#8A203B', caption: 'Birthday campaign' }),
                    t('pepper-mint/reel-frame', 434, 628, 'A frame from the reel Birthdays: a player in a VR headset at an arcade machine', { caption: 'Reel: Birthdays' }),
                    t('pepper-mint/post-walk-in', 229, 285, 'Instagram post: a corridor, with the line You walk in Pepper Mint, where are you going?', { fit: 'frame', ground: '#1A1A1D' }),
                    t('pepper-mint/type-text', 433, 628, 'Gotham, the text typeface, with the line Where fun never hits pause'),
                ],
                sources: ['Deck slides 12 to 14'],
            },
            {
                slug: 'brew-pods',
                name: 'Brew Pods',
                line: 'a mark, a palette and a first content plan for the coffee brand at Hotel Tushar Elegant.',
                tags: ['Brand identity', 'Social media'],
                context: [
                    'Brew Pods is the coffee brand at the Kavi Nagar address. Its line is two words long: Coffee first.',
                ],
                approach: [
                    'A round moka pot mark that sits on four colour grounds, set with Sentient for display and General Sans for text.',
                    'A first content plan for 1 to 15 September 2026: 10 feed posts and 3 stories.',
                ],
                tiles: [
                    t('brew-pods/cup-mockup', 887, 628, 'The Brew Pods mark on a pale blue paper cup under an espresso machine', { caption: 'Mark on cup, mock-up' }),
                    t('brew-pods/palette', 886, 304, 'Brew Pods palette of four colours'),
                    t('brew-pods/primary-logo', 433, 304, 'The Brew Pods primary logo on dark green'),
                    t('brew-pods/creative-first-cup', 204, 254, 'Poster: Coffee from the first cup to last', { fit: 'frame', ground: '#583A2F' }),
                    t('brew-pods/logo-grounds', 433, 304, 'The Brew Pods wordmark on four colour grounds'),
                    t('brew-pods/type', 887, 304, 'Sentient and General Sans, the two Brew Pods typefaces'),
                ],
                sources: ['Deck slides 5, 15 and 16'],
            },
            {
                slug: 'ekaya-decors',
                name: 'Ekaya Decors',
                line: 'an Instagram calendar for 16 November to 2 December 2026.',
                tags: ['Social media'],
                context: [
                    'Fifteen Instagram posts for the calendar that ran from 16 November to 2 December 2026, with two profile mock-ups.',
                ],
                approach: [
                    'One reel from the calendar was published on 18 November 2026.',
                ],
                tiles: [
                    t('ekaya-decors/logo', 834, 507, 'Ekaya Decors logo, white on black'),
                ],
                note: 'The posts and the reel will be added here once the files arrive.',
                sources: ['7-CONTENT-NOTES.txt, project media and videos sections', 'ekaya.png'],
            },
        ],
    },
    {
        id: 'social',
        title: 'Social',
        ground: 'cream',
        projects: [
            {
                slug: 'omniyat',
                name: 'OMNIYAT',
                line: 'thirteen months of social content, April 2025 to April 2026.',
                tags: ['Social media', 'Dubai'],
                context: [
                    'Across the thirteen months the feed carried 123 posts: 79 carousels, 43 reels and 1 static.',
                ],
                approach: [
                    'Five content pillars, drawn from the captions: launches, residences, milestones, partners, and nation and events.',
                    'In January 2026 the 20-year series ran as partner reels for Dorchester Collection, Gilles & Boissier, Foster + Partners and Zaha Hadid Architects.',
                ],
                tiles: [
                    t('omniyat/reel-cover', 433, 294, 'Cover frame of a reel: a rounded metal-clad tower against the sky'),
                    t('omniyat/engagement-by-month', 886, 466, 'Bar chart of likes and comments per month across 123 posts, April 2025 to April 2026, with October highest at 14,546', { caption: 'Engagement by month, Apr 2025 to Apr 2026' }),
                    t('omniyat/pillars', 887, 466, 'The five content pillars: Launches, Residences, Milestones, Partners, Nation and events'),
                    t('omniyat/january-2026', 433, 465, 'Calendar of January 2026 with 13 posts marked: 8 reels and 5 carousels', { caption: 'January 2026, 13 posts' }),
                ],
                results: [
                    { figure: '17.5', unit: 'M', label: 'reel plays across 43 reels, 6.6M of it on two reels', period: 'Apr 2025 to Apr 2026' },
                    { figure: '65', unit: 'K', label: 'likes and comments', period: 'Apr 2025 to Apr 2026' },
                    { figure: '7', unit: 'x', label: 'engagement per post, 167 to 1,212, lowest to peak month', period: 'Apr to Oct 2025' },
                    { figure: '2.74', unit: 'M', label: 'plays on the top reel by engagement', period: 'Oct 2025' },
                    { figure: '1.82', unit: 'M', label: 'plays on the anniversary reel', period: '16 Jan 2026' },
                ],
                sources: ['Deck slides 17 to 19'],
            },
            {
                slug: 'avantus',
                name: 'Avantus',
                line: 'an Instagram carousel system for a full-funnel growth agency.',
                tags: ['Social media', 'Carousel design'],
                context: [
                    'Avantus is a full-funnel growth agency working across India and the UAE. Its own line: Brand to revenue, engineered.',
                ],
                approach: [
                    'Nine carousels on one grid. Each cover pairs a plain claim with one cut-out image, and each carousel tells one Avantus case study or idea.',
                    'This is a design preview and not a live page. The photography in it is placeholder stock for layout review.',
                ],
                tiles: [
                    t('avantus/cover-09', 640, 800, 'Carousel cover: We don\u2019t blindly run campaigns when every rupee is tied to revenue'),
                    t('avantus/cover-01', 640, 800, 'Carousel cover: Your leads went quiet. Our AI called them.'),
                    t('avantus/cover-08', 640, 800, 'Carousel cover: Win the pharma buyer before the first call'),
                    t('avantus/cover-04', 640, 800, 'Carousel cover: Your users don\u2019t quit. They trip on one step.'),
                    t('avantus/cover-07', 640, 800, 'Carousel cover: Selling a tower that\u2019s still a drawing'),
                    t('avantus/cover-02', 640, 800, 'Carousel cover: Stop marketing to everyone. Pick 180.'),
                ],
                link: { label: 'Open the grid preview', href: '/avantus_v2' },
                sources: ['static/avantus_v2/index.html and static/avantus_v2/img12 in this repo'],
            },
        ],
    },
    {
        id: 'film',
        title: 'Film',
        intro: 'Our production arm is Bewafool, led by Shaurya Singh.',
        ground: 'black',
        projects: [
            {
                slug: 'gully-labs-royal-enfield',
                name: 'Gully Labs x Royal Enfield',
                line: 'production and post-production for the Hunter 350 collaboration.',
                tags: ['Film', 'Product campaign', 'April 2025'],
                context: [
                    'A product campaign and launch creative for the Gully Labs and Royal Enfield Hunter 350 collaboration, April 2025. The line on the artwork: Keep hunting.',
                ],
                approach: [
                    'Our role: production and post-production.',
                ],
                tiles: [
                    t('gully-labs-royal-enfield/campaign', 886, 881, 'Campaign still: a green and yellow sneaker over a street scene, with the words Keep Hunting', { caption: 'Product campaign' }),
                    t('gully-labs-royal-enfield/launch-creative', 434, 557, 'Launch creative: a black and white sneaker over a city crossing', { caption: 'Launch creative' }),
                ],
                sources: ['Deck slide 25'],
            },
            {
                slug: 'music-videos',
                name: 'Music videos',
                line: 'production credits on six releases.',
                tags: ['Film', 'Production credits'],
                context: [
                    'These are individual production credits. Each video was released under another banner.',
                ],
                approach: [
                    'Jhaag, Love Sex Dhokha and Thehra by Chaar Diwaari. Farebi by Chaar Diwaari x Raftaar. Shut Up by KR$NA. Je Tu Hundi Naal by Burrah.',
                ],
                tiles: [
                    t('music-videos/jhaag', 433, 244, 'Thumbnail of the music video Jhaag', { caption: 'Jhaag, Chaar Diwaari' }),
                    t('music-videos/farebi', 434, 244, 'Thumbnail of the music video Farebi', { caption: 'Farebi, Chaar Diwaari x Raftaar' }),
                    t('music-videos/shut-up', 433, 244, 'Thumbnail of the music video Shut Up', { caption: 'Shut Up, KR$NA' }),
                    t('music-videos/love-sex-dhokha', 433, 244, 'Thumbnail of the music video Love Sex Dhokha', { caption: 'Love Sex Dhokha, Chaar Diwaari' }),
                    t('music-videos/thehra', 434, 244, 'Thumbnail of the music video Thehra', { caption: 'Thehra, Chaar Diwaari' }),
                    t('music-videos/je-tu-hundi-naal', 433, 244, 'Thumbnail of the music video Je Tu Hundi Naal', { caption: 'Je Tu Hundi Naal, Burrah' }),
                ],
                sources: ['Deck slide 26', '7-CONTENT-NOTES.txt, music video credits'],
            },
        ],
    },
]

/*
 * Waiting on Jasraaj, so not on the page. Listed here so the gap is visible in
 * the content file as well as in GAPS.md.
 *
 * - German Embassy Christmas Carnival (Events): no photos, video, dates or text.
 * - AHS: no files, and no yes to show it.
 * - Quratr and the live events work: in the deck, not in the brief.
 * - Pepper Pods client quote: no name, role or permission.
 * - Music video view counts: the deck's six figures and its total do not agree.
 */
