"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUp, RotateCcw } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

interface TearPullStageProps {
    /** Packet body (the packet without its top strip). */
    packetImage: string;
    /** Strip along the top of the packet, torn off first. Same width as the packet body. */
    tearImage: string;
    /** Item pulled out of the opened packet (e.g. the rolled condom). */
    revealImage: string;
    alt?: string;
    /** Hint before tearing, e.g. "Tear and pull out". */
    hint?: string;
    dark?: boolean;
}

/** Past this share of the tear on release, the strip comes off; below it, it goes back. */
const TEAR_AT = 0.55;
/** Drag distance for a full pull, as a share of the picture height. */
const PULL_TRAVEL = 0.4;
/** Past this on release the item settles fully out; below it, fully back. */
const SNAP_AT = 0.5;
/**
 * How far the item rises when fully out, as a share of the
 * packet body height: the (packet-wide) item comes almost fully out, its
 * bottom edge still just inside, and stays inside the picture.
 */
const RISE = 70;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/**
 * "Tear and pull out": press on the packet and drag left to right to tear the
 * strip off its top, then pull up to take the item out; pull down to put it
 * back. No slider bar.
 * Keyboard: focus the picture, then Right arrow to tear, Up/Down to pull,
 * Enter/Space for the next step, Home to start again.
 */
