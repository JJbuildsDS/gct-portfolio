/**
 * Everything the work section shows. To add a project, add an entry here;
 * no layout code needs to change.
 *
 * Rules for this file: every fact and figure comes from a supplied file, and
 * the `source` line says which. Anything unconfirmed goes in GAPS.md, not here.
 */
import type { SpiceKey } from '@/lib/brand'
import sizes from './media-sizes.json'

export interface Tile
{
    /** file name in public/site/work, without .webp */
    image: keyof typeof sizes
    alt: string
    /** short caption shown on the tile */
    caption?: string
}

export interface Result
{
    figure: string
    label: string
    period: string
}

export interface Project
{
    id: string
    name: string
    line: string
    tags: string[]
    context: string
    approach: string
    link?: { label: string, href: string }
    tiles: Tile[]
    /** small source images are shown at a smaller height so they stay sharp */
    tileSize?: 'regular' | 'small'
    results?: Result[]
    source: string
}

export interface Discipline
{
    id: string
    title: string
    intro: string
    spice: SpiceKey
    dark?: boolean
    projects: Project[]
}

export const tileSize = (image: Tile['image']) =>
{
    const [width, height] = sizes[image]
    return { width, height }
}

const JUN_TO_SEP = '23 Jun to 20 Sep 2026'
const OMNIYAT_PERIOD = 'Apr 2025 to Apr 2026'

