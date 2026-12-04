/**
 * Product name on product cards: the full name on one line, cut with "…"
 * when it doesn't fit (no forced break after "Alpha Male"). Hovering shows
 * the full name. Keeps the name's own capitalisation.
 */
export default function ProductCardName({ name }: { name: string }) {
    return (
        <span className="block truncate" title={name}>
            {name}
        </span>
    );
}
