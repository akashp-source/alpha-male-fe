"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ChevronRight, MoveHorizontal } from "lucide-react";

type CopyPoint = { title?: string; description?: string };

function useSwipeReveal() {
    const [revealed, setRevealed] = useState(false);
    const start = useRef<number | null>(null);
    const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        start.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
        if (start.current !== null && Math.abs(event.clientX - start.current) > 28) {
            event.preventDefault();
            setRevealed(event.clientX < start.current);
        }
        start.current = null;
    };
    return { revealed, setRevealed, onPointerDown, onPointerUp };
}

export function OralStripReveal({ productName, tagline }: { productName: string; tagline?: string }) {
    const reveal = useSwipeReveal();
    return (
        <section className="w-full bg-pale-gray px-5 py-14 text-brand-navy sm:px-8 sm:py-20" aria-labelledby="strip-reveal-title">
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div>
                    <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-brand-navy-muted">A closer look</p>
                    <h2 id="strip-reveal-title" className="mt-3 text-3xl leading-tight sm:text-4xl">A small strip. A simple ritual.</h2>
                    <p className="mt-4 max-w-lg font-body text-sm leading-7 text-brand-navy-muted">Tear open the individual sachet and lift out a single oral strip.</p>
                </div>
                <div className="relative flex min-h-[320px] items-center justify-center overflow-hidden rounded-3xl border border-olympus bg-white p-6 sm:min-h-[360px]">
                    <div className="relative flex h-44 w-64 items-center justify-center rounded-xl border border-olympus bg-pale-gray shadow-sm" aria-hidden="true">
                        <div className="flex h-24 w-40 -rotate-6 items-center justify-center rounded-lg border border-olympus bg-white px-3 text-center shadow-sm">
                            <span className="font-heading text-base text-brand-navy">{productName}</span>
                        </div>
                        <div className={`absolute inset-y-0 right-0 flex w-24 items-center justify-center rounded-r-xl border-l border-olympus bg-olympus transition-transform duration-500 ease-out motion-reduce:transition-none ${reveal.revealed ? "translate-x-full" : "translate-x-0"}`}>
                            <span className="-rotate-90 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-navy-muted">Open</span>
                        </div>
                        <div className="absolute -bottom-5 left-1/2 h-2 w-24 -translate-x-1/2 rounded-full bg-palladium/50" />
                    </div>
                    <div className={`absolute bottom-16 left-1/2 flex h-14 w-36 -translate-x-1/2 items-center justify-center rounded-full border border-olympus bg-white px-3 text-center transition-all duration-500 motion-reduce:transition-none ${reveal.revealed ? "translate-y-0 opacity-100" : "translate-y-7 opacity-0"}`}>
                        <span className="font-body text-xs font-semibold text-brand-navy">{tagline?.trim() || "One strip, individually packed"}</span>
                    </div>
                    <button type="button" aria-pressed={reveal.revealed} onClick={() => reveal.setRevealed(!reveal.revealed)} onPointerDown={reveal.onPointerDown} onPointerUp={reveal.onPointerUp} className="absolute inset-0 z-10 touch-pan-y cursor-ew-resize rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-navy" aria-label={reveal.revealed ? "Close the sachet illustration" : "Tear open the sachet illustration to reveal a strip"}>
                        <span className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-4 py-2 font-body text-xs font-semibold text-brand-navy shadow-sm"><MoveHorizontal size={15} aria-hidden="true" />{reveal.revealed ? "Tap to close" : "Swipe or tap to tear open"}</span>
                    </button>
                </div>
            </div>
        </section>
    );
}

export function SwipeAwayProductWrapper({ productName, features = [] }: { productName: string; features?: CopyPoint[] }) {
    const reveal = useSwipeReveal();
    const points = features.filter((item) => item.title || item.description).slice(0, 3);
    return (
        <section className="w-full bg-white px-5 py-14 text-brand-navy sm:px-8 sm:py-20" aria-labelledby="wrapper-reveal-title">
            <div className="mx-auto max-w-6xl">
                <div className="max-w-2xl">
                    <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-brand-navy-muted">Inside the pack</p>
                    <h2 id="wrapper-reveal-title" className="mt-3 text-3xl leading-tight sm:text-4xl">Meet {productName}</h2>
                    <p className="mt-4 font-body text-sm leading-7 text-brand-navy-muted">Swipe the abstract wrapper aside to see the product and its details.</p>
                </div>
                <div className="mt-8 grid overflow-hidden rounded-3xl border border-olympus bg-pale-gray md:grid-cols-[1.1fr_0.9fr]">
                    <div className="relative flex min-h-[300px] items-center justify-center p-8 sm:min-h-[360px]" aria-hidden="true">
                        <div className="flex h-48 w-36 flex-col items-center justify-center rounded-2xl border border-olympus bg-white p-4 text-center shadow-sm">
                            <span className="mb-3 h-1 w-12 rounded-full bg-palladium" />
                            <span className="font-heading text-lg">{productName}</span>
                            <span className="mt-2 font-body text-[10px] uppercase tracking-widest text-brand-navy-muted">Product pack</span>
                        </div>
                        <div className={`absolute inset-0 flex items-center justify-center bg-olympus/95 transition-transform duration-500 ease-out motion-reduce:transition-none ${reveal.revealed ? "translate-x-full" : "translate-x-0"}`}>
                            <div className="flex h-52 w-40 flex-col items-center justify-center rounded-2xl border border-white/70 bg-white/60 p-5 text-center">
                                <span className="font-heading text-lg text-brand-navy">{productName}</span>
                                <span className="mt-3 font-body text-xs text-brand-navy-muted">A considered addition to your routine</span>
                            </div>
                        </div>
                        <button type="button" aria-pressed={reveal.revealed} onClick={() => reveal.setRevealed(!reveal.revealed)} onPointerDown={reveal.onPointerDown} onPointerUp={reveal.onPointerUp} className="absolute inset-0 z-10 touch-pan-y cursor-ew-resize focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-navy" aria-label={reveal.revealed ? "Restore the wrapper illustration" : "Swipe aside the wrapper illustration"}>
                            <span className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 font-body text-xs font-semibold text-brand-navy shadow-sm"><MoveHorizontal size={15} aria-hidden="true" />{reveal.revealed ? "Tap to wrap" : "Swipe or tap to reveal"}</span>
                        </button>
                    </div>
                    <div className="flex flex-col justify-center p-7 sm:p-10">
                        <h3 className="text-lg">Product details</h3>
                        {points.length ? <ul className="mt-5 divide-y divide-olympus">{points.map((feature, index) => <li key={`${feature.title}-${index}`} className="flex gap-3 py-4"><ChevronRight size={17} className="mt-0.5 shrink-0 text-brand-navy" aria-hidden="true" /><div>{feature.title && <h4 className="font-body text-sm">{feature.title}</h4>}{feature.description && <p className="mt-1 font-body text-sm leading-6 text-brand-navy-muted">{feature.description}</p>}</div></li>)}</ul> : <p className="mt-3 font-body text-sm leading-7 text-brand-navy-muted">Explore the product details and information elsewhere on this page.</p>}
                    </div>
                </div>
            </div>
        </section>
    );
}
