"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Product name on product cards: "Alpha Male" in bold on the first line, the
 * rest (e.g. "Bold (S - 25mg)") on the next, cut to one line with "…".
 * When it is cut, hovering shows the full name in a small white tooltip.
 * Names that don't start with "Alpha Male" are shown unchanged (max 2 lines).
 * Keeps the name's own capitalisation.
 */
const BRAND = /^\s*alpha\s+male\b\s*/i;

export default function ProductCardName({ name }: { name: string }) {
    const match = name.match(BRAND);
    const brand = match ? match[0].trim() : "";
    const rest = match ? name.slice(match[0].length).trim() : "";

    const restRef = useRef<HTMLSpanElement>(null);
    const [cut, setCut] = useState(false);

    // Tooltip only when the second line is actually cut off (re-checked on resize).
    useEffect(() => {
        const element = restRef.current;
        if (!element) return;
        const check = () => setCut(element.scrollWidth > element.clientWidth + 1);
        check();
        const observer = new ResizeObserver(check);
        observer.observe(element);
        return () => observer.disconnect();
    }, [rest]);

    if (!match) return <span className="line-clamp-2">{name}</span>;

    return (
        <span className="group/name relative block">
            <span className="block font-bold">{brand}</span>
            {rest && (
                <span ref={restRef} className="block truncate font-medium">
                    {rest}
                </span>
            )}
            {cut && (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 block w-max max-w-full translate-y-1 whitespace-normal rounded-lg bg-white px-3 py-2 text-left font-body text-xs font-semibold normal-case leading-snug tracking-normal text-brand-navy opacity-0 shadow-[0_10px_28px_rgba(33,46,73,0.18)] ring-1 ring-brand-navy/10 transition duration-200 group-hover/name:translate-y-0 group-hover/name:opacity-100"
                >
                    {name}
                    {/* little arrow pointing at the name */}
                    <span className="absolute left-4 top-full -mt-[5px] block h-2.5 w-2.5 rotate-45 bg-white shadow-[2px_2px_3px_rgba(33,46,73,0.08)]" />
                </span>
            )}
        </span>
    );
}
