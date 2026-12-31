import Image from 'next/image'
import { asset } from '@/lib/asset'
import type { CardTile, Tile } from '@/content/projects'

function Card({ tile }: { tile: CardTile }) {
    return (
        <div className="flex h-full w-[calc(var(--strip)*0.86)] flex-col rounded-3xl bg-cream-200 p-6 text-ink">
            <h4 className="font-body text-lg font-semibold leading-tight">{tile.title}</h4>
            {tile.kind === 'list' && (
                <ul className="mt-auto">
                    {tile.items.map((it) => (
                        <li key={it.name} className="border-t border-cream-300 py-2 text-[15px] leading-snug first:border-0">
                            {it.name}
                        </li>
                    ))}
                </ul>
            )}
            {tile.kind === 'mix' && (
                <div className="mt-5 flex min-h-0 flex-1 gap-2">
                    {tile.parts.map((p, i) => (
                        <div key={p.name} className="flex min-w-0 flex-1 flex-col justify-end">
                            <span className="font-display text-2xl font-black">{p.n}</span>
                            <span
                                className={`mt-1 block rounded-xl ${['bg-red', 'bg-ink', 'bg-grey-400'][i]}`}
                                style={{ height: `${Math.max(2, (p.n / tile.parts[0].n) * 62)}%` }}
                            />
                            <span className="mt-2 text-sm text-grey-600">{p.name}</span>
                        </div>
                    ))}
                </div>
            )}
            {tile.kind === 'month' && (
                <>
                    <div className="mt-auto grid grid-cols-7 gap-1.5" aria-hidden>
                        {Array.from({ length: tile.startsOn }, (_, i) => (
                            <span key={`b${i}`} />
                        ))}
                        {Array.from({ length: tile.days }, (_, i) => i + 1).map((d) => {
                            const c = tile.reels.includes(d) ? 'bg-red text-cream' : tile.carousels.includes(d) ? 'bg-ink text-cream' : 'bg-cream-300/60 text-grey-600'
                            return (
                                <span key={d} className={`grid aspect-square place-items-center rounded-lg text-[11px] font-medium ${c}`}>
                                    {d}
                                </span>
                            )
                        })}
                    </div>
                    <p className="mt-4 flex gap-4 text-sm text-grey-600">
                        <span className="flex items-center gap-1.5">
                            <i className="size-3 rounded bg-red" /> {tile.reels.length} reels
                        </span>
                        <span className="flex items-center gap-1.5">
                            <i className="size-3 rounded bg-ink" /> {tile.carousels.length} carousels
                        </span>
                    </p>
                </>
            )}
        </div>
    )
}

export default function TileView({ tile, dark }: { tile: Tile; dark?: boolean }) {
    if (tile.kind !== 'image') return <Card tile={tile} />
    const caption = tile.caption && (
        <figcaption className={`absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-xs font-medium leading-none ${dark ? 'bg-ink text-cream' : 'bg-cream text-ink'}`}>{tile.caption}</figcaption>
    )
    if (tile.mat) {
        // Film frames keep a wide mat; everything else sits on a 4:5 card.
        const wide = tile.w / tile.h > 2
        return (
            <figure className="relative grid h-full place-items-center overflow-hidden rounded-3xl" style={{ background: tile.mat, aspectRatio: wide ? '15 / 8' : '4 / 5' }}>
                <Image src={asset(tile.src)} alt={tile.alt} width={tile.w} height={tile.h} draggable={false} className={wide ? 'w-full' : `h-auto max-h-[70%] w-auto max-w-[78%] ${tile.caption ? 'mb-6 rounded-lg' : ''}`} sizes="430px" />
                {caption}
            </figure>
        )
    }
    return (
        <figure className="relative h-full overflow-hidden rounded-3xl bg-cream-200" style={{ aspectRatio: `${tile.w} / ${tile.h}` }}>
            <Image src={asset(tile.src)} alt={tile.alt} fill draggable={false} className="object-cover" sizes={`(min-width: 768px) ${Math.round((380 * tile.w) / tile.h)}px, ${Math.round((300 * tile.w) / tile.h)}px`} />
            {caption}
        </figure>
    )
}
