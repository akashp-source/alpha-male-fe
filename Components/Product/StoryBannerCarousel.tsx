"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Time on each slide before it moves on by itself. */
const AUTOPLAY_MS = 2000;
/** After a swipe/tap, wait this long before sliding by itself again. */
const RESUME_AFTER_MS = 4000;
/** No scroll events for this long = the slide has settled (browsers without `scrollend`). */
const SETTLE_MS = 120;

interface StoryBannerCarouselProps {
    /** Story banner sections (already rendered), one per slide. */
    slides: ReactNode[];
    label?: string;
}

/**
 * Story banners chosen in admin ("Show in carousel"), sliding one at a time
 * in an endless loop: after the last banner, the first one slides in from
 * the right (it never rewinds through all banners), and before the first,
 * the last one slides in from the left.
 *
 * How: a copy of the last slide sits before the first and a copy of the
 * first after the last. Landing on a copy, the track jumps instantly to the
 * real slide it shows, which looks identical, so the jump can't be seen.
 *
 * Moves on by itself every 2 seconds; waits a few seconds after a swipe or
 * click, pauses while the tab is hidden, and never auto-slides for visitors
 * who prefer reduced motion. Swipe on phones, arrows from tablets up, dots
 * everywhere. Every slide keeps its own layout and colours.
 */
export default function StoryBannerCarousel({ slides, label = "Highlights" }: StoryBannerCarouselProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const count = slides.length;
    const loop = count > 1;
    // Track positions: 0 = copy of the last slide, 1..count = real slides,
    // count + 1 = copy of the first slide. Without a loop, just the slides.
    const track = loop ? [slides[count - 1], ...slides, slides[0]] : slides;
    const firstReal = loop ? 1 : 0;

    const [active, setActive] = useState(0); // real slide index, for the dots
    const position = useRef(firstReal);
    const resumeAt = useRef(0);

    const widthOf = () => trackRef.current?.clientWidth ?? 0;

    /** Scroll to a track position (instant = no animation, for the loop jump). */
    const scrollToPosition = useCallback((next: number, instant = false) => {
        const el = trackRef.current;
        if (!el) return;
        position.current = next;
        el.scrollTo({ left: next * el.clientWidth, behavior: instant ? "instant" : "smooth" });
    }, []);

    // Start on the real first slide (not its copy), before the first paint.
    useLayoutEffect(() => {
        scrollToPosition(firstReal, true);
    }, [firstReal, scrollToPosition]);

    // Keep the current slide in place when the screen size changes.
    useEffect(() => {
        const el = trackRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(() => scrollToPosition(position.current, true));
        observer.observe(el);
        return () => observer.disconnect();
    }, [scrollToPosition]);

    /** Once a slide has settled: if it's a copy, jump to the real slide. */
    const settle = useCallback(() => {
        const el = trackRef.current;
        const width = widthOf();
        if (!el || !width) return;
        const settled = Math.round(el.scrollLeft / width);
        position.current = settled;
        if (loop && settled === 0) scrollToPosition(count, true);
        else if (loop && settled === count + 1) scrollToPosition(1, true);
    }, [count, loop, scrollToPosition]);

    // Watch the scroll: update the dots right away, fix up copies when it stops.
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        let timer = 0;
        const onScroll = () => {
            const width = widthOf();
            if (!width) return;
            const at = Math.round(el.scrollLeft / width);
            setActive(loop ? (at - 1 + count) % count : at);
            window.clearTimeout(timer);
            timer = window.setTimeout(settle, SETTLE_MS);
        };
        el.addEventListener("scroll", onScroll, { passive: true });
        el.addEventListener("scrollend", settle);
        return () => {
            window.clearTimeout(timer);
            el.removeEventListener("scroll", onScroll);
            el.removeEventListener("scrollend", settle);
        };
    }, [count, loop, settle]);

    const next = useCallback(() => scrollToPosition(position.current + 1), [scrollToPosition]);
    const previous = () => scrollToPosition(position.current - 1);
    /** A swipe or click: hold the auto slide for a few seconds. */
    const hold = () => {
        resumeAt.current = Date.now() + RESUME_AFTER_MS;
    };

    // Auto slide every 2 seconds, always forward (the loop handles the wrap).
    useEffect(() => {
        if (!loop) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            if (document.hidden || Date.now() < resumeAt.current) return;
            next();
        }, AUTOPLAY_MS);
        return () => window.clearInterval(timer);
    }, [loop, next]);

    if (count === 0) return null;

    const arrow =
        "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-brand-navy shadow-[0_6px_18px_rgba(33,46,73,0.22)] ring-1 ring-black/5 transition hover:bg-white sm:flex";

    return (
        <div role="region" aria-roledescription="carousel" aria-label={label} className="relative w-full">
            <div
                ref={trackRef}
                onPointerDown={hold}
                onWheel={hold}
                className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            >
                {track.map((slide, position) => {
                    const isCopy = loop && (position === 0 || position === count + 1);
                    const realIndex = loop ? (position - 1 + count) % count : position;
                    return (
                        <div
                            key={isCopy ? `copy-${position}` : `slide-${realIndex}`}
                            role={isCopy ? undefined : "group"}
                            aria-roledescription={isCopy ? undefined : "slide"}
                            aria-label={isCopy ? undefined : `${realIndex + 1} of ${count}`}
                            // Copies are only for the loop: hidden from screen readers and keyboard.
                            aria-hidden={isCopy || realIndex !== active}
                            inert={isCopy}
                            // Each slide's section stretches to the tallest slide's height.
                            className="flex w-full shrink-0 snap-start [&>section]:flex-1"
                        >
                            {slide}
                        </div>
                    );
                })}
            </div>

            {loop && (
                <>
                    <button type="button" aria-label="Previous slide" onClick={() => { hold(); previous(); }} className={`${arrow} left-3 lg:left-6`}>
                        <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <button type="button" aria-label="Next slide" onClick={() => { hold(); next(); }} className={`${arrow} right-3 lg:right-6`}>
                        <ChevronRight size={20} aria-hidden="true" />
                    </button>

                    {/* Dots on a soft pill so they show on light and navy slides */}
                    <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 backdrop-blur-sm sm:bottom-4">
                        {slides.map((_, index) => (
                            <button
                                key={index}
                                type="button"
                                aria-label={`Go to slide ${index + 1}`}
                                aria-current={index === active}
                                onClick={() => { hold(); scrollToPosition(index + 1); }}
                                className={`h-1.5 rounded-full transition-all ${index === active ? "w-5 bg-white" : "w-1.5 bg-white/60 hover:bg-white/90"}`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
