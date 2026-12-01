"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Pointer, RotateCcw } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

interface SprayPoint {
    title: string;
    text?: string;
}

interface SprayStageProps {
    /** Bottle at rest. */
    image: string;
    /** Same bottle with the nozzle pushed down (same canvas size). "" = press the whole bottle. */
    pressedImage?: string;
    alt?: string;
    /** Hint on the bottle card, e.g. "Tap the bottle". */
    hint?: string;
    points: SprayPoint[];
    dark?: boolean;
    /** Muted text colour class of the banner theme. */
    mutedClass?: string;
}

/** Nozzle opening, as a share of the bottle image box (matches the Delay Spray artwork). */
const NOZZLE = { x: 0.57, y: 0.085 };
/** How long the nozzle stays pressed, when the mist starts, and when it lands (ms). */
const PRESS_MS = 220;
const MIST_DELAY = 80;
const MIST_MS = 620;
const PARTICLES = 18;

const twoDigits = (n: number) => String(n).padStart(2, "0");

/**
 * "Tap to spray": tap the bottle (or the Spray button) and the nozzle presses
 * down, a mist shoots from it towards the next point, and that point lights
 * up with a small pop. Repeats until every point is shown; Reset starts over.
 */
export default function SprayStage({ image, pressedImage = "", alt = "", hint = "", points, dark = false, mutedClass = "" }: SprayStageProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const bottleRef = useRef<HTMLDivElement>(null);
    const mistRef = useRef<HTMLDivElement>(null);
    const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
    const timers = useRef<number[]>([]);
    const busy = useRef(false);

    const [revealed, setRevealed] = useState(0);
    const [pressed, setPressed] = useState(false);
    const [pop, setPop] = useState<number | null>(null);

    const total = points.length;

    useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

    const later = (ms: number, run: () => void) => {
        timers.current.push(window.setTimeout(run, ms));
    };

    /** Mist from the nozzle to the given point card (Web Animations, no re-renders). */
    const launchMist = (target: number) => {
        const root = rootRef.current;
        const bottle = bottleRef.current;
        const layer = mistRef.current;
        const card = cardRefs.current[target];
        if (!root || !bottle || !layer || !card) return;

        const base = root.getBoundingClientRect();
        const b = bottle.getBoundingClientRect();
        const c = card.getBoundingClientRect();
        const startX = b.left + b.width * NOZZLE.x - base.left;
        const startY = b.top + b.height * NOZZLE.y - base.top;
        // Aim at the card's number circle area (left part), or its top on phones.
        const sideBySide = c.left > b.right - 4;
        const endX = (sideBySide ? c.left + 36 : c.left + c.width / 2) - base.left;
        const endY = (sideBySide ? c.top + c.height / 2 : c.top + 10) - base.top;
        const dx = endX - startX;
        const dy = endY - startY;
        const spread = Math.max(14, Math.hypot(dx, dy) * 0.12);
        const colour = dark ? "rgba(255,255,255,0.75)" : "rgba(33,46,73,0.35)";

        // Puff at the nozzle.
        const puff = document.createElement("span");
        puff.style.cssText = `position:absolute;left:${startX - 14}px;top:${startY - 14}px;width:28px;height:28px;border-radius:9999px;background:${colour};filter:blur(6px);pointer-events:none;`;
        layer.appendChild(puff);
        puff.animate(
            [{ transform: "scale(0.3)", opacity: 0.9 }, { transform: "scale(1.8)", opacity: 0 }],
            { duration: 520, easing: "ease-out" },
        ).onfinish = () => puff.remove();

        for (let i = 0; i < PARTICLES; i++) {
            const dot = document.createElement("span");
            const size = 3 + Math.random() * 6;
            dot.style.cssText = `position:absolute;left:${startX - size / 2}px;top:${startY - size / 2}px;width:${size}px;height:${size}px;border-radius:9999px;background:${colour};filter:blur(${size > 6 ? 1.5 : 0.5}px);pointer-events:none;`;
            layer.appendChild(dot);
            const jx = (Math.random() - 0.5) * spread * 2;
            const jy = (Math.random() - 0.5) * spread * 2;
            const lift = -Math.abs(dy) * 0.08 - 10; // slight upward arc
            dot.animate(
                [
                    { transform: "translate(0,0) scale(0.4)", opacity: 0.95 },
                    { transform: `translate(${dx * 0.5 + jx * 0.5}px, ${dy * 0.5 + jy * 0.5 + lift}px) scale(1)`, opacity: 0.8, offset: 0.5 },
                    { transform: `translate(${dx + jx}px, ${dy + jy}px) scale(1.7)`, opacity: 0 },
                ],
                { duration: MIST_MS + Math.random() * 220, delay: i * 14, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "backwards" },
            ).onfinish = () => dot.remove();
        }
    };

    const spray = () => {
        if (busy.current || total === 0) return;
        busy.current = true;
        const target = Math.min(revealed, total - 1);
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

        setPressed(true);
        later(PRESS_MS, () => setPressed(false));
        if (!reduced) later(MIST_DELAY, () => launchMist(target));

        // The point lights up as the mist reaches it.
        later(reduced ? 0 : MIST_DELAY + MIST_MS * 0.75, () => {
            setRevealed((r) => Math.min(total, Math.max(r, target + 1)));
            setPop(target);
            later(450, () => setPop(null));
            busy.current = false;
        });
    };

    const reset = () => {
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
        busy.current = false;
        mistRef.current?.replaceChildren();
        setPressed(false);
        setPop(null);
        setRevealed(0);
    };

    const pill = dark ? "bg-white text-brand-navy" : "bg-white text-brand-navy ring-1 ring-black/5";

    return (
        <div ref={rootRef} className="relative grid grid-cols-[42%_1fr] items-center gap-3 sm:grid-cols-[0.9fr_1.1fr] sm:gap-8 lg:gap-12">
            {/* Bottle card: tapping it sprays */}
            <button
                type="button"
                onClick={spray}
                aria-label={`${hint || "Tap the bottle"} to spray${alt ? ` (${alt})` : ""}`}
                // Smaller card (capped height) so the section fits on one screen.
                className={`relative mx-auto flex aspect-[4/5] w-full cursor-pointer items-center justify-center overflow-hidden rounded-2xl sm:max-w-xs sm:rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${dark
                    ? "bg-white/[0.06] ring-1 ring-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.35)] focus-visible:ring-white"
                    : "bg-white/60 ring-1 ring-brand-navy/[0.06] shadow-[0_22px_50px_rgba(33,46,73,0.16)] focus-visible:ring-brand-navy"
                    }`}
            >
                {/* Sized by height, so any bottle image (however tall) fits in the card */}
                <div
                    ref={bottleRef}
                    className="relative -mt-[6%] h-[72%]"
                    style={{
                        // Without a pressed image, the whole bottle presses down a little.
                        transform: pressed && !pressedImage ? "translateY(2%) scale(0.97)" : "none",
                        transition: "transform 140ms ease-out",
                    }}
                >
                    {image && (
                        <Image
                            src={image}
                            alt={alt}
                            width={630}
                            height={901}
                            sizes="(max-width: 1024px) 45vw, 190px"
                            unoptimized={!canOptimizeImage(image)}
                            draggable={false}
                            className={`block h-full w-auto max-w-none select-none drop-shadow-[0_18px_26px_rgba(33,46,73,0.28)] ${pressed && pressedImage ? "opacity-0" : "opacity-100"}`}
                        />
                    )}
                    {/* Pressed frame (nozzle down), swapped in while pressed */}
                    {pressedImage && (
                        <Image
                            src={pressedImage}
                            alt=""
                            aria-hidden="true"
                            width={660}
                            height={877}
                            sizes="(max-width: 1024px) 45vw, 190px"
                            unoptimized={!canOptimizeImage(pressedImage)}
                            draggable={false}
                            className={`absolute inset-0 h-full w-full select-none object-contain object-bottom drop-shadow-[0_18px_26px_rgba(33,46,73,0.28)] ${pressed ? "opacity-100" : "opacity-0"}`}
                        />
                    )}
                </div>
                {/* Floor shadow */}
                <span aria-hidden="true" className="absolute bottom-[17%] left-1/2 h-3 w-[34%] -translate-x-1/2 rounded-full bg-brand-navy/20 blur-md" />
                {/* Hint, until the first spray */}
                {revealed === 0 && (
                    <span aria-hidden="true" className={`absolute bottom-2.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-body text-[10px] sm:bottom-4 sm:gap-1.5 sm:px-3 sm:py-1.5 font-semibold shadow-md sm:text-xs ${pill}`}>
                        <Pointer size={13} />
                        {hint || "Tap the bottle"}
                    </span>
                )}
            </button>

            {/* Points + buttons */}
            <div>
                {/* Visual list (screen readers get the plain list below) */}
                <ol className="space-y-2 sm:space-y-3" aria-hidden="true">
                    {points.map((point, index) => {
                        const shown = index < revealed;
                        return (
                            <li
                                key={index}
                                ref={(el) => {
                                    cardRefs.current[index] = el;
                                }}
                                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 sm:gap-3.5 sm:rounded-2xl sm:py-3.5 transition-[opacity,transform,box-shadow,background-color] duration-300 ease-out sm:px-5 ${shown
                                    ? dark
                                        ? "bg-white/10 opacity-100 ring-1 ring-white/15"
                                        : "bg-white opacity-100 shadow-[0_12px_30px_rgba(33,46,73,0.12)] ring-1 ring-brand-navy/[0.06]"
                                    : dark
                                        ? "opacity-35 ring-1 ring-white/5"
                                        : "bg-white/40 opacity-40 ring-1 ring-brand-navy/[0.04]"
                                    } ${pop === index ? "scale-[1.03]" : "scale-100"}`}
                            >
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-heading text-[10px] font-semibold sm:h-9 sm:w-9 sm:text-xs transition-colors duration-300 ${shown
                                        ? dark ? "bg-white text-brand-navy" : "bg-brand-navy text-white"
                                        : dark ? "bg-white/10 text-white/60" : "bg-brand-navy/10 text-brand-navy/50"
                                        }`}
                                >
                                    {twoDigits(index + 1)}
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-body text-xs font-semibold leading-snug sm:text-[15px]">{point.title}</span>
                                    {point.text && <span className={`mt-0.5 line-clamp-2 block font-body text-[10px] leading-snug sm:line-clamp-none sm:text-xs ${mutedClass}`}>{point.text}</span>}
                                </span>
                            </li>
                        );
                    })}
                </ol>

                {/* Spraying is done by tapping the bottle; only Reset here. Its space is
                    always kept (hidden until the first spray), so the columns never change
                    height and the bottle doesn't shift when it appears. */}
                {total > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2.5 max-lg:justify-center">
                        <button
                            type="button"
                            onClick={reset}
                            disabled={revealed === 0}
                            aria-hidden={revealed === 0}
                            tabIndex={revealed === 0 ? -1 : undefined}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 font-body text-sm font-semibold transition active:scale-95 ${revealed === 0 ? "invisible" : "visible"} ${dark ? "text-white ring-1 ring-white/40 hover:bg-white/10" : "bg-white text-brand-navy ring-1 ring-brand-navy/40 hover:bg-pale-gray"}`}
                        >
                            <RotateCcw size={14} aria-hidden="true" />
                            Reset
                        </button>
                    </div>
                )}

                {/* Screen readers / no-JS: every point as plain text */}
                <ul className="sr-only">
                    {points.map((point, index) => (
                        <li key={index}>{point.title}{point.text ? `: ${point.text}` : ""}</li>
                    ))}
                </ul>
            </div>

            {/* Mist particles fly over everything */}
            <div ref={mistRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-visible" />
        </div>
    );
}
