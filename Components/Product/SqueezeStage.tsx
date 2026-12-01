"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChevronsUp, Pointer, RotateCcw } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

interface SqueezePoint {
    /** Small label above the title, e.g. "Single-use sachet". */
    label?: string;
    title: string;
    text?: string;
}

interface SqueezeStageProps {
    /** Sealed sachet, tilted with its open end to the right. */
    image: string;
    /** Same sachet torn open (same canvas size, so they line up). "" = keep `image`. */
    tornImage?: string;
    /** Optional: the tear strip on the same canvas. "" = the strip is cut from `image`. */
    stripImage?: string;
    alt?: string;
    /** Hint on the sachet card before it is torn, e.g. "Drag up to tear". */
    hint?: string;
    points: SqueezePoint[];
    dark?: boolean;
    mutedClass?: string;
    /** Accent classes (number circles, labels); blank = maroon. */
    accentBg?: string;
    accentText?: string;
    /** Label, title and text: above the points (right column); full width above both on phones. */
    heading?: ReactNode;
}

/**
 * Measured from the Lube sachet artwork (870 x 771 canvas, shares of the image).
 * OPENING: lowest corner of the open end, where the gel drops from.
 * TEAR_LINE: where the torn image's edge runs (x at the top and bottom of the
 * canvas, it slants with the sachet); the strip is everything right of it.
 * STRIP_Y: the strip runs from its bottom corner up to its top corner.
 * CUT_SLOPE: the tear across the strip runs diagonally, down to the right.
 */
const OPENING = { x: 0.75, y: 0.93 };
const TEAR_LINE = { top: 0.96, bottom: 0.732 };
const STRIP_Y = { bottom: 0.97, top: 0.2 };
const CUT_SLOPE = 0.45;
/** Where the sachet sits in its card (share of the card size). */
const SACHET = { left: 0.1, width: 0.74, top: 0.08 };
/** Past this share of the tear on release, the strip comes off; below it, it goes back. */
const TEAR_AT = 0.55;
/** Drag distance for a full tear, as a share of the sachet height. */
const TEAR_TRAVEL = 0.8;
/** Movement under this (px) counts as a tap. */
const TAP_SLOP = 10;
/** Timings (ms). */
const FLY_MS = 650;
const PRESS_MS = 320;
const DROP_MS = 780;
const LAND_AT = 880;
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const twoDigits = (n: number) => String(n).padStart(2, "0");
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
/** x of the tear line at height y (shares of the image). */
const lineX = (y: number) => TEAR_LINE.top + (TEAR_LINE.bottom - TEAR_LINE.top) * y;
/** Clip edges reach past the image box, so the drop shadows aren't cut square. */
const OUT = 1.25;

/**
 * Lube sachet, "Tear, squeeze, discover": press on the sachet and drag up to
 * tear the strip off its open end. It peels from the bottom corner as you drag
 * (like the strip and condom packs), and past halfway it comes off and flies
 * away; the torn image shows the opening. Every tap after that squeezes it: a
 * gel drop falls into a pool with a ripple and the next highlight card slides
 * in. After the last card a tap starts over.
 * Keyboard: Enter / Space does the next step.
 */
