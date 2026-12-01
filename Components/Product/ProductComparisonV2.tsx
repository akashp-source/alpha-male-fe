"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";
import type { Product } from "@/types/product";

/** Rows shown at a time (phones: one swipe page; desktop: one flip). */
const PAGE_SIZE = 3;
/** Desktop: time before the next set of rows flips in. Raise for more reading time. */
const FLIP_EVERY_MS = 4000;
/** Phones: time on each page of rows before it slides on by itself. */
const PHONE_SLIDE_EVERY_MS = 4000;
/** Phones: after a swipe, wait this long before sliding by itself again. */
const PHONE_RESUME_AFTER_MS = 6000;
/** Desktop: after an arrow / dot click, wait this long before flipping by itself again. */
const DESKTOP_RESUME_AFTER_MS = 8000;
/** Desktop flip: one row's turn, and the delay between rows (top to bottom). */
const FLIP_MS = 450;
const FLIP_STAGGER_MS = 70;

const chunk = <T,>(items: T[], size: number) =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

interface ProductComparisonV2Props {
    comparison?: Product["comparison"];
}

/** One comparison line: feature, our value (+ detail), their value (+ detail). */
type Row = {
    feature: string;
    ours: string;
    oursDetail: string;
    others: string;
    othersDetail: string;
};

/**
 * Rows come as { ours, others } (admin editor) or older { label, ourValue, otherValue }.
 * Admin fields: ours.title = feature, ours.description = our value,
 * ours.note = our detail, others.title = their short answer,
 * others.description = their detail.
 */
function toRows(rows: NonNullable<Product["comparison"]>["rows"] = []): Row[] {
    return rows
        .map((row): Row | null => {
            if ("ours" in row && row.ours) {
                const others = row.others ?? { title: "", description: "" };
                return {
                    feature: row.ours.title,
                    ours: row.ours.description || row.ours.title,
                    oursDetail: row.ours.note ?? "",
                    // No short answer -> the detail becomes the main line.
                    others: others.title || others.description || "",
                    othersDetail: others.title ? others.description || "" : "",
                };
            }
            if ("label" in row) {
                return { feature: row.label, ours: row.ourValue, oursDetail: "", others: row.otherValue, othersDetail: "" };
            }
            return null;
        })
        .filter((row): row is Row => Boolean(row && (row.feature || row.ours || row.others)));
}

function Mark({ good, small = false }: { good: boolean; small?: boolean }) {
    const box = small ? "h-5 w-5" : "h-7 w-7";
    return good ? (
        <span aria-hidden="true" className={`flex ${box} shrink-0 items-center justify-center rounded-full bg-brand-navy text-white`}>
            <Check size={small ? 12 : 15} strokeWidth={3} />
        </span>
    ) : (
        <span aria-hidden="true" className={`flex ${box} shrink-0 items-center justify-center rounded-full bg-olympus text-brand-navy-muted`}>
            <X size={small ? 11 : 14} strokeWidth={2.5} />
        </span>
    );
}

function Cell({ feature, value, detail, good }: { feature: string; value: string; detail: string; good: boolean }) {
    return (
        <div className="flex items-start gap-3">
            <Mark good={good} />
            <div className="min-w-0">
                <span className="sr-only">{good ? "Yes: " : "No: "}</span>
                {feature && (
                    <p className="font-body text-[9px] font-semibold uppercase tracking-[0.18em] text-brand-navy-muted">{feature}</p>
                )}
                <p className={`mt-0.5 font-body text-sm font-semibold leading-snug ${good ? "text-brand-navy" : "text-brand-navy/80"}`}>{value}</p>
                {detail && <p className="mt-0.5 font-body text-xs leading-snug text-brand-navy-muted">{detail}</p>}
            </div>
        </div>
    );
}

/** Phone answer: tick/cross above a centred value, under its own column. */
function PhoneCell({ value, detail, good }: { value: string; detail: string; good: boolean }) {
    return (
        <div className={`flex flex-col items-center px-2.5 pb-3 pt-2 text-center ${good ? "bg-brand-navy/[0.05]" : "bg-white"}`}>
            <Mark good={good} small />
            <p className={`mt-1.5 font-body text-[13px] font-semibold leading-snug ${good ? "text-brand-navy" : "text-brand-navy/75"}`}>{value}</p>
            {detail && <p className="mt-0.5 font-body text-[11px] leading-snug text-brand-navy-muted">{detail}</p>}
        </div>
    );
}

