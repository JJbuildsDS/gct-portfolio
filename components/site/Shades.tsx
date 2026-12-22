/** The studio's shades mark, drawn as a vector. The only filled glyph on the site. */
export function Shades({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 98 27" className={className} aria-hidden="true" fill="currentColor">
            <path d="M0 0h98c0 14.5-11 26.200-24.500 26.200S49.100 14.500 49.100 3.500h-.2c0 11-10.900 22.700-24.400 22.700S0 14.500 0 0Z" />
        </svg>
    )
}