export default function TearPullStage({ packetImage, tearImage, revealImage, alt = "", hint = "", dark = false }: TearPullStageProps) {
    const stageRef = useRef<HTMLDivElement>(null);
    const packetRef = useRef<HTMLDivElement>(null);
    const [tear, setTear] = useState(0); // 0 = sealed, 1 = strip fully peeled
    const [torn, setTorn] = useState(false); // strip came off
    const [progress, setProgress] = useState(0); // 0 = inside, 1 = fully out
    const [dragging, setDragging] = useState(false);
    const [touched, setTouched] = useState(false); // stops the idle nudge
    const drag = useRef<{ mode: "tear" | "pull"; start: number; startValue: number; pointerId: number } | null>(null);

    // Idle nudge until the first touch: the strip's left corner lifts a little,
    // to show it can be torn. Off for people who prefer reduced motion.
    useEffect(() => {
        if (touched || torn) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        let up = false;
        const timer = window.setInterval(() => {
            up = !up;
            setTear(up ? 0.07 : 0);
        }, 1100);
        return () => window.clearInterval(timer);
    }, [touched, torn]);

    const tearOff = () => {
        setTear(1);
        setTorn(true);
    };

    const startAgain = () => {
        setProgress(0);
        setTorn(false);
        setTear(0);
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setTouched(true);
        drag.current = torn
            ? { mode: "pull", start: event.clientY, startValue: progress, pointerId: event.pointerId }
            : { mode: "tear", start: event.clientX, startValue: 0, pointerId: event.pointerId };
        if (!torn) setTear(0);
        setDragging(true);
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;
        if (!current || current.pointerId !== event.pointerId) return;
        if (current.mode === "tear") {
            // Left to right across the packet tears the strip.
            const width = packetRef.current?.clientWidth || 1;
            setTear(clamp(current.startValue + (event.clientX - current.start) / width));
        } else {
            // Pulling up takes the item out.
            const height = (stageRef.current?.clientHeight || 1) * PULL_TRAVEL;
            setProgress(clamp(current.startValue + (current.start - event.clientY) / height));
        }
    };

    const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;
        if (!current || current.pointerId !== event.pointerId) return;
        drag.current = null;
        setDragging(false);
        if (current.mode === "tear") {
            if (tear >= TEAR_AT) tearOff();
            else setTear(0);
        } else {
            setProgress((value) => (value >= SNAP_AT ? 1 : 0));
        }
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        setTouched(true);
        const forward = event.key === "ArrowRight" || event.key === "ArrowUp";
        const back = event.key === "ArrowLeft" || event.key === "ArrowDown";
        if (event.key === "Home") startAgain();
        else if (!torn && (forward || event.key === "Enter" || event.key === " ")) tearOff();
        else if (torn && forward) setProgress((v) => clamp(v + 0.25));
        else if (torn && back) setProgress((v) => clamp(v - 0.25));
        else if (torn && event.key === "End") setProgress(1);
        else if (torn && (event.key === "Enter" || event.key === " ")) setProgress((v) => (v >= SNAP_AT ? 0 : 1));
        else return;
        event.preventDefault();
    };

    const out = torn && progress >= SNAP_AT;
    const hintText = !torn ? hint || "Drag left to right to tear open" : out ? "Pull down to put it back" : "Pull up to take it out";
    const HintIcon = !torn ? ArrowRight : out ? ArrowDown : ArrowUp;
    const smooth = (ms: number) => (dragging ? "none" : `transform ${ms}ms ${EASE}, opacity ${ms}ms ease`);

    // How far the item has risen (percent of the packet body height).
    const rise = `translateY(${-progress * RISE}%)`;

    return (
        <div className="relative mx-auto w-full max-w-md">
            <div
                ref={stageRef}
                // The banner's feature points appear once this is "true" (CSS :has, see RevealBanner).
                data-pulled={out ? "true" : "false"}
                role="slider"
                tabIndex={0}
                aria-label={`${hint || "Tear open and pull out"}${alt ? ` (${alt})` : ""}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((torn ? 50 + progress * 50 : tear * 50))}
                aria-valuetext={!torn ? "Sealed" : out ? "Pulled out" : progress > 0 ? `${Math.round(progress * 100)}% out` : "Torn open"}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onKeyDown={onKeyDown}
                // touch-action none: dragging on the picture tears / pulls, it doesn't scroll the page.
                className={`relative aspect-[4/5] w-full touch-none select-none overflow-hidden rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${dragging ? "cursor-grabbing" : "cursor-grab"} ${dark
                    ? "bg-white/[0.06] ring-1 ring-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.35)] focus-visible:ring-white"
                    // Translucent frosted card: the section background shows through.
                    : "bg-white/25 backdrop-blur-md ring-1 ring-white/60 shadow-[0_18px_44px_rgba(33,46,73,0.10)] focus-visible:ring-brand-navy"
                    }`}
            >
                {/* Packet: tear strip on top of the packet body */}
                {/* No filter on this box: iOS Safari clips moving children of a
                    filtered element to its box (the condom got cut off at the top).
                    The shadows sit on the images instead. */}
                <div ref={packetRef} className="pointer-events-none absolute inset-x-[18%] bottom-[6%]">
                    {/* Tear strip: the part left of the tear lifts away, the rest stays on */}
                    <div
                        aria-hidden="true"
                        className="relative z-30"
                        style={{
                            transform: torn ? "translate(28%, -180%) rotate(-16deg)" : "none",
                            opacity: torn ? 0 : 1,
                            transition: `transform 650ms ${EASE}, opacity 650ms ease`,
                        }}
                    >
                        {/* Still attached (right of the tear) */}
                        <div style={{ clipPath: `inset(0 0 0 ${tear * 100}%)`, transition: dragging ? "none" : `clip-path 300ms ${EASE}` }}>
                            <Image src={tearImage} alt="" width={800} height={57} sizes="(max-width: 1024px) 60vw, 290px" unoptimized={!canOptimizeImage(tearImage)} draggable={false} className="block h-auto w-full" />
                        </div>
                        {/* Peeled (left of the tear), lifting up around the tear point */}
                        <div
                            className="absolute inset-0"
                            style={{
                                clipPath: `inset(0 ${(1 - tear) * 100}% 0 0)`,
                                transformOrigin: `${tear * 100}% 100%`,
                                transform: `rotate(${-tear * 20}deg)`,
                                transition: dragging ? "none" : `clip-path 300ms ${EASE}, transform 300ms ${EASE}`,
                            }}
                        >
                            <Image src={tearImage} alt="" width={800} height={57} sizes="(max-width: 1024px) 60vw, 290px" unoptimized={!canOptimizeImage(tearImage)} draggable={false} className="block h-auto w-full brightness-110" />
                        </div>
                    </div>

                    {/* Packet body, with the item behind it */}
                    <div className="relative">
                        {/* Item: starts inside the packet, its top just under the strip */}
                        {revealImage && (
                            <div aria-hidden="true" className="absolute inset-0 z-10" style={{ transform: rise, transition: smooth(420) }}>
                                {/* About as wide as the packet */}
                                <div className="absolute left-[8%] top-[-6%] w-[84%]" style={{ transform: `scale(${1 + progress * 0.06})`, transition: smooth(420) }}>
                                    <Image
                                        src={revealImage}
                                        alt=""
                                        width={640}
                                        height={640}
                                        sizes="(max-width: 1024px) 50vw, 240px"
                                        unoptimized={!canOptimizeImage(revealImage)}
                                        draggable={false}
                                        className="block h-auto w-full drop-shadow-[0_12px_22px_rgba(33,46,73,0.22)]"
                                    />
                                </div>
                            </div>
                        )}

                        {packetImage && (
                            <Image
                                src={packetImage}
                                alt={alt}
                                width={800}
                                height={758}
                                sizes="(max-width: 1024px) 60vw, 290px"
                                unoptimized={!canOptimizeImage(packetImage)}
                                draggable={false}
                                className="relative z-20 block h-auto w-full drop-shadow-[0_18px_30px_rgba(33,46,73,0.25)]"
                            />
                        )}
                    </div>
                </div>

                {/* Start again: shown the whole time once the packet is torn open */}
                {torn && !dragging && (
                    <button
                        type="button"
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={startAgain}
                        className={`absolute right-2 top-2 z-50 inline-flex items-center gap-1 rounded-full px-2 py-1 font-body text-[10px] font-semibold sm:right-3 sm:top-3 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-[11px] shadow-md sm:text-xs ${dark ? "bg-white text-brand-navy" : "bg-white text-brand-navy ring-1 ring-black/5"}`}
                    >
                        <RotateCcw size={13} aria-hidden="true" />
                        Seal it again
                    </button>
                )}

            </div>

            {/* Hint pill: below the packet card on phones, over its bottom edge from tablets up */}
            <div className="mt-3 flex justify-center sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-3 sm:z-50 sm:mt-0">
                <span
                    aria-hidden="true"
                    // Phones (narrow column): the hint may wrap to two lines.
                    className={`pointer-events-none inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-center font-body text-[10px] font-semibold sm:whitespace-nowrap sm:text-[11px] shadow-md transition-opacity sm:text-xs ${dragging ? "opacity-0" : "opacity-100"} ${dark ? "bg-white text-brand-navy" : "bg-white text-brand-navy ring-1 ring-black/5"}`}
                >
                    <HintIcon size={13} />
                    {hintText}
                </span>
            </div>
        </div>
    );
}
