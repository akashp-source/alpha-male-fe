"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Time on each add-on before the next slides in. */
const SLIDE_EVERY_MS = 4000;
/** After a swipe/tap, wait this long before sliding by itself again. */
const RESUME_AFTER_MS = 6000;

interface AddOnSliderProps {
    /** One add-on card per slide (already rendered). */
    slides: ReactNode[];
    label?: string;
}

/**
 * Add-on cards next to the buy buttons, one at a time, sliding in an endless
 * forward loop every 4 seconds (a copy of the first card after the last one;
 * landing on it jumps invisibly back to the real first). Swipeable; waits a
 * few seconds after a swipe/tap; pauses while a card has keyboard focus or
 * the tab is hidden; no auto slide for visitors who prefer reduced motion.
 */
export default function AddOnSlider({ slides, label = "More add-ons" }: AddOnSliderProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const count = slides.length;
    const loop = count > 1;
    const track = loop ? [...slides, slides[0]] : slides;
    const [active, setActive] = useState(0);
    const [focused, setFocused] = useState(false);
    const resumeAt = useRef(0);
    const settleTimer = useRef(0);

    const scrollTo = useCallback((index: number, instant = false) => {
        const el = trackRef.current;
        if (el) el.scrollTo({ left: index * el.clientWidth, behavior: instant ? "instant" : "smooth" });
    }, []);

    // (When the list changes, e.g. a card is ticked and moves up, the parent
    // gives the slider a new `key`, so it starts again from the first card.)

    const onScroll = () => {
        const el = trackRef.current;
        if (!el || !el.clientWidth) return;
        const at = Math.round(el.scrollLeft / el.clientWidth);
        setActive(at % count);
        window.clearTimeout(settleTimer.current);
        settleTimer.current = window.setTimeout(() => {
            // Settled on the copy of the first card: jump to the real one.
            if (loop && Math.round(el.scrollLeft / el.clientWidth) === count) scrollTo(0, true);
        }, 120);
    };

    useEffect(() => {
        if (!loop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            const el = trackRef.current;
            if (!el || !el.clientWidth || focused || document.hidden || Date.now() < resumeAt.current) return;
            scrollTo(Math.round(el.scrollLeft / el.clientWidth) + 1);
        }, SLIDE_EVERY_MS);
        return () => {
            window.clearInterval(timer);
            window.clearTimeout(settleTimer.current);
        };
    }, [loop, focused, scrollTo]);

    const hold = () => {
        resumeAt.current = Date.now() + RESUME_AFTER_MS;
    };

    if (!count) return null;

    return (
        <div
            role={loop ? "region" : undefined}
            aria-roledescription={loop ? "carousel" : undefined}
            aria-label={loop ? label : undefined}
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={() => setFocused(false)}
        >
            <div
                ref={trackRef}
                onScroll={onScroll}
                onPointerDown={hold}
                onTouchStart={hold}
                className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
            >
                {track.map((slide, index) => {
                    const isCopy = loop && index === count;
                    return (
                        <div
                            key={isCopy ? "copy" : index}
                            // The copy is only for the loop: not focusable or read out.
                            inert={isCopy}
                            aria-hidden={isCopy || (loop && index !== active) || undefined}
                            className="flex w-full shrink-0 snap-start [&>*]:flex-1"
                        >
                            {slide}
                        </div>
                    );
                })}
            </div>
            {loop && (
                <div aria-hidden="true" className="mt-1.5 flex items-center justify-center gap-1.5">
                    {slides.map((_, index) => (
                        <span key={index} className={`h-1.5 rounded-full transition-all duration-300 ${index === active ? "w-4 bg-brand-navy" : "w-1.5 bg-olympus"}`} />
                    ))}
                </div>
            )}
        </div>
    );
}