export const disciplines: Discipline[] = [
    {
        id: 'brands',
        title: 'Brands',
        intro: 'One family business in Kavi Nagar, Ghaziabad. A table, a play zone and a coffee bar, each with a flavour of its own.',
        spice: 'ghee',
        projects: [
            {
                id: 'pepper-pods',
                name: 'Pepper Pods',
                line: 'a hotel restaurant, branded into the city’s premium table.',
                tags: ['Branding', 'Social media', 'Print'],
                context: 'The restaurant at Hotel Tushar Elegant. When we met, it looked like every other restaurant in Ghaziabad.',
                approach: 'We wrote the story first, then built everything from it: a 23-page playbook, a 15-page menu, a pamphlet, and a feed that ran 4 reels, 8 carousels and 19 statics in August 2026.',
                tiles: [
                    { image: 'pepper-pods-post-secret-santa', alt: 'Pepper Pods Instagram post: Secret Santa, a lit table with four dishes labelled as hints', caption: 'December 2026 calendar' },
                    { image: 'pepper-pods-menu', alt: 'Pepper Pods menu cover with line-drawn spices, and six inside pages', caption: 'Menu, 15 pages' },
                    { image: 'pepper-pods-dal', alt: 'A bowl of dal makhani with a swirl of cream, from above', caption: 'Shot in-house' },
                    { image: 'pepper-pods-post-soup', alt: 'Pepper Pods Instagram post: three bowls of soup, numbered one to three' },
                    { image: 'pepper-pods-type', alt: 'Pepper Pods display typeface, Recia, with the line A Legacy, Served Fresh' },
                    { image: 'pepper-pods-post-pepper', alt: 'Pepper Pods Instagram post: a hand grinding pepper over a bowl of noodles' },
                    { image: 'pepper-pods-pamphlet-1', alt: 'Pepper Pods pamphlet, page one: a ring of curries around a basket of breads', caption: 'Pamphlet' },
                    { image: 'pepper-pods-marks', alt: 'The Pepper Pods mark on brown, parchment, mauve and black' },
                    { image: 'pepper-pods-reel', alt: 'A steel pan over a blue gas flame in the Pepper Pods kitchen', caption: 'Reel: Makkhan ki Nazaakat' },
                    { image: 'pepper-pods-post-sunday', alt: 'Pepper Pods Instagram post: hands reaching for naan and a bowl of korma' },
                ],
                results: [
                    { figure: '+460%', label: 'follower growth, 250 to 1,400', period: 'Instagram followers' },
                    { figure: '33,669', label: 'views in 90 days', period: JUN_TO_SEP },
                    { figure: '61.7%', label: 'of views from non-followers', period: JUN_TO_SEP },
                    { figure: '+10.7%', label: 'more accounts reached', period: JUN_TO_SEP },
                    { figure: '2,001', label: 'interactions', period: JUN_TO_SEP },
                ],
                source: 'Portfolio deck slides 5 to 11. Instagram posts: static/pepperpods_insta_dec26, only those scheduled before 22 Dec 2026.',
            },
            {
                id: 'pepper-mint',
                name: 'Pepper Mint',
                line: 'a play zone that tells you to press play on joy.',
                tags: ['Branding', 'Social media', 'Campaigns'],
                context: 'The kids’ play zone at the same address: arcade, bowling, VR and soft play.',
                approach: 'A 21-page guideline, a birthday campaign and a series that walks through the zones one by one, all in the language of a game screen.',
                tiles: [
                    { image: 'pepper-mint-post-khelne-chalo', alt: 'Pepper Mint Instagram post: three girls blowing bubbles under the line Khelne chalo', caption: 'Posted December 2026' },
                    { image: 'pepper-mint-palette', alt: 'The Pepper Mint palette: sky blue, pink, near black, teal, maroon and off-white' },
                    { image: 'pepper-mint-reel', alt: 'Frame from the Birthdays reel: a child in a VR headset at a glowing arcade cabinet', caption: 'Reel: Birthdays' },
                    { image: 'pepper-mint-post-5-minute', alt: 'Pepper Mint Instagram post: a soft play slide with a countdown timer', caption: 'December 2026 calendar' },
                ],
                source: 'Portfolio deck slides 12 to 14. Instagram posts: static/peppermint_insta_dec26, only those scheduled before 22 Dec 2026.',
            },
            {
                id: 'brew-pods',
                name: 'Brew Pods',
                line: 'coffee first, everything else second.',
                tags: ['Branding'],
                context: 'The coffee brand of the family, next to the restaurant and the play zone.',
                approach: 'A moka pot mark drawn to hold up on each of its four brand colours, on a cup as well as in a feed. Set in Sentient and General Sans.',
                tiles: [
                    { image: 'brew-pods-cup', alt: 'Brew Pods mark on a pale blue paper cup under an espresso machine, mockup', caption: 'Mockup' },
                    { image: 'brew-pods-marks', alt: 'The Brew Pods logo on brown, pale blue, green and cream' },
                    { image: 'brew-pods-cover', alt: 'Brew Pods brand cover: Coffee first, over a green-tinted photo of a cup' },
                    { image: 'brew-pods-palette', alt: 'The Brew Pods palette: coffee brown, pale blue, deep green and cream' },
                ],
                source: 'Portfolio deck slides 15 and 16.',
            },
        ],
    },
    {
        id: 'social',
        title: 'Social',
        intro: 'Feeds that keep one story going, week after week.',
        spice: 'chutney',
        projects: [
            {
                id: 'omniyat',
                name: 'OMNIYAT',
                line: 'thirteen months of social content for a Dubai developer.',
                tags: ['Social media', 'Reels'],
                context: 'The Dubai developer behind ORLA, AVA, VELA and The Alba. We worked on its Instagram from April 2025 to April 2026.',
                approach: 'Five content pillars: launches, residences, milestones, partners, and nation and events. In January 2026 the 20-year series ran as four partner reels.',
                tiles: [
                    { image: 'omniyat-reel', alt: 'Cover of the top reel by engagement, October 2025: a gold and glass tower, 2.74 million plays', caption: 'Top reel, October 2025' },
                    { image: 'omniyat-cover', alt: 'OMNIYAT, thirteen months of social content, over a waterfront terrace in Dubai' },
                    { image: 'omniyat-months', alt: 'Bar chart of likes and comments per month, April 2025 to April 2026, peaking at 14,546 in October' },
                ],
                results: [
                    { figure: '17.5M', label: 'reel plays on 43 reels, 6.6M of them on two', period: OMNIYAT_PERIOD },
                    { figure: '123', label: 'posts published', period: OMNIYAT_PERIOD },
                    { figure: '65K', label: 'likes and comments', period: OMNIYAT_PERIOD },
                    { figure: '7x', label: 'engagement per post, 167 to 1,212, lowest to peak month', period: 'Apr to Oct 2025' },
                ],
                source: 'Portfolio deck slides 17 to 19.',
            },
            {
                id: 'ekaya',
                name: 'Ekaya Decors',
                line: 'a winter calendar for Instagram.',
                tags: ['Social media', 'Reels'],
                context: 'Instagram for Ekaya Decors, planned and made as one calendar.',
                approach: 'Fifteen posts between 16 November and 2 December 2026, with a reel published on 18 November.',
                tiles: [
                    { image: 'ekaya-logo', alt: 'The Ekaya Decors logo, white on black' },
                ],
                source: '7-CONTENT-NOTES.txt and ekaya.png. The posts and the reel themselves were not supplied.',
            },
            {
                id: 'avantus',
                name: 'Avantus',
                line: 'nine carousels for a growth agency, one idea on each cover.',
                tags: ['Social media', 'Design preview'],
                context: 'Avantus is a full-funnel growth agency working in India and the UAE.',
                approach: 'Plain-spoken covers, black and white photography and a single crimson accent. This is a design preview: the photography is placeholder stock and the posts are not live.',
                link: { label: 'See the grid', href: '/avantus_v2' },
                tiles: [
                    { image: 'avantus-01', alt: 'Avantus cover: Your leads went quiet. Our AI called them. A vintage telephone off the hook', caption: 'Design preview' },
                    { image: 'avantus-07', alt: 'Avantus cover: Selling a tower that’s still a drawing. A line drawing of a tower above a crowd', caption: 'Design preview' },
                    { image: 'avantus-08', alt: 'Avantus cover: Win the pharma buyer before the first call. A flask of crimson liquid', caption: 'Design preview' },
                    { image: 'avantus-02', alt: 'Avantus cover: Stop marketing to everyone. Pick 180. A crowd with a few people circled', caption: 'Design preview' },
                ],
                source: 'static/avantus_v2 (the newest version in the repo). Shown with Jasraaj’s yes of 21 Dec 2026.',
            },
        ],
    },
    {
        id: 'film',
        title: 'Film',
        intro: 'Branded films and music videos.',
        spice: 'tandoor',
        dark: true,
        projects: [
            {
                id: 'gully-labs',
                name: 'Gully Labs x Royal Enfield',
                line: 'a sneaker that goes out and hunts.',
                tags: ['Film', 'Product campaign'],
                context: 'The Hunter 350 collaboration, April 2025.',
                approach: 'Production and post-production.',
                tiles: [
                    { image: 'gully-labs-1', alt: 'Campaign still: a green and yellow suede sneaker in a street lane, inside a crosshair reading Keep Hunting' },
                    { image: 'gully-labs-2', alt: 'Launch creative: a black and white sneaker inside the same crosshair' },
                ],
                source: 'Portfolio deck slide 25.',
            },
            {
                id: 'music-videos',
                name: 'Music videos',
                line: 'production credits, released under other banners.',
                tags: ['Film', 'Production credits'],
                context: 'Six music videos made by our production arm, Bewafool, led by Shaurya Singh.',
                approach: 'These are individual production credits. Each video was released under another banner, not by Studio GCT.',
                tileSize: 'small',
                tiles: [
                    { image: 'film-jhaag', alt: 'Still from Jhaag', caption: 'Jhaag, Chaar Diwaari' },
                    { image: 'film-farebi', alt: 'Still from Farebi', caption: 'Farebi, Chaar Diwaari x Raftaar' },
                    { image: 'film-shut-up', alt: 'Still from Shut Up', caption: 'Shut Up, KR$NA' },
                    { image: 'film-love-sex-dhokha', alt: 'Still from Love Sex Dhokha', caption: 'Love Sex Dhokha, Chaar Diwaari' },
                    { image: 'film-thehra', alt: 'Still from Thehra', caption: 'Thehra, Chaar Diwaari' },
                    { image: 'film-je-tu-hundi-naal', alt: 'Still from Je Tu Hundi Naal', caption: 'Je Tu Hundi Naal, Burrah' },
                ],
                source: 'Portfolio deck slide 26. View counts are left off: see GAPS.md D5.',
            },
        ],
    },
]

/** Portfolio deck slide 3. */
export const services = ['Branding', 'Social media', 'Film', 'Live', 'Campaigns'] as const

export const howItWorks = [
    { title: 'Story first', text: 'Your brand story, written down and signed off before anything else.' },
    { title: 'One look', text: 'An identity built from that story, so every post, print and event is recognisably you.' },
    { title: 'Every week', text: 'Calendar, shoots and posts, all telling the same story.' },
    { title: 'Every month', text: 'A report in plain numbers, then the next sprint.' },
] as const