function Pill({ children, ours }: { children: ReactNode; ours: boolean }) {
    return (
        <span
            // Phones: tighter spacing + centred so long names ("Other pills and oral strips") wrap to 2 lines, not 3.
            className={`inline-flex rounded-full px-3.5 py-1.5 text-center font-body text-[9px] font-semibold uppercase leading-snug tracking-[0.1em] sm:px-5 sm:py-2 sm:text-[10px] sm:tracking-[0.18em] ${ours ? "bg-brand-navy text-white" : "bg-olympus text-brand-navy-muted"}`}
        >
            {children}
        </span>
    );
}

/**
 * Product photo at its own shape (className sets the width only), so the
 * rounded corners sit on the photo itself rather than on an empty box.
 */
function ProductImage({ src, alt, className, imageClassName = "" }: { src?: string; alt: string; className: string; imageClassName?: string }) {
    if (!src) return null;
    return (
        <div className={className}>
            <Image
                src={src}
                alt={alt}
                width={440}
                height={600}
                sizes="220px"
                unoptimized={!canOptimizeImage(src)}
                className={`block h-auto w-full rounded-2xl ${imageClassName}`}
            />
        </div>
    );
}

function Vs() {
    return (
        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full border border-olympus bg-white font-heading text-sm text-brand-navy shadow-[0_6px_16px_rgba(33,46,73,0.12)]">
            VS
        </span>
    );
}

/** Page indicator (display only; the sections are aria-hidden, the sr-only table has every row). */
function PageDots({ count, active, className = "" }: { count: number; active: number; className?: string }) {
    return (
        <div aria-hidden="true" className={`flex items-center justify-center gap-1.5 ${className}`}>
            {Array.from({ length: count }, (_, index) => (
                <span
                    key={index}
                    className={`h-1.5 rounded-full transition-all duration-300 ${index === active ? "w-5 bg-brand-navy" : "w-1.5 bg-olympus"}`}
                />
            ))}
        </div>
    );
}

/**
 * "Know the difference": our product vs the alternative. Desktop: ticks on
 * the left, crosses on the right, product images with "VS" in the middle.
 * Phones: images on top, then one card per feature with both answers.
 *
 * More than PAGE_SIZE (3) rows: shown 3 at a time.
 *  - Phones: swipe left/right for the next/previous 4 (dots show where you are).
 *  - Desktop: the next 3 flip in every FLIP_EVERY_MS, looping; paused while
 *    the mouse is over the table, when the tab is hidden, and never for
 *    visitors who prefer reduced motion.
 */
