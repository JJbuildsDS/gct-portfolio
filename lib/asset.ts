/** Where the site is mounted: '' at the domain root, '/testweb' for the test address. */
export const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Address of a file in public/, wherever the site is mounted. */
export const asset = (path: string) => `${base}${path}`
