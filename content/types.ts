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

/** A tile made of supplied facts, for projects whose artwork is still to come. */
export type Card = {
    title: string
    lines: string[]
    /** Client colours, shown as swatches. Only ever used inside a client's own tile. */
    swatches?: string[]
    tone: 'red' | 'cream' | 'ink'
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
    cards?: Card[]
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
