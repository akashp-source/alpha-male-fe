"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

interface PullRevealStageProps {
    /** Front image (e.g. the sachet); the pulled-out image starts hidden behind it. */
    frontImage: string;
    /** Image pulled out from behind the front one (e.g. the strip). */
    revealImage: string;
    alt?: string;
    /** Hint on the picture, e.g. "Pull out a strip". */
    hint?: string;
    dark?: boolean;
}

/** Drag distance for a full pull, as a share of the picture height. */
const TRAVEL = 0.42;
/** How far the pulled image rises when fully out, as a share of its own height. */
const RISE = 0.8;
/** Past this on release it settles fully out; below it, fully back. */
const SNAP_AT = 0.5;

/**
 * "Pull to reveal": press and hold on the picture and pull up to slide the
 * second image out from behind the first; pull down to put it back. On
 * release it settles fully out or fully back. No slider bar.
 * Keyboard: focus the picture, then Up/Down arrows (or Enter/Space to toggle).
 */
export default function PullRevealStage({ frontImage, revealImage, alt = "", hint = "", dark = false }: PullRevealStageProps) {
    const stageRef = useRef<HTMLDivElement>(null);
    const [progress, setProgress] = useState(0); // 0 = hidden, 1 = fully out
    const [dragging, setDragging] = useState(false);
    const drag = useRef<{ startY: number; startProgress: number; pointerId: number } | null>(null);

    const clamp = (value: number) => Math.min(1, Math.max(0, value));

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!revealImage) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { startY: event.clientY, startProgress: progress, pointerId: event.pointerId };
        setDragging(true);
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;
        const stage = stageRef.current;
        if (!current || !stage || current.pointerId !== event.pointerId) return;
        // Pulling up (pointer moves up) slides the image out.
        const distance = stage.clientHeight * TRAVEL;
        setProgress(clamp(current.startProgress + (current.startY - event.clientY) / distance));
    };

    const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (!drag.current || drag.current.pointerId !== event.pointerId) return;
        drag.current = null;
        setDragging(false);
        // Settle fully out or fully back.
        setProgress((value) => (value >= SNAP_AT ? 1 : 0));
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!revealImage) return;
        if (event.key === "ArrowUp" || event.key === "ArrowRight") setProgress((v) => clamp(v + 0.25));
        else if (event.key === "ArrowDown" || event.key === "ArrowLeft") setProgress((v) => clamp(v - 0.25));
        else if (event.key === "Home") setProgress(0);
        else if (event.key === "End") setProgress(1);
        else if (event.key === "Enter" || event.key === " ") setProgress((v) => (v >= SNAP_AT ? 0 : 1));
        else return;
        event.preventDefault();
    };

    const out = progress >= SNAP_AT;
    const hintText = out ? "Pull down to put it back" : hint || "Pull up to reveal";

    return (
        <div className="relative mx-auto w-full max-w-md">
            <div
                ref={stageRef}
                role={revealImage ? "slider" : undefined}
                tabIndex={revealImage ? 0 : undefined}
                aria-label={revealImage ? `${hint || "Pull up to reveal"}${alt ? ` (${alt})` : ""}` : undefined}
                aria-valuemin={revealImage ? 0 : undefined}
                aria-valuemax={revealImage ? 100 : undefined}
                aria-valuenow={revealImage ? Math.round(progress * 100) : undefined}
                aria-valuetext={revealImage ? (out ? "Pulled out" : progress > 0 ? `${Math.round(progress * 100)}% out` : "Inside") : undefined}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onKeyDown={onKeyDown}
                // touch-action none: dragging on the picture pulls, it doesn't scroll the page.
                className={`relative aspect-[4/5] w-full touch-none select-none overflow-hidden rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${revealImage ? (dragging ? "cursor-grabbing" : "cursor-grab") : ""} ${dark
                    ? "bg-white/[0.06] ring-1 ring-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.35)] focus-visible:ring-white"
                    : "bg-white/70 ring-1 ring-brand-navy/[0.06] shadow-[0_18px_44px_rgba(33,46,73,0.14)] focus-visible:ring-brand-navy"
                    }`}
            >
                {/* Pulled-out image: starts behind the front image, rises as you pull */}
                {revealImage && (
                    <div
                        aria-hidden="true"
                        // Centred by the inline transform below (not a translate class:
                        // Tailwind's translate and an inline transform would add up).
                        className="pointer-events-none absolute bottom-[18%] left-1/2 z-0 w-[52%]"
                        style={{
                            // Rises by RISE of its own height when fully out.
                            transform: `translate(-50%, ${-progress * RISE * 100}%)`,
                            transition: dragging ? "none" : "transform 420ms cubic-bezier(0.2, 0.8, 0.2, 1)",
                        }}
                    >
                        <Image
                            src={revealImage}
                            alt=""
                            width={600}
                            height={600}
                            sizes="(max-width: 1024px) 55vw, 240px"
                            unoptimized={!canOptimizeImage(revealImage)}
                            draggable={false}
                            className="block h-auto w-full drop-shadow-[0_12px_22px_rgba(33,46,73,0.22)]"
                        />
                    </div>
                )}

                {/* Front image, in front */}
                {frontImage && (
                    <div className="pointer-events-none absolute inset-x-[12%] bottom-[6%] z-10">
                        <Image
                            src={frontImage}
                            alt={alt}
                            width={900}
                            height={1000}
                            sizes="(max-width: 1024px) 75vw, 360px"
                            unoptimized={!canOptimizeImage(frontImage)}
                            draggable={false}
                            className="block h-auto w-full drop-shadow-[0_18px_30px_rgba(33,46,73,0.25)]"
                        />
                    </div>
                )}

                {/* Hint pill */}
                {revealImage && (
                    <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-3 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-body text-[11px] font-semibold shadow-md transition-opacity sm:text-xs ${dragging ? "opacity-0" : "opacity-100"} ${dark ? "bg-white text-brand-navy" : "bg-white text-brand-navy ring-1 ring-black/5"}`}
                    >
                        {out ? <ArrowDown size={13} /> : <ArrowUp size={13} />}
                        {hintText}
                    </span>
                )}
            </div>
        </div>
    );
}
