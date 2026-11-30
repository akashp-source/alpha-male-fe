"use client";

import { useEffect, useRef, useState } from "react";

interface MarqueeTextProps {
    text: string;
    className?: string;
}

/**
 * One line of text. If it doesn't fit, it slides left to show the end, pauses,
 * and slides back (like a marquee); if it fits, it stays still. Visitors who
 * ask for reduced motion get the line cut with "..." instead.
 * Uses the Web Animations API, so it needs no CSS keyframes.
 */
export default function MarqueeText({ text, className = "" }: MarqueeTextProps) {
    const boxRef = useRef<HTMLSpanElement>(null);
    const textRef = useRef<HTMLSpanElement>(null);
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const sync = () => setReduceMotion(query.matches);
        sync();
        query.addEventListener("change", sync);
        return () => query.removeEventListener("change", sync);
    }, []);

    useEffect(() => {
        const box = boxRef.current;
        const inner = textRef.current;
        if (!box || !inner || reduceMotion || typeof inner.animate !== "function") return;

        let animation: Animation | null = null;
        const update = () => {
            animation?.cancel();
            animation = null;
            const overflow = Math.ceil(inner.scrollWidth - box.clientWidth);
            if (overflow <= 1) return;
            // Hold at the start, slide, hold at the end; then the same back.
            animation = inner.animate(
                [
                    { transform: "translateX(0)", offset: 0 },
                    { transform: "translateX(0)", offset: 0.25 },
                    { transform: `translateX(-${overflow}px)`, offset: 0.75 },
                    { transform: `translateX(-${overflow}px)`, offset: 1 },
                ],
                { duration: Math.max(3500, overflow * 45 + 2500), iterations: Infinity, direction: "alternate", easing: "ease-in-out" },
            );
        };

        update();
        const observer = new ResizeObserver(update);
        observer.observe(box);
        observer.observe(inner);
        return () => {
            observer.disconnect();
            animation?.cancel();
        };
    }, [text, reduceMotion]);

    if (reduceMotion) {
        return (
            <span title={text} className={`block truncate ${className}`}>
                {text}
            </span>
        );
    }

    return (
        <span ref={boxRef} title={text} className={`block overflow-hidden whitespace-nowrap ${className}`}>
            <span ref={textRef} className="inline-block will-change-transform">
                {text}
            </span>
        </span>
    );
}
