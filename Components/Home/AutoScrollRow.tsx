"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Phones: time on each card before it moves on by itself. */
const EVERY_MS = 3000;
/** After a swipe, wait this long before moving by itself again. */
const RESUME_AFTER_MS = 6000;
/** Phone width (matches Tailwind's `max-sm`). */
const PHONE = "(max-width: 639px)";

/**
 * Phones: the children become one swipeable row that moves to the next card
 * every 3 seconds (back to the first after the last). A swipe or tap holds
 * it for a few seconds; it pauses while the tab is hidden and never moves by
 * itself for visitors who prefer reduced motion. Tablets/desktop: just a
 * wrapper with `className` (e.g. the existing grid), no auto scroll.
 * Give each child `max-sm:w-[..] max-sm:shrink-0 max-sm:snap-start`.
 */
export default function AutoScrollRow({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
    const rowRef = useRef<HTMLDivElement>(null);
    const resumeAt = useRef(0);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            const row = rowRef.current;
            if (!row || !window.matchMedia(PHONE).matches || document.hidden || Date.now() < resumeAt.current) return;
            const cards = Array.from(row.children) as HTMLElement[];
            if (cards.length < 2) return;
            // The card currently at the start of the row, then the next one.
            const start = row.scrollLeft + parseFloat(getComputedStyle(row).scrollPaddingLeft || "0");
            const current = cards.reduce((best, card, index) =>
                Math.abs(card.offsetLeft - start) < Math.abs(cards[best].offsetLeft - start) ? index : best, 0);
            const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
            const next = atEnd ? 0 : current + 1;
            const padding = parseFloat(getComputedStyle(row).scrollPaddingLeft || "0");
            row.scrollTo({ left: cards[next].offsetLeft - padding, behavior: "smooth" });
        }, EVERY_MS);
        return () => window.clearInterval(timer);
    }, []);

    const hold = () => {
        resumeAt.current = Date.now() + RESUME_AFTER_MS;
    };

    return (
        <div
            ref={rowRef}
            role={label ? "region" : undefined}
            aria-label={label}
            onPointerDown={hold}
            onTouchStart={hold}
            onWheel={hold}
            // relative: cards' offsetLeft is measured from this row.
            className={`no-scrollbar relative max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-4 max-sm:gap-3 max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:px-4 max-sm:pb-3 ${className}`}
        >
            {children}
        </div>
    );
}
