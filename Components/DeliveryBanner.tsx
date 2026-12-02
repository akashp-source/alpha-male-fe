"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Lock, Package, ReceiptText, ShieldCheck } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

/**
 * Photos that slide behind the banner. TO ADD MORE: add another
 * { src, alt, tag } line below (any number works). `tag` is the floating pill
 * on the photo. Best: 16:9 WebP (e.g. 1600×900), under ~200 KB, uploaded
 * through the admin Image library; paste its S3 link as `src`.
 */
const SLIDES = [
    {
        src: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/alpha-male-delivery-tape.webp",
        alt: "Alpha Male branded tape sealing a plain navy shipping box",
        tag: "Sealed with our branded tape",
    },
    {
        src: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/alpha-male-delivery-bags.webp",
        alt: "Two sealed Alpha Male branded delivery bags",
        tag: "Sealed in our branded pouch",
    },
];

const POINTS = [
    { icon: Package, text: "No product name on the box" },
    { icon: ReceiptText, text: "Discreet billing" },
    { icon: Lock, text: "Sealed, branded packaging" },
];

const SLIDE_MS = 5000;
const pad = (n: number) => String(n).padStart(2, "0");
/** Each line rises in after the previous one (globals.css .promise-rise). */
const delay = (step: number) => ({ animationDelay: `${step * 110}ms` });

interface DeliveryBannerProps {
    /** Homepage shows "Shop now" (to /shop); the product page doesn't. */
    showShopButton?: boolean;
}

/**
 * "Our promise · Discreet delivery": photos fill the banner and slide every
 * 5 seconds (arrows bottom right, counter + progress bars bottom left). The
 * text sits on the left over a navy fade and rises in line by line when the
 * banner scrolls into view. A pill floats on the photo.
 */
export default function DeliveryBanner({ showShopButton = false }: DeliveryBannerProps) {
    const [active, setActive] = useState(0);
    const [shown, setShown] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);
    const count = SLIDES.length;

    // Text rises in the first time the banner is on screen.
    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShown(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.3 },
        );
        observer.observe(section);
        return () => observer.disconnect();
    }, []);

    // Auto-advances; depending on `active` restarts the timer after a manual change.
    useEffect(() => {
        if (count < 2) return;
        const timer = window.setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_MS);
        return () => window.clearTimeout(timer);
    }, [active, count]);

    const go = (to: number) => setActive((to + count) % count);

    return (
        <section
            ref={sectionRef}
            data-shown={shown ? "true" : "false"}
            aria-roledescription="carousel"
            aria-label="Discreet delivery"
            className="promise-banner relative isolate w-full overflow-hidden bg-brand-navy text-white"
        >
            {/* Photos fill the whole banner */}
            <div className="absolute inset-0 -z-20">
                {SLIDES.map((slide, index) => (
                    <Image
                        key={slide.src}
                        src={slide.src}
                        alt={slide.alt}
                        fill
                        sizes="100vw"
                        unoptimized={!canOptimizeImage(slide.src)}
                        aria-hidden={index !== active}
                        className={`object-cover object-[70%_center] transition-[opacity,transform] duration-[1200ms] ease-in-out ${index === active ? "scale-100 opacity-100" : "opacity-0 motion-safe:scale-105"}`}
                    />
                ))}
            </div>
            {/* Navy fade so the text reads: from the left on desktop, from the bottom on phones */}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy via-brand-navy/85 to-brand-navy/30 lg:bg-gradient-to-r lg:from-brand-navy lg:via-brand-navy/80 lg:to-transparent" />

            {/* Floating pill on the photo (top right) */}
            <div className="pointer-events-none absolute right-4 top-4 z-10 sm:right-8 sm:top-8 lg:right-12 lg:top-12">
                <span className="promise-float inline-flex items-center gap-2 rounded-full bg-brand-navy/60 py-1.5 pl-1.5 pr-4 font-body text-[10px] font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] ring-1 ring-white/20 backdrop-blur-md sm:text-xs">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand-navy sm:h-7 sm:w-7">
                        <ShieldCheck size={14} aria-hidden="true" />
                    </span>
                    {SLIDES[active].tag}
                </span>
            </div>

            <div className="pdp-container flex min-h-[480px] flex-col justify-end pb-8 pt-20 sm:min-h-[520px] lg:min-h-[500px] lg:justify-center lg:py-14">
                <div className="max-w-md">
                    <div className="promise-rise" style={delay(0)}>
                        <Image
                            src="https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/7dea7f70-17ce-4059-ae58-1e7da21d2220.webp"
                            alt="Alpha Male"
                            width={150}
                            height={150}
                            className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                        />
                    </div>

                    <p className="promise-rise mt-3 font-body text-[10px] font-semibold uppercase tracking-[0.3em] text-accent-gold-light sm:text-xs" style={delay(1)}>
                        Our promise
                    </p>
                    <h2 className="promise-rise mt-2 font-heading text-4xl leading-[1.05] text-white sm:text-5xl" style={delay(2)}>
                        Discreet
                        <br />
                        Delivery
                    </h2>
                    <span aria-hidden="true" className="promise-rise mt-5 block h-px w-12 bg-accent-gold-light/80" style={delay(3)} />

                    <ul className="mt-5 space-y-2.5">
                        {POINTS.map(({ icon: Icon, text }, index) => (
                            <li key={text} className="promise-rise flex items-center gap-3" style={delay(4 + index)}>
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                                    <Icon size={15} aria-hidden="true" />
                                </span>
                                <span className="font-body text-sm font-medium text-white/90">{text}</span>
                            </li>
                        ))}
                    </ul>

                    {showShopButton && (
                        <div className="promise-rise" style={delay(4 + POINTS.length)}>
                            <Link
                                href="/shop"
                                className="group mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-7 font-body text-xs font-bold uppercase tracking-[0.3em] text-brand-navy shadow-lg transition hover:bg-olympus"
                            >
                                Shop now
                                <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                            </Link>
                        </div>
                    )}
                </div>

                {/* Counter + progress bars (left), arrows (right) */}
                {count > 1 && (
                    <div className="mt-8 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <p className="font-heading text-sm text-white" aria-live="polite">
                                {pad(active + 1)} <span className="text-xs text-white/50">/ {pad(count)}</span>
                            </p>
                            <div className="flex gap-1.5" role="group" aria-label="Choose photo">
                                {SLIDES.map((slide, index) => (
                                    <button
                                        key={slide.src}
                                        type="button"
                                        onClick={() => go(index)}
                                        aria-label={`Show photo ${index + 1} of ${count}`}
                                        aria-current={index === active}
                                        className="relative h-1 w-12 overflow-hidden rounded-full bg-white/25 sm:w-20"
                                    >
                                        <span
                                            // New key per change, so the bar fill restarts.
                                            key={index === active ? `on-${active}` : "off"}
                                            className={`absolute inset-y-0 left-0 rounded-full bg-white ${index === active ? "promise-progress" : index < active ? "w-full" : "w-0"}`}
                                            style={index === active ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 text-white transition hover:bg-white hover:text-brand-navy">
                                <ChevronLeft size={18} aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => go(active + 1)} aria-label="Next photo" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 text-white transition hover:bg-white hover:text-brand-navy">
                                <ChevronRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
