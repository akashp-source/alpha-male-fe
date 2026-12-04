"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type TouchEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

/** One slide of the live hero banner (admin → Website → Hero banners). */
export interface HeroSlide {
    /** Desktop (and default) image. */
    url: string;
    /** Optional phone image; blank = `url`. */
    mobileUrl?: string;
    alt?: string;
    eyebrow?: string;
    title?: string;
    text?: string;
    buttonText?: string;
    buttonLink?: string;
    note?: string;
}

/** A live banner: its own text is the default for its slides without their own. */
export interface HeroBannerData {
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    buttonText?: string;
    buttonLink?: string;
    images?: HeroSlide[];
    /** Background colour #RRGGBB; "" = default navy gradient. */
    background?: string;
    /** split = text beside image (default); full = text on a full-width image; image = full-width image only. */
    layout?: "split" | "full" | "image";
    /** Full layout: light (white) or dark (navy) text. */
    textColor?: "light" | "dark";
    /** Full layout: where the text sits on the image. */
    textPosition?: "left" | "center" | "right";
}

type Layout = NonNullable<HeroBannerData["layout"]>;
const LAYOUTS: Layout[] = ["split", "full", "image"];

/**
 * Optimized src/srcSet for a hero image (resized per screen width and cached
 * long by Vercel), or the original URL for hosts next/image can't optimize.
 * The <img>'s classes size it, so width/height only set the aspect hint.
 */
