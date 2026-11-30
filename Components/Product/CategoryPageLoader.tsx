"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** How long the loader shows, then how long it takes to fade out (ms). */
const SHOW_MS = 3000;
const FADE_MS = 250;

/**
 * Short loader over the page on arrival (e.g. condom product pages): the
 * animated loader on a see-through black film over the page for three
 * seconds, then it fades out. Remount it (change its `key`) to show it again.
 */
export default function CategoryPageLoader({
    src,
    width = 960,
    height = 540,
    className = "w-[min(90vw,560px)]",
}: {
    src: string;
    /** The loader file's own size. */
    width?: number;
    height?: number;
    /** Shown width (don't go much past the file's own width, or it blurs). */
    className?: string;
}) {
    const [phase, setPhase] = useState<"show" | "fade" | "done">("show");

    useEffect(() => {
        const fade = window.setTimeout(() => setPhase("fade"), SHOW_MS);
        const done = window.setTimeout(() => setPhase("done"), SHOW_MS + FADE_MS);
        return () => {
            window.clearTimeout(fade);
            window.clearTimeout(done);
        };
    }, []);

    if (phase === "done") return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/55 transition-opacity ease-out ${phase === "fade" ? "opacity-0" : "opacity-100"}`}
            style={{ transitionDuration: `${FADE_MS}ms` }}
        >
            <span className="sr-only">Loading</span>
            <Image
                src={src}
                alt=""
                width={width}
                height={height}
                priority
                unoptimized // animated WebP: keep the animation
                className={`h-auto ${className}`}
            />
        </div>
    );
}
