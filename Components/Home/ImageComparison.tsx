
"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ImageComparisonProps {
    leftImage: string;
    rightImage: string;
    leftLabel?: string;
    rightLabel?: string;
    leftHref: string;
    rightHref: string;
    title?: string;
    description?: string;
    /** Several comparisons: one shows at a time, with buttons to switch (see HomeComparisons). */
    switcher?: {
        index: number;
        total: number;
        /** e.g. "Alpha Icon vs Alpha legend" (the next comparison). */
        nextLabel: string;
        onNext: () => void;
        onPrev: () => void;
        onSelect: (index: number) => void;
    };
}

export default function ImageComparison({
    leftImage,
    rightImage,
    leftLabel = "ALPHA BOLD",
    rightLabel = "ALPHA BOSS",
    leftHref,
    rightHref,
    title = "Experience the Difference",
    description = "Discover the Alpha Male collection and find the product that suits your routine.",
    switcher,
}: ImageComparisonProps) {
    const [position, setPosition] = useState(50);
    const containerRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);

    const updatePosition = useCallback((clientX: number) => {
        const container = containerRef.current;
        if (!container) return;

        const rect = container.getBoundingClientRect();

        const nextPosition =
            ((clientX - rect.left) / rect.width) * 100;

        setPosition(Math.max(0, Math.min(100, nextPosition)));
    }, []);

    const handlePointerDown = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        // Don't start dragging when clicking product links or the switch buttons
        if ((e.target as HTMLElement).closest("a, button")) return;

        isDragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updatePosition(e.clientX);
    };

    const handlePointerMove = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        if (!isDragging.current) return;

        updatePosition(e.clientX);
    };

    const handlePointerUp = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        isDragging.current = false;

        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    return (
        <section className="bg-pale-gray px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">

            <div className="mx-auto max-w-[1200px]">

                {/* Heading + "next comparison" button (top right, beside the title on
                    tablets / desktop; under the text on phones) */}
                <div className="relative mb-7 sm:mb-10">
                {/* Heading (fades in when the comparison changes) */}
                <div className={`text-center md:px-56 ${switcher ? "featured-fade-up" : ""}`}>
                    {/* Label in a light teal pill. Right padding is less than the left to
                        offset the letter spacing after the last letter, so the text looks centred. */}
                    <p className="mb-3 inline-block rounded-full bg-success-green/10 py-1.5 pl-4 pr-[calc(1rem-0.35em)] font-body text-[10px] font-bold uppercase tracking-[0.35em] text-success-green ring-1 ring-success-green/20 sm:mb-4 sm:py-2 sm:pl-5 sm:pr-[calc(1.25rem-0.35em)] sm:text-xs">
                        DISCOVER THE COLLECTION
                    </p>

                    <h2 className="font-heading text-2xl font-semibold text-brand-navy sm:text-4xl lg:text-5xl">
                        {title}
                    </h2>

                    <p className="mx-auto mt-3 max-w-xl font-body text-xs leading-6 text-brand-navy-muted sm:text-base sm:leading-7">
                        {description}
                    </p>
                </div>

                {switcher && switcher.total > 1 && (
                    <div className="mt-4 flex justify-center md:absolute md:right-0 md:top-1/2 md:mt-0 md:-translate-y-1/2">
                        <button
                            type="button"
                            onClick={switcher.onNext}
                            aria-label={`Next comparison: ${switcher.nextLabel}`}
                            className="group inline-flex items-center gap-2 rounded-full bg-brand-navy py-2.5 pl-4 pr-3 font-body text-[10px] font-semibold uppercase tracking-wider text-white shadow-[0_10px_24px_rgba(33,46,73,0.25)] transition hover:scale-105 hover:bg-[#14284d] active:scale-95 sm:py-3 sm:pl-5 sm:pr-3.5 sm:text-xs"
                        >
                            <span className="max-w-[15rem] truncate md:max-w-[12rem] lg:max-w-[14rem]">
                                <span className="font-normal opacity-70">Next: </span>
                                {switcher.nextLabel}
                            </span>
                            <ChevronRight size={16} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-0.5" />
                        </button>
                    </div>
                )}
                </div>

                {/* Comparison Container */}
                <div
                    ref={containerRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="relative mx-auto aspect-[4/3] w-full max-w-[1100px] select-none overflow-hidden rounded-lg bg-pale-gray touch-pan-y sm:aspect-[16/9] sm:rounded-xl"
                    style={{
                        cursor: isDragging.current ? "grabbing" : "ew-resize",
                    }}
                >

                    {/* Left Image */}
                    <Image
                        src={leftImage}
                        alt={leftLabel}
                        fill
                        priority
                        sizes="(max-width: 768px) 100vw, 1100px"
                        draggable={false}
                        className="pointer-events-none object-contain"
                    />

                    {/* Right Image */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            clipPath: `inset(0 0 0 ${position}%)`,
                        }}
                    >
                        <Image
                            src={rightImage}
                            alt={rightLabel}
                            fill
                            sizes="(max-width: 768px) 100vw, 1100px"
                            draggable={false}
                            className="object-contain"
                        />
                    </div>

                    {/* Center Divider */}
                    <div
                        className="pointer-events-none absolute bottom-0 top-0 z-20 w-[2px] bg-white shadow-lg"
                        style={{
                            left: `${position}%`,
                            transform: "translateX(-50%)",
                        }}
                    >
                        <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-white text-brand-navy shadow-xl sm:h-14 sm:w-14">
                            <svg
                                width="26"
                                height="18"
                                viewBox="0 0 26 18"
                                fill="none"
                            >
                                <path
                                    d="M8 3L3 9L8 15M18 3L23 9L18 15"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Bottom Left Product Link */}
                    <div className="pointer-events-none absolute bottom-3 left-3 z-40 sm:bottom-7 sm:left-8">
                        <p className="mb-1 font-body text-xs font-medium text-brand-navy sm:text-lg">
                            {leftLabel}
                        </p>

                        <Link
                            href={leftHref}
                            className="pointer-events-auto inline-block border-b border-brand-navy pb-0.5 font-body text-[10px] text-brand-navy transition-colors hover:border-success-green hover:text-success-green sm:text-sm"
                        >
                            View product
                        </Link>
                    </div>

                    {/* Bottom Right Product Link */}
                    <div className="pointer-events-none absolute bottom-3 right-3 z-40 text-right sm:bottom-7 sm:right-8">
                        <p className="mb-1 font-body text-xs font-medium text-brand-navy sm:text-lg">
                            {rightLabel}
                        </p>

                        <Link
                            href={rightHref}
                            className="pointer-events-auto inline-block border-b border-brand-navy pb-0.5 font-body text-[10px] text-brand-navy transition-colors hover:border-success-green hover:text-success-green sm:text-sm"
                        >
                            View product
                        </Link>
                    </div>

                </div>

                {/* Instruction */}
                <p className="mt-5 text-center font-body text-[10px] font-medium uppercase tracking-[0.2em] text-brand-navy-muted sm:text-xs">
                    <span className="mr-2">↔</span>
                    Drag anywhere to compare
                </p>

                {/* Which comparison: previous / dots / next */}
                {switcher && switcher.total > 1 && (
                    <div className="mt-4 flex items-center justify-center gap-3">
                        <button type="button" onClick={switcher.onPrev} aria-label="Previous comparison" className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-navy/20 text-brand-navy transition hover:bg-brand-navy hover:text-white">
                            <ChevronLeft size={16} aria-hidden="true" />
                        </button>
                        {Array.from({ length: switcher.total }, (_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => switcher.onSelect(i)}
                                aria-label={`Comparison ${i + 1} of ${switcher.total}`}
                                aria-current={i === switcher.index ? "true" : undefined}
                                className={`h-2 rounded-full transition-all duration-300 ${i === switcher.index ? "w-6 bg-brand-navy" : "w-2 bg-brand-navy/25 hover:bg-brand-navy/50"}`}
                            />
                        ))}
                        <button type="button" onClick={switcher.onNext} aria-label="Next comparison" className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-navy/20 text-brand-navy transition hover:bg-brand-navy hover:text-white">
                            <ChevronRight size={16} aria-hidden="true" />
                        </button>
                    </div>
                )}

            </div>
        </section>
    );
}