function heroImage(src: string, sizes: string) {
    if (!canOptimizeImage(src)) return { src, srcSet: undefined as string | undefined, sizes: undefined as string | undefined };
    const { props } = getImageProps({ src, alt: "", width: 1600, height: 1000, sizes });
    return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

// Image box: full width on phones/tablets, about 760px on desktop.
const HERO_SIZES = "(max-width: 1023px) 100vw, 760px";
// Full-image layouts: the whole content width (max 1450px minus padding).
const FULL_SIZES = "(max-width: 1450px) 100vw, 1350px";

/** Time on each slide before it moves on (the progress bar fills over it). */
const SLIDE_MS = 3000;
const HEX = /^#[0-9a-f]{6}$/i;
/** Default background (no colour chosen in admin). */
const DEFAULT_BACKGROUND = "bg-[linear-gradient(180deg,#111e2e_0%,#1c2e42_55%,#212E49_100%)]";
/** Swipe distance (px) that changes the slide on phones. */
const SWIPE_PX = 40;

const pad = (n: number) => String(n).padStart(2, "0");

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const readReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const subscribeReducedMotion = (onChange: () => void) => {
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
};

/**
 * Every live banner's slides, in banner order (admin order), then each
 * banner's image order. A slide's text falls back to its banner's text field
 * by field; its background is its banner's colour.
 */
function slidesOf(banners: HeroBannerData[]) {
    return banners.flatMap((banner) => (banner.images ?? [])
        .filter((image) => image?.url?.trim())
        .map((image) => ({
            layout: LAYOUTS.includes(banner.layout as Layout) ? (banner.layout as Layout) : "split",
            textColor: banner.textColor === "dark" ? "dark" : "light",
            textPosition: banner.textPosition === "center" || banner.textPosition === "right" ? banner.textPosition : "left",
            background: HEX.test(banner.background?.trim() ?? "") ? banner.background!.trim() : "",
            image: image.url.trim(),
            mobileImage: image.mobileUrl?.trim() || image.url.trim(),
            alt: image.alt?.trim() || "",
            eyebrow: image.eyebrow?.trim() || banner.eyebrow?.trim() || "",
            title: image.title?.trim() || banner.title?.trim() || "",
            text: image.text?.trim() || banner.subtitle?.trim() || "",
            buttonText: image.buttonText?.trim() || banner.buttonText?.trim() || "",
            buttonLink: image.buttonLink?.trim() || banner.buttonLink?.trim() || "",
            note: image.note?.trim() || "",
        })));
}

/**
 * Homepage hero from the admin panel: sliding banners, each with its own
 * label, title, text, button and image (a separate phone image if one was
 * uploaded). Desktop: text left, image right. Phones: image on top (short,
 * so the next section peeks in), text below, no paragraph.
 *
 * Every live banner is in the slider, in the admin's order, each on its own
 * background colour (cross-fading). Moves on every 3 seconds with a progress
 * bar per slide; pauses on hover, with the pause button, while the tab is
 * hidden, and never moves by itself for visitors who prefer reduced motion.
 * Arrows, bars and swipe change slide.
 */
export default function HeroSlider({ banners }: { banners: HeroBannerData[] }) {
    const slides = slidesOf(banners);
    const count = slides.length;
    const many = count > 1;
    // Only full-image slides: on tablets/desktop the controls sit on the bottom
    // of the image (no strip below it). Phones keep them below the image.
    const controlsOver = many && slides.every((slide) => slide.layout !== "split");

    const [active, setActive] = useState(0);
    const [stopped, setStopped] = useState(false); // pause button
    const [hovered, setHovered] = useState(false);
    // Reduced motion: no auto slide (false on the server).
    const reduced = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
    const barRef = useRef<HTMLSpanElement>(null);
    const animation = useRef<Animation | null>(null);
    const touchX = useRef<number | null>(null);

    const go = useCallback((index: number) => setActive(((index % count) + count) % count), [count]);

    // Fill the current slide's bar; when it's full, move on.
    useEffect(() => {
        const bar = barRef.current;
        if (!many || reduced || !bar?.animate) return;
        const run = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: SLIDE_MS, fill: "forwards" });
        run.onfinish = () => go(active + 1);
        animation.current = run;
        return () => run.cancel();
    }, [active, many, reduced, go]);

    // Pause while stopped, hovered or the tab is hidden.
    useEffect(() => {
        const sync = () => {
            const run = animation.current;
            if (!run) return;
            if (stopped || hovered || document.hidden) run.pause();
            else run.play();
        };
        sync();
        document.addEventListener("visibilitychange", sync);
        return () => document.removeEventListener("visibilitychange", sync);
    }, [stopped, hovered, active]);

    if (!count) return null;

    const onTouchStart = (event: TouchEvent) => {
        touchX.current = event.touches[0]?.clientX ?? null;
    };
    const onTouchEnd = (event: TouchEvent) => {
        const start = touchX.current;
        touchX.current = null;
        const end = event.changedTouches[0]?.clientX;
        if (!many || start === null || end === undefined || Math.abs(end - start) < SWIPE_PX) return;
        go(active + (end < start ? 1 : -1));
    };

    const control =
        "flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

    return (
        <section
            aria-roledescription="carousel"
            aria-label="Featured"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className="relative isolate w-full overflow-hidden bg-brand-navy text-white"
        >
            {/* One background layer per slide, cross-fading with the slides. */}
            {slides.map((slide, index) => (
                <div
                    key={`bg-${index}`}
                    aria-hidden="true"
                    className={`absolute inset-0 -z-10 transition-opacity duration-700 ease-out motion-reduce:transition-none ${slide.background ? "" : DEFAULT_BACKGROUND} ${index === active ? "opacity-100" : "opacity-0"}`}
                    style={slide.background ? { backgroundColor: slide.background } : undefined}
                />
            ))}
            {/* Full width: full-image slides go edge to edge; split slides and the controls add their own page padding. */}
            <div>
                {/* All slides in one grid cell, cross-fading; the cell is as tall as the tallest slide. */}
                <div className="grid" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                    {slides.map((slide, index) => {
                        const current = index === active;
                        const Heading = index === 0 ? "h1" : "h2";
                        if (slide.layout !== "split") {
                            return (
                                <div
                                    key={index}
                                    role="group"
                                    aria-roledescription="slide"
                                    aria-label={`${index + 1} of ${count}`}
                                    aria-hidden={!current}
                                    inert={!current}
                                    className={`col-start-1 row-start-1 self-center transition-opacity duration-700 ease-out motion-reduce:transition-none ${current ? "opacity-100" : "pointer-events-none opacity-0"}`}
                                >
                                    <FullSlide slide={slide} index={index} Heading={Heading} controlsOver={controlsOver} />
                                </div>
                            );
                        }
                        return (
                            <div
                                key={index}
                                role="group"
                                aria-roledescription="slide"
                                aria-label={`${index + 1} of ${count}`}
                                aria-hidden={!current}
                                inert={!current}
                                className={`col-start-1 row-start-1 mx-auto grid w-full max-w-[1450px] items-center gap-5 px-5 pt-5 sm:px-10 lg:px-12 lg:pt-10 xl:px-16 ${many ? "" : "pb-6 lg:pb-8"} transition-opacity duration-700 ease-out motion-reduce:transition-none lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 ${current ? "opacity-100" : "pointer-events-none opacity-0"}`}
                            >
                                {/* Image: top on phones (short), right on desktop */}
                                <div className="relative order-1 h-[210px] overflow-hidden rounded-2xl bg-white/5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] sm:h-[320px] lg:order-2 lg:h-[400px]">
                                    {/* Phone image (if uploaded) via <picture>, so only one of the two downloads. */}
                                    <picture>
                                        {slide.mobileImage !== slide.image && (() => {
                                            const mobile = heroImage(slide.mobileImage, "100vw");
                                            return <source media="(max-width: 639px)" srcSet={mobile.srcSet ?? mobile.src} sizes={mobile.sizes} />;
                                        })()}
                                        <img
                                            {...heroImage(slide.image, HERO_SIZES)}
                                            alt={slide.alt}
                                            loading={index === 0 ? "eager" : "lazy"}
                                            fetchPriority={index === 0 ? "high" : "auto"}
                                            decoding="async"
                                            className="h-full w-full object-cover"
                                        />
                                    </picture>
                                </div>

                                {/* Text */}
                                <div className="order-2 lg:order-1">
                                    {slide.eyebrow && (
                                        <p className="flex items-center gap-3 font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-olympus sm:text-xs">
                                            {slide.eyebrow}
                                        </p>
                                    )}
                                    {slide.title && (
                                        <Heading className="mt-2.5 whitespace-pre-line font-heading text-[28px] font-semibold uppercase leading-[1.08] tracking-wide text-white sm:mt-3 sm:text-5xl lg:text-[52px]">
                                            {slide.title}
                                        </Heading>
                                    )}
                                    {/* Paragraph: tablets and desktop only */}
                                    {slide.text && <p className="mt-4 hidden max-w-md font-body text-sm leading-relaxed text-pale-gray sm:block sm:text-base">{slide.text}</p>}
                                    {(slide.buttonText || slide.note) && (
                                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-7">
                                            {slide.buttonText && slide.buttonLink && (
                                                <Link
                                                    href={slide.buttonLink}
                                                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-5 py-2.5 font-body text-sm font-semibold text-brand-navy shadow-[0_10px_24px_rgba(0,0,0,0.25)] transition hover:bg-olympus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy sm:min-h-11 sm:px-6"
                                                >
                                                    {slide.buttonText} <ArrowRight size={16} aria-hidden="true" />
                                                </Link>
                                            )}
                                            {slide.note && <span className="font-body text-xs text-palladium sm:text-sm">{slide.note}</span>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Controls: counter, one progress bar per slide, arrows + pause */}
                {many && (
                    <div
                        className={
                            controlsOver
                                // On the image at every size (no solid bar under it on phones).
                                ? "pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-[linear-gradient(to_top,rgba(0,0,0,0.5),transparent)] pb-2 pt-8 sm:pb-3 sm:pt-10 lg:pb-4"
                                : ""
                        }
                    >
                    <div className={`mx-auto flex max-w-[1450px] items-center gap-4 ${controlsOver ? "pointer-events-auto px-5 sm:px-10 lg:px-12 xl:px-16" : "px-5 pb-6 pt-5 sm:px-10 sm:pt-8 lg:px-12 lg:pb-8 xl:px-16"}`}>
                        <span className="shrink-0 font-body text-xs font-semibold tabular-nums tracking-[0.12em] text-olympus">
                            {pad(active + 1)} / {pad(count)}
                        </span>
                        <div className="flex flex-1 items-center gap-1.5">
                            {slides.map((_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => go(index)}
                                    aria-label={`Go to slide ${index + 1}`}
                                    aria-current={index === active}
                                    // Taller click area than the bar itself.
                                    className="group flex h-6 flex-1 items-center"
                                >
                                    <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-white/20 transition group-hover:bg-white/35">
                                        <span
                                            ref={index === active ? barRef : undefined}
                                            className="absolute inset-0 origin-left rounded-full bg-white"
                                            // Done slides full, later ones empty; the current one fills (or is full without motion).
                                            style={{ transform: index < active || (index === active && reduced) ? "scaleX(1)" : "scaleX(0)" }}
                                        />
                                    </span>
                                </button>
                            ))}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <button type="button" onClick={() => go(active - 1)} aria-label="Previous slide" className={control}>
                                <ChevronLeft size={18} aria-hidden="true" />
                            </button>
                            {!reduced && (
                                <button type="button" onClick={() => setStopped((value) => !value)} aria-label={stopped ? "Play slideshow" : "Pause slideshow"} className={control}>
                                    {stopped ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
                                </button>
                            )}
                            <button type="button" onClick={() => go(active + 1)} aria-label="Next slide" className={control}>
                                <ChevronRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                    </div>
                )}
            </div>
        </section>
    );
}

type Slide = ReturnType<typeof slidesOf>[number];

/**
 * "Full image" slides: the image fills the banner edge to edge (no padding). Layout
 * "full" puts the admin's text on top, on a soft shade on the text side so it
 * stays readable; "image" shows the image alone (its text is in the picture)
 * and the whole banner links to the button link.
 *
 * Always fills the full width at a fixed shape, matching the admin's crop
 * tool (uploads are cropped to exactly these shapes, so nothing is lost):
 * desktop/tablet 4:1 (1920 x 480, max 480px tall on very wide screens);
 * phones 4:5 with a phone image, else the desktop image at 4:1 ("image"
 * layout, so its built-in text isn't cut) or 2:1 ("full", room for text).
 * Older uncropped images are trimmed to fit (admin: "Adjust crop").
 */
function FullSlide({
    slide,
    index,
    Heading,
    controlsOver = false,
}: {
    slide: Slide;
    index: number;
    Heading: "h1" | "h2";
    /** Slider controls sit on the bottom of the image (tablet/desktop): keep the text clear of them. */
    controlsOver?: boolean;
}) {
    const hasPhoneImage = slide.mobileImage !== slide.image;
    const dark = slide.textColor === "dark";
    const position = slide.textPosition;
    const shade = dark ? "rgba(255,255,255,0.78)" : "rgba(7,22,47,0.7)";
    const scrim =
        position === "center"
            ? `radial-gradient(ellipse at center, ${shade}, transparent 72%)`
            : `linear-gradient(to ${position === "right" ? "left" : "right"}, ${shade} 0%, transparent 70%)`;
    // Phones: the text sits at the bottom of the image (the product is usually in the middle).
    const phoneScrim = `linear-gradient(to top, ${shade} 0%, ${shade} 22%, transparent 62%)`;
    const align =
        position === "center" ? "items-center text-center" : position === "right" ? "items-end text-right" : "items-start text-left";
    const imageOnly = slide.layout === "image";
    const link = slide.buttonLink;

    const picture = (
        <picture>
            {hasPhoneImage && (() => {
                const mobile = heroImage(slide.mobileImage, "100vw");
                return <source media="(max-width: 639px)" srcSet={mobile.srcSet ?? mobile.src} sizes={mobile.sizes} />;
            })()}
            <img
                {...heroImage(slide.image, FULL_SIZES)}
                // Image-only slides: the image carries the message, so describe it (title as fallback).
                alt={imageOnly ? slide.alt || slide.title : slide.alt}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
            />
        </picture>
    );

    // Edge to edge: no page padding, no rounded corners.
    const phoneShape = hasPhoneImage ? "aspect-[4/5]" : imageOnly ? "aspect-[4/1]" : "aspect-[2/1]";
    const frame = `relative block w-full overflow-hidden ${phoneShape} sm:aspect-[4/1] sm:max-h-[480px]`;

    if (imageOnly) {
        return (
            <>
                {/* Page heading for search engines and screen readers; the visible text is in the image. */}
                {slide.title && <Heading className="sr-only">{slide.title}</Heading>}
                {link ? (
                    <Link href={link} className={`${frame} focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white`}>
                        {picture}
                    </Link>
                ) : (
                    <div className={frame}>{picture}</div>
                )}
            </>
        );
    }

    return (
        <div className={frame}>
            {picture}
            <div aria-hidden="true" className="absolute inset-0 sm:hidden" style={{ background: phoneScrim }} />
            <div aria-hidden="true" className="absolute inset-0 max-sm:hidden" style={{ background: scrim }} />
            <div className={`absolute inset-0 mx-auto flex max-w-[1450px] flex-col justify-end px-5 pt-4 sm:justify-center sm:px-10 sm:py-6 lg:px-12 xl:px-16 ${controlsOver ? "pb-16 sm:pb-14 lg:pb-16" : "pb-6"} ${align}`}>
                <div className={`max-w-full sm:max-w-[60%] lg:max-w-[52%] ${dark ? "text-brand-navy" : "text-white"}`}>
                    {slide.eyebrow && (
                        <p className={`font-body text-[10px] font-semibold uppercase tracking-[0.24em] sm:text-xs ${dark ? "text-brand-navy/70" : "text-olympus"}`}>
                            {slide.eyebrow}
                        </p>
                    )}
                    {slide.title && (
                        <Heading className="mt-2 whitespace-pre-line font-heading text-[24px] font-semibold uppercase leading-[1.08] tracking-wide sm:mt-2 sm:text-3xl lg:text-4xl xl:mt-3 xl:text-[52px]">
                            {slide.title}
                        </Heading>
                    )}
                    {/* Paragraph: tablets and desktop only */}
                    {slide.text && (
                        <p className={`mt-2 hidden font-body text-base leading-relaxed xl:mt-3 xl:block ${dark ? "text-slate-700" : "text-pale-gray"}`}>{slide.text}</p>
                    )}
                    {(slide.buttonText || slide.note) && (
                        <div className={`mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 lg:mt-6 ${position === "center" ? "justify-center" : position === "right" ? "justify-end" : ""}`}>
                            {slide.buttonText && link && (
                                <Link
                                    href={link}
                                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-5 py-2.5 font-body text-sm font-semibold shadow-[0_10px_24px_rgba(0,0,0,0.25)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:min-h-11 sm:px-6 ${
                                        dark
                                            ? "bg-brand-navy text-white hover:bg-[#14284d] focus-visible:ring-brand-navy"
                                            : "bg-white text-brand-navy hover:bg-olympus focus-visible:ring-white focus-visible:ring-offset-brand-navy"
                                    }`}
                                >
                                    {slide.buttonText} <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            )}
                            {slide.note && <span className={`font-body text-xs sm:text-sm ${dark ? "text-slate-700" : "text-palladium"}`}>{slide.note}</span>}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