export default function SqueezeStage({
    image,
    tornImage = "",
    stripImage = "",
    alt = "",
    hint = "",
    points,
    dark = false,
    mutedClass = "",
    accentBg = "",
    accentText = "",
    heading,
}: SqueezeStageProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const sachetRef = useRef<HTMLDivElement>(null);
    const dropRef = useRef<HTMLSpanElement>(null);
    const poolRef = useRef<HTMLSpanElement>(null);
    const rippleRef = useRef<HTMLSpanElement>(null);
    const timers = useRef<number[]>([]);
    const busy = useRef(false);
    const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

    const [peel, setPeel] = useState(0); // 0 = sealed, 1 = strip fully peeled
    const [torn, setTorn] = useState(false); // strip came off
    const [gone, setGone] = useState(false); // strip finished flying away
    const [dragging, setDragging] = useState(false);
    const [revealed, setRevealed] = useState(0);

    const total = points.length;
    const done = total > 0 && revealed >= total;
    const bg = accentBg || "bg-accent-wine";
    const label = accentText || (dark ? "text-accent-wine-light" : "text-accent-gold-deep");
    const stripSource = stripImage || image;

    useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

    // (No idle nudge: lifting the strip a hair every second showed the cut as a
    // flickering hairline at the corner. The hint's bouncing arrow invites the drag.)

    const later = (ms: number, run: () => void) => {
        timers.current.push(window.setTimeout(run, ms));
    };
    const reducedMotion = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

    const tearOff = () => {
        busy.current = true;
        setPeel(1);
        setTorn(true);
        later(reducedMotion() ? 0 : FLY_MS, () => {
            setGone(true);
            busy.current = false;
        });
    };

    /** Drop from the opening to the pool, pool + ripple on landing (Web Animations). */
    const squeeze = () => {
        busy.current = true;
        const next = Math.min(revealed, total - 1);
        const reduced = reducedMotion();
        const card = cardRef.current;
        const sachet = sachetRef.current;
        const drop = dropRef.current;
        const pool = poolRef.current;
        const ripple = rippleRef.current;
        const firstDrop = revealed === 0;

        if (!reduced && card && sachet && drop && pool) {
            sachet.animate(
                [
                    { transform: "scale(1,1)" },
                    { transform: "scale(1.06,0.95)", offset: 0.5 },
                    { transform: "scale(0.98,1.02)", offset: 0.75 },
                    { transform: "scale(1,1)" },
                ],
                { duration: PRESS_MS, easing: "ease-out" },
            );

            const base = card.getBoundingClientRect();
            const s = sachet.getBoundingClientRect();
            const p = pool.getBoundingClientRect();
            const startX = s.left + s.width * OPENING.x - base.left;
            const startY = s.top + s.height * OPENING.y - base.top;
            const dx = p.left + p.width / 2 - base.left - startX;
            const dy = p.top + p.height / 2 - base.top - startY;
            drop.style.left = `${startX}px`;
            drop.style.top = `${startY}px`;
            drop.animate(
                [
                    // Forms at the opening (0-0.32s)…
                    { transform: "translate(-50%,-30%) scale(0.3)", opacity: 0, easing: "ease-out" },
                    { transform: "translate(-50%,-30%) scale(1)", opacity: 1, offset: 0.41 },
                    // …hangs for a moment, then falls like gravity (0.36-0.78s).
                    { transform: "translate(-50%,-30%) scale(1)", opacity: 1, offset: 0.46, easing: "cubic-bezier(.55,0,1,.45)" },
                    { transform: `translate(calc(-50% + ${dx}px), calc(-30% + ${dy}px)) scale(0.9,1.1)`, opacity: 1, offset: 0.99 },
                    { transform: `translate(calc(-50% + ${dx}px), calc(-30% + ${dy}px)) scale(0.9,1.1)`, opacity: 0 },
                ],
                { duration: DROP_MS },
            );
        }

        later(reduced ? 0 : LAND_AT, () => {
            if (pool) {
                pool.animate(
                    reduced || firstDrop
                        ? [{ transform: "translateX(-50%) scale(0.2)", opacity: 0 }, { transform: "translateX(-50%) scale(1)", opacity: 1 }]
                        // Later drops: the pool swells a little.
                        : [{ transform: "translateX(-50%) scale(1)" }, { transform: "translateX(-50%) scale(1.12)" }, { transform: "translateX(-50%) scale(1)" }],
                    { duration: reduced ? 200 : 450, easing: "ease-out", fill: "forwards" },
                );
            }
            if (ripple && !reduced) {
                ripple.animate(
                    [
                        { transform: "translateX(-50%) scale(0.1)", opacity: 0.9 },
                        { transform: "translateX(-50%) scale(1.6)", opacity: 0 },
                    ],
                    { duration: 800, easing: "ease-out" },
                );
            }
            setRevealed((r) => Math.min(total, Math.max(r, next + 1)));
            busy.current = false;
        });
    };

    const reset = () => {
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
        busy.current = false;
        drag.current = null;
        [dropRef, poolRef, rippleRef, sachetRef].forEach((ref) => ref.current?.getAnimations().forEach((a) => a.cancel()));
        setDragging(false);
        setTorn(false);
        setGone(false);
        setPeel(0);
        setRevealed(0);
    };

    /** Tap (or Enter / Space): squeeze, or start over after the last card. Keyboard can also tear. */
    const act = (fromKeyboard = false) => {
        if (busy.current || total === 0) return;
        if (done) return reset();
        if (!torn) {
            if (fromKeyboard) tearOff();
            return;
        }
        squeeze();
    };

    const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        if (busy.current || drag.current) return;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        if (!torn) {
            event.currentTarget.setPointerCapture(event.pointerId);
            setPeel(0);
            setDragging(true);
        }
    };

    const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        if (Math.hypot(event.clientX - d.x, event.clientY - d.y) > TAP_SLOP) d.moved = true;
        if (torn) return;
        // Dragging up peels the strip from its bottom corner.
        const height = (sachetRef.current?.clientHeight || 1) * TEAR_TRAVEL;
        setPeel(clamp((d.y - event.clientY) / height));
    };

    const onPointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        drag.current = null;
        if (!torn) {
            setDragging(false);
            if (peel >= TEAR_AT) tearOff();
            else setPeel(0);
            return;
        }
        if (event.type === "pointerup" && !d.moved) act();
    };

    const status = done
        ? "Start over"
        : !torn
            ? "Drag up to tear open"
            : revealed === 0
                ? "Tap to squeeze"
                : `Squeeze again (${revealed}/${total})`;
    const cardHint = done ? "Tap to start over" : !torn ? hint || "Drag up to tear" : revealed === 0 ? "Tap to squeeze" : `${revealed}/${total} · Tap again`;

    // Tear point on the tear line, moving up the strip as the drag goes on.
    const y = STRIP_Y.bottom - (STRIP_Y.bottom - STRIP_Y.top) * peel;
    const x = lineX(y);
    // The tear runs diagonally across the strip, from the tear point down to the right.
    const cutY = y + (OUT - x) * CUT_SLOPE;
    const lineEnd = `${pct(lineX(OUT))} ${pct(OUT)}`;
    const smooth = (props: string) => (dragging ? "none" : props.split(",").map((p) => `${p.trim()} 300ms ${EASE}`).join(", "));
    // Sealed sachet minus the peeled part of the strip.
    const bodyClip = `polygon(${pct(-0.25)} ${pct(-0.25)}, ${pct(OUT)} ${pct(-0.25)}, ${pct(OUT)} ${pct(cutY)}, ${pct(x)} ${pct(y)}, ${lineEnd}, ${pct(-0.25)} ${pct(OUT)})`;
    // Peeled part of the strip: below the diagonal tear, right of the tear line.
    const peeledClip = `polygon(${pct(x)} ${pct(y)}, ${pct(OUT)} ${pct(cutY)}, ${pct(OUT)} ${pct(OUT)}, ${lineEnd})`;
    // Once torn the whole strip flies up and away to the right (open end faces right).
    const peeledTransform = torn ? "translate(30%, -55%) rotate(-40deg)" : `rotate(${-peel * 30}deg)`;
    // The sealed / torn images are clipped while tearing, which would cut their drop
    // shadow (a hard light wedge under the corner). So the shadow is its own,
    // never-clipped layer: a dark, blurred copy of the sachet shape.
    const shadowSource = torn && tornImage ? tornImage : image;

    return (
        // Tablet / desktop: sachet on the left, heading + points on the right.
        // Phones: heading on top, then sachet and points side by side.
        <div className="mx-auto grid max-w-5xl grid-cols-[38%_1fr] items-center gap-x-3 gap-y-5 sm:grid-cols-[0.95fr_1.05fr] sm:gap-x-8 lg:gap-x-12">
            {heading && <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:self-end">{heading}</div>}
            {/* Sachet card: drag up to tear, then tap to squeeze */}
            <div
                ref={cardRef}
                className={`relative mx-auto aspect-square w-full overflow-hidden rounded-2xl sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:max-w-[420px] sm:rounded-3xl ${dark
                    ? "bg-white/[0.06] ring-1 ring-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
                    : "bg-accent-wine/[0.07] ring-1 ring-accent-wine/[0.06] shadow-[0_22px_50px_rgba(122,35,51,0.14)]"
                    }`}
            >
                {/* Keyboard: Enter / Space does the next step. No page scrolling from this
                    card until it is torn (the drag tears instead). */}
                <button
                    type="button"
                    onClick={(event) => {
                        if (event.detail === 0) act(true);
                    }}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerEnd}
                    onPointerCancel={onPointerEnd}
                    aria-label={`${status}${alt ? ` (${alt})` : ""}`}
                    style={{ touchAction: torn ? "manipulation" : "none" }}
                    className={`absolute inset-0 z-20 select-none rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset ${torn ? "cursor-pointer" : dragging ? "cursor-grabbing" : "cursor-grab"} ${dark ? "focus-visible:ring-white" : "focus-visible:ring-accent-wine"}`}
                />

                {/* Reset, in the corner once torn */}
                {torn && (
                    <button
                        type="button"
                        onClick={reset}
                        aria-label="Reset: seal the sachet again"
                        className={`absolute right-2 top-2 z-30 flex h-7 w-7 items-center justify-center rounded-full shadow-md transition active:scale-95 sm:right-3 sm:top-3 sm:h-8 sm:w-8 ${dark ? "bg-white/15 text-white hover:bg-white/25" : "bg-white text-accent-wine ring-1 ring-accent-wine/20 hover:bg-blush"}`}
                    >
                        <RotateCcw size={14} aria-hidden="true" />
                    </button>
                )}

                {/* Floor shadow under the sachet */}
                <span aria-hidden="true" className="absolute bottom-[17%] left-[44%] h-2.5 w-[50%] -translate-x-1/2 rounded-full bg-accent-wine/20 blur-md sm:h-3.5" />

                {/* Gel pool + ripple under the opening (hidden until the first drop lands) */}
                <span
                    ref={rippleRef}
                    aria-hidden="true"
                    className="absolute bottom-[7%] h-[7%] w-[34%] rounded-[50%] border-2 border-white/90 opacity-0"
                    style={{ left: pct(SACHET.left + OPENING.x * SACHET.width), transform: "translateX(-50%)" }}
                />
                <span
                    ref={poolRef}
                    aria-hidden="true"
                    className="absolute bottom-[7%] h-[7%] w-[30%] rounded-[50%] opacity-0 shadow-[0_2px_6px_rgba(122,35,51,0.18)]"
                    style={{
                        left: pct(SACHET.left + OPENING.x * SACHET.width),
                        transform: "translateX(-50%)",
                        background: "radial-gradient(ellipse at 45% 40%, rgba(255,255,255,0.98) 0 18%, rgba(255,236,242,0.9) 38%, rgba(240,170,190,0.7) 75%, rgba(235,163,176,0.35) 100%)",
                    }}
                />

                {/* Sachet. No filter on this box (iOS Safari clips moving children of a
                    filtered element); the shadows sit on the images. */}
                <div
                    ref={sachetRef}
                    className="pointer-events-none absolute"
                    style={{ left: pct(SACHET.left), top: pct(SACHET.top), width: pct(SACHET.width), transformOrigin: "50% 100%" }}
                >
                    {/* Shadow layer (unclipped): blurred dark silhouette, offset down */}
                    {shadowSource && (
                        <Image
                            src={shadowSource}
                            alt=""
                            aria-hidden="true"
                            width={800}
                            height={720}
                            sizes="(max-width: 640px) 30vw, 260px"
                            unoptimized={!canOptimizeImage(shadowSource)}
                            draggable={false}
                            className="absolute inset-0 h-full w-full translate-y-[4%] select-none object-contain opacity-30 [filter:brightness(0)_blur(12px)]"
                        />
                    )}
                    {/* Torn sachet underneath: shows where the strip has come off */}
                    {tornImage && (
                        <Image
                            src={tornImage}
                            alt=""
                            aria-hidden="true"
                            width={800}
                            height={720}
                            sizes="(max-width: 640px) 30vw, 260px"
                            unoptimized={!canOptimizeImage(tornImage)}
                            draggable={false}
                            className="absolute inset-0 h-full w-full select-none object-contain"
                            style={{ clipPath: torn ? undefined : peeledClip, opacity: torn || peel > 0 ? 1 : 0, transition: torn ? undefined : smooth("clip-path") }}
                        />
                    )}
                    {/* Sealed sachet, minus the peeled part of the strip (hidden once torn) */}
                    {image && (
                        <Image
                            src={image}
                            alt={alt}
                            width={800}
                            height={720}
                            sizes="(max-width: 640px) 30vw, 260px"
                            unoptimized={!canOptimizeImage(image)}
                            draggable={false}
                            className={`relative block h-auto w-full select-none ${torn && tornImage ? "opacity-0" : "opacity-100"}`}
                            style={{
                                // Uncut at rest (no hairline along the tear line).
                                clipPath: tornImage && (peel > 0 || dragging) ? bodyClip : undefined,
                                transition: torn ? "opacity 150ms ease" : smooth("clip-path"),
                            }}
                        />
                    )}
                    {/* Peeled part of the strip, lifting away around the tear point */}
                    {stripSource && !gone && (
                        <div
                            aria-hidden="true"
                            className="absolute inset-0"
                            style={{
                                clipPath: peeledClip,
                                transformOrigin: `${pct(x)} ${pct(y)}`,
                                transform: peeledTransform,
                                opacity: torn ? 0 : peel > 0 ? 1 : 0,
                                transition: torn
                                    ? `transform ${FLY_MS}ms ${EASE}, opacity ${FLY_MS}ms ease`
                                    : smooth("clip-path, transform"),
                            }}
                        >
                            <Image
                                src={stripSource}
                                alt=""
                                width={800}
                                height={720}
                                sizes="(max-width: 640px) 30vw, 260px"
                                unoptimized={!canOptimizeImage(stripSource)}
                                draggable={false}
                                className="h-full w-full select-none object-contain brightness-110 drop-shadow-[0_6px_8px_rgba(74,20,36,0.3)]"
                            />
                        </div>
                    )}
                </div>

                {/* Gel drop (positioned at the opening on each squeeze) */}
                <span
                    ref={dropRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 h-4 w-3 opacity-0 sm:h-5 sm:w-4"
                    style={{
                        borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%",
                        background: "radial-gradient(circle at 35% 30%, #fff 0 18%, rgba(255,232,240,0.95) 40%, rgba(240,170,190,0.85) 100%)",
                        boxShadow: "0 3px 6px rgba(122,35,51,0.25)",
                    }}
                />

                {/* Hint */}
                {cardHint && (
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-2 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2 py-0.5 font-body text-[9px] font-semibold text-accent-wine shadow-md ring-1 ring-black/5 sm:bottom-3 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-[11px]"
                    >
                        {torn ? <Pointer size={12} /> : <ChevronsUp size={12} className="motion-safe:animate-bounce" />}
                        {cardHint}
                    </span>
                )}
            </div>

            {/* Highlight cards (compact) */}
            <div className={heading ? "sm:col-start-2 sm:self-start" : "sm:col-start-2 sm:row-span-2 sm:row-start-1"}>
                <ol className="space-y-1.5 sm:space-y-2" aria-hidden="true">
                    {points.map((point, index) => {
                        const shown = index < revealed;
                        return (
                            <li
                                key={index}
                                className={`flex items-center gap-2 rounded-xl px-2 py-1.5 transition-[opacity,transform] duration-500 ease-out motion-reduce:translate-x-0 sm:gap-3 sm:rounded-xl sm:px-3.5 sm:py-2 ${dark ? "bg-white/10 ring-1 ring-white/15" : "bg-white shadow-[0_10px_26px_rgba(122,35,51,0.10)] ring-1 ring-accent-wine/[0.05]"
                                    } ${shown ? "translate-x-0 opacity-100" : "translate-x-6 opacity-[0.12]"}`}
                            >
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-heading text-[9px] font-semibold text-white sm:h-8 sm:w-8 sm:text-[11px] ${bg}`}>
                                    {twoDigits(index + 1)}
                                </span>
                                <span className="min-w-0">
                                    {point.label && (
                                        <span className={`block truncate font-body text-[8px] font-semibold uppercase tracking-[0.16em] sm:text-[9px] ${label}`}>{point.label}</span>
                                    )}
                                    <span className={`block font-body text-xs font-bold leading-snug sm:text-sm ${dark ? "" : "text-accent-wine"}`}>{point.title}</span>
                                    {/* Text from tablets up (phones: label + title only, to keep it short) */}
                                    {point.text && <span className={`block font-body text-[11px] leading-snug max-sm:hidden ${mutedClass}`}>{point.text}</span>}
                                </span>
                            </li>
                        );
                    })}
                </ol>

                {/* Screen readers: progress + every point as plain text */}
                <p className="sr-only" aria-live="polite">
                    {torn ? `${revealed} of ${total} highlights shown` : ""}
                </p>
                <ul className="sr-only">
                    {points.map((point, index) => (
                        <li key={index}>
                            {point.label ? `${point.label}: ` : ""}
                            {point.title}
                            {point.text ? `. ${point.text}` : ""}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
