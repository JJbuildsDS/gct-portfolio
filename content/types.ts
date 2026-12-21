export type Discipline = 'brands' | 'social' | 'film'

export type Media = {
    /** Path under /public */
    src: string
    width: number
    height: number
    alt: string
    /** Short line shown under the tile. */
    caption?: string
}

export type Result = {
    figure: string
    unit?: string
    label: string
    /** Date range the figure covers, as printed in the source. */
    period?: string
}

export type Project = {
    slug: string
    discipline: Discipline
    name: string
    /** What the work was, in one line. Reads as "Name: line". */
    line: string
    tags: string[]
    context: string
    approach: string
    media: Media[]
    results?: Result[]
    /** Where every fact and figure in this block comes from. */
    source: string
    link?: { label: string; href: string }
    /** Shown under the strip when the media needs a plain note. */
    note?: string
}

export type Credit = {
    title: string
    artist: string
    image: Media
}