export default function ProductComparisonV2({ comparison }: ProductComparisonV2Props) {
    const rows = toRows(comparison?.rows);
    const pages = chunk(rows, PAGE_SIZE);
    const paged = pages.length > 1;

    // ---- Desktop: flip through the pages ----
    const [page, setPage] = useState(0);
    const [hovered, setHovered] = useState(false);
    const desktopRef = useRef<HTMLDivElement>(null);
    const firstRender = useRef(true);
    const desktopResumeAt = useRef(0);

    useEffect(() => {
        if (!paged || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            if (hovered || document.hidden || Date.now() < desktopResumeAt.current) return;
            setPage((current) => (current + 1) % pages.length);
        }, FLIP_EVERY_MS);
        return () => window.clearInterval(timer);
    }, [paged, hovered, pages.length]);

    /** Arrow / dot click: show that page and hold the auto flip for a while. */
    const goToPage = (next: number) => {
        desktopResumeAt.current = Date.now() + DESKTOP_RESUME_AFTER_MS;
        setPage(((next % pages.length) + pages.length) % pages.length);
    };

    // Flip each row in, top to bottom, after the page changes (not on first load).
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        desktopRef.current?.querySelectorAll<HTMLElement>("[data-flip]").forEach((element) => {
            element.animate?.(
                [
                    { transform: "perspective(900px) rotateX(-90deg)", opacity: 0 },
                    { transform: "perspective(900px) rotateX(0deg)", opacity: 1 },
                ],
                {
                    duration: FLIP_MS,
                    delay: Number(element.dataset.flip) * FLIP_STAGGER_MS,
                    easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
                    fill: "backwards",
                },
            );
        });
    }, [page]);

    // ---- Phones: swipe pages, sliding on by itself every 4 seconds ----
    // The track ends with a copy of page 1: sliding onto it, then jumping
    // (invisibly) to the real page 1, keeps the loop moving forward instead
    // of sliding back through the pages.
    const [phonePage, setPhonePage] = useState(0);
    const phoneTrackRef = useRef<HTMLDivElement>(null);
    const phoneResumeAt = useRef(0);
    const settleTimer = useRef(0);

    const onPhoneScroll = (event: React.UIEvent<HTMLDivElement>) => {
        const track = event.currentTarget;
        if (!track.clientWidth) return;
        const at = Math.round(track.scrollLeft / track.clientWidth);
        setPhonePage(at % pages.length);
        // Settled on the copy of page 1: jump to the real one.
        window.clearTimeout(settleTimer.current);
        settleTimer.current = window.setTimeout(() => {
            if (paged && Math.round(track.scrollLeft / track.clientWidth) === pages.length) {
                track.scrollTo({ left: 0, behavior: "instant" });
            }
        }, 120);
    };

    useEffect(() => {
        if (!paged || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            const track = phoneTrackRef.current;
            // Only when the phone layout is showing (hidden on desktop).
            if (!track || !track.clientWidth || document.hidden || Date.now() < phoneResumeAt.current) return;
            const at = Math.round(track.scrollLeft / track.clientWidth);
            track.scrollTo({ left: (at + 1) * track.clientWidth, behavior: "smooth" });
        }, PHONE_SLIDE_EVERY_MS);
        return () => {
            window.clearInterval(timer);
            window.clearTimeout(settleTimer.current);
        };
    }, [paged]);

    /** A swipe: hold the auto slide for a few seconds. */
    const holdPhone = () => {
        phoneResumeAt.current = Date.now() + PHONE_RESUME_AFTER_MS;
    };

    if (!comparison || !rows.length) return null;

    const ourLabel = comparison.ourLabel;
    const otherLabel = comparison.otherLabel;

    // Desktop: always PAGE_SIZE row slots when paged, so the table doesn't
    // change height on a shorter last page (empty slots keep page 1's size).
    const slots = paged ? PAGE_SIZE : rows.length;
    const shown = paged ? pages[page] : rows;
    const arrowButton =
        "flex h-9 w-9 items-center justify-center rounded-full bg-white text-brand-navy ring-1 ring-olympus shadow-[0_4px_12px_rgba(33,46,73,0.10)] transition hover:bg-pale-gray focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy";

    return (
        <section className="pdp-section w-full bg-white text-brand-navy">
            <div className="pdp-container">
                {/* Heading */}
                <div className="text-center">
                    <p className="mb-3 font-body text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-navy">
                        Know the difference
                    </p>
                    <h2 className="font-heading text-2xl leading-tight text-brand-navy sm:text-4xl">{comparison.heading}</h2>
                    {comparison.subheading && (
                        <p className="mx-auto mt-3 max-w-xl font-body text-sm text-brand-navy-muted sm:text-base">{comparison.subheading}</p>
                    )}
                </div>

                {/* Screen readers: the comparison as a plain table. The sr-only
                    goes on a wrapper div: on a <table> itself browsers ignore
                    its width/overflow, which widened the whole page on phones. */}
                <div className="sr-only">
                <table>
                    <caption>{ourLabel} compared with {otherLabel}</caption>
                    <thead>
                        <tr>
                            <th scope="col">Feature</th>
                            <th scope="col">{ourLabel}</th>
                            <th scope="col">{otherLabel}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <tr key={index}>
                                <th scope="row">{row.feature}</th>
                                <td>{[row.ours, row.oursDetail].filter(Boolean).join(", ")}</td>
                                <td>{[row.others, row.othersDetail].filter(Boolean).join(", ")}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </div>

                {/* Desktop: two sides with the images in the middle (3 rows at a time, flipping) */}
                <div
                    ref={desktopRef}
                    aria-hidden="true"
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    className="mx-auto mt-10 hidden max-w-5xl grid-cols-[minmax(0,1fr)_220px_minmax(0,1fr)] gap-x-10 lg:grid"
                    style={{ gridTemplateRows: `auto repeat(${slots}, auto)` }}
                >
                    <div className="mb-5 flex justify-center" style={{ gridColumn: 1, gridRow: 1 }}>
                        <Pill ours>{ourLabel}</Pill>
                    </div>
                    <div className="mb-5 flex justify-center" style={{ gridColumn: 3, gridRow: 1 }}>
                        <Pill ours={false}>{otherLabel}</Pill>
                    </div>

                    {Array.from({ length: slots }, (_, index) => {
                        const row = shown[index];
                        // Empty slot on a short last page: an invisible copy of
                        // page 1's row keeps the height.
                        const filler = !row ? pages[0][index] : null;
                        const data = row ?? filler!;
                        const hide = filler ? "invisible" : "";
                        return [
                            <div key={`ours-${page}-${index}`} data-flip={row ? index : undefined} className={`border-b border-olympus py-3.5 ${hide}`} style={{ gridColumn: 1, gridRow: index + 2 }}>
                                <Cell feature={data.feature} value={data.ours} detail={data.oursDetail} good />
                            </div>,
                            <div key={`others-${page}-${index}`} data-flip={row ? index : undefined} className={`border-b border-olympus py-3.5 ${hide}`} style={{ gridColumn: 3, gridRow: index + 2 }}>
                                <Cell feature={data.feature} value={data.others} detail={data.othersDetail} good={false} />
                            </div>,
                        ];
                    })}

                    {/* Middle: our product, VS, the alternative */}
                    <div className="flex flex-col items-center justify-center gap-5" style={{ gridColumn: 2, gridRow: `2 / span ${slots}` }}>
                        <ProductImage src={comparison.ourImage} alt={ourLabel} className="w-44" imageClassName="max-h-64 object-cover shadow-[0_18px_30px_rgba(33,46,73,0.25)]" />
                        <Vs />
                        <ProductImage src={comparison.otherImage} alt={otherLabel} className="w-36" imageClassName="max-h-28 object-cover opacity-90" />
                    </div>
                </div>
                {/* Desktop: previous / next arrows and clickable dots (the rows also flip by themselves) */}
                {paged && (
                    <div className="mt-6 hidden items-center justify-center gap-4 lg:flex">
                        <button type="button" aria-label="Previous comparison points" onClick={() => goToPage(page - 1)} className={arrowButton}>
                            <ChevronLeft size={18} aria-hidden="true" />
                        </button>
                        <div className="flex items-center gap-1.5">
                            {pages.map((_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    aria-label={`Show comparison points ${index + 1} of ${pages.length}`}
                                    aria-current={index === page}
                                    onClick={() => goToPage(index)}
                                    // Bigger click area than the dot itself.
                                    className="flex h-6 items-center px-0.5"
                                >
                                    <span className={`block h-1.5 rounded-full transition-all duration-300 ${index === page ? "w-5 bg-brand-navy" : "w-1.5 bg-olympus hover:bg-medium-gray"}`} />
                                </button>
                            ))}
                        </div>
                        <button type="button" aria-label="Next comparison points" onClick={() => goToPage(page + 1)} className={arrowButton}>
                            <ChevronRight size={18} aria-hidden="true" />
                        </button>
                    </div>
                )}

                {/* Phones/tablets: two fixed columns (ours left, theirs right).
                    Column heads with image + name, then one card per feature with
                    each answer under its own column. Our side is tinted. */}
                <div aria-hidden="true" className="mx-auto mt-8 max-w-xl lg:hidden">
                    <div className="relative grid grid-cols-2 gap-2.5">
                        <div className="flex flex-col items-center justify-end gap-3 rounded-2xl bg-brand-navy/[0.05] p-3 ring-1 ring-brand-navy/15">
                            <ProductImage src={comparison.ourImage} alt={ourLabel} className="w-24 sm:w-28" imageClassName="max-h-36 object-cover" />
                            <Pill ours>{ourLabel}</Pill>
                        </div>
                        <div className="flex flex-col items-center justify-end gap-3 rounded-2xl bg-pale-gray p-3 ring-1 ring-olympus">
                            <ProductImage src={comparison.otherImage} alt={otherLabel} className="w-20 sm:w-24" imageClassName="max-h-28 object-cover opacity-90" />
                            <Pill ours={false}>{otherLabel}</Pill>
                        </div>
                        {/* VS on the line between the two columns */}
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                            <Vs />
                        </span>
                    </div>

                    {/* 3 rows per page; swipe left/right for the others */}
                    <div
                        ref={phoneTrackRef}
                        onScroll={onPhoneScroll}
                        onPointerDown={holdPhone}
                        onTouchStart={holdPhone}
                        className="no-scrollbar mt-3 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
                    >
                        {/* Pages, then (when paged) a copy of page 1 for the endless loop */}
                        {(paged ? [...pages, pages[0]] : pages).map((pageRows, pageIndex) => (
                            <ul key={pageIndex} inert={pageIndex === pages.length} className="w-full shrink-0 snap-start space-y-2.5 px-px py-px">
                                {pageRows.map((row, index) => (
                                    <li key={index} className="overflow-hidden rounded-2xl ring-1 ring-olympus">
                                        {row.feature && (
                                            <p className="bg-white px-3 pb-1 pt-3 text-center font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-navy-muted">
                                                {row.feature}
                                            </p>
                                        )}
                                        <div className="grid grid-cols-2 divide-x divide-olympus">
                                            <PhoneCell value={row.ours} detail={row.oursDetail} good />
                                            <PhoneCell value={row.others} detail={row.othersDetail} good={false} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ))}
                    </div>
                    {paged && (
                        <>
                            <PageDots count={pages.length} active={phonePage} className="mt-4" />
                            <p className="mt-1.5 text-center font-body text-[10px] text-brand-navy-muted">Swipe to see more</p>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
