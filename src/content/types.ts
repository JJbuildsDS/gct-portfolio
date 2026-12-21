export type Tile = {
    /** Path under /gct/work, without extension. */
    src: string
    /** Pixel size of the file as supplied. Tiles are never shown larger than this on a 1x screen. */
    w: number
    h: number
    alt: string
    /** Short caption under the tile, only where the source itself labels the image. */
    caption?: string
    /**
     * cover: the image fills a tile of the strip's height.
     * frame: the image is small, so it sits at its own size on a ground colour
     * taken from the client's palette.
     */
    fit?: 'cover' | 'frame'
    ground?: string
}

export type Result = {
    figure: string
    unit?: string
    label: string
    /** Date range or date the figure was taken, exactly as the source gives it. */
    period: string
}

export type Project = {
    slug: string
    name: string
    /** One line after the name: what was made, and for whom. */
    line: string
    tags: string[]
    context: string[]
    approach: string[]
    tiles: Tile[]
    results?: Result[]
    /** Where every fact in this entry comes from. Not shown on the page. */
    sources: string[]
    link?: { label: string; href: string }
    /** A plain note shown under the text when the source needs one. */
    note?: string
}

export type Discipline = {
    id: string
    title: string
    /** One or two sentences under the section head. */
    intro?: string
    ground: 'cream' | 'black'
    projects: Project[]
}
