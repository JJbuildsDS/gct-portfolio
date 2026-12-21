export type Tile = {
    /** Path under /gct/media without extension, or an absolute path for files that already live elsewhere. */
    src: string
    width: number
    height: number
    alt: string
    /** Short line under the tile. Taken from the source label, never invented. */
    caption?: string
    /** Second caption line: a date, a count with its check date, a credit. */
    meta?: string
    /** Opens in a new tab. Only set when a real link exists. */
    href?: string
}

export type Result = {
    figure: string
    label: string
    /** Date range or check date, as printed on the source. */
    when?: string
}

export type Project = {
    id: string
    name: string
    /** One line after the name, as in "Name: what was made". */
    line: string
    tags: string[]
    context?: string
    approach?: string
    tiles: Tile[]
    /** Shown as a quiet tile at the end of the strip when media is still missing. */
    pending?: string
    results?: Result[]
    resultsNote?: string
    link?: { label: string; href: string; external?: boolean }
}

export type Section = {
    id: string
    title: string
    /** One sentence under the section title. */
    intro?: string
    dark?: boolean
    projects: Project[]
}
