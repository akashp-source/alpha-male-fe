"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Lock, Package, ReceiptText } from "lucide-react";

/**
 * Video of Alpha Male boxes being packed (MP4/H.264, square, silent, loops).
 * A real video, not an animated WebP: phones decode it in hardware, so it
 * plays smoothly. To change it, replace this file in public/images/box/.
 */
const BOX_VIDEO = {
    src: "/images/box/alpha-male-box-packing.mp4",
    label: "Alpha Male orders packed in plain, sealed boxes",
};

const POINTS = [
    { icon: Package, text: "No product name on the box" },
    { icon: ReceiptText, text: "Discreet billing" },
    { icon: Lock, text: "Sealed, branded packaging" },
];

/** Each line rises in after the previous one (globals.css .promise-rise). */
const delay = (step: number) => ({ animationDelay: `${step * 110}ms` });

interface DeliveryBannerProps {
    /** Homepage shows "Shop now" (to /shop); the product page doesn't. */
    showShopButton?: boolean;
}

/**
 * "Our promise · Discreet delivery" on a mist-blue background: text and the
 * box animation side by side (stacked on phones), then a delivery truck that
 * drives in, gets a parcel and speeds off. Everything starts once the banner
 * scrolls into view (data-shown; animations in globals.css).
 */
export default function DeliveryBanner({ showShopButton = false }: DeliveryBannerProps) {
    const [shown, setShown] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);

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
            { threshold: 0.25 },
        );
        observer.observe(section);
        return () => observer.disconnect();
    }, []);

    return (
        <section
            ref={sectionRef}
            data-shown={shown ? "true" : "false"}
            aria-label="Discreet delivery"
            className="promise-banner relative w-full overflow-hidden bg-mist bg-[radial-gradient(ellipse_at_70%_40%,var(--color-mist-light),var(--color-mist)_70%)] text-brand-navy"
        >
            <div className="pdp-container">
                <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 pt-7 lg:flex-row lg:justify-center lg:gap-14 lg:pt-8">
                    <div className="w-full max-w-md">
                        <div className="promise-rise" style={delay(0)}>
                            <Image src="/images/logo2.webp" alt="Alpha Male" width={52} height={52} className="h-10 w-10 object-contain sm:h-11 sm:w-11" />
                        </div>

                        <p className="promise-rise mt-2 font-body text-[10px] font-semibold uppercase tracking-[0.3em] text-accent-gold-deep sm:text-xs" style={delay(1)}>
                            Our promise
                        </p>
                        <h2 className="promise-rise mt-1.5 font-heading text-3xl leading-[1.05] text-brand-navy sm:text-4xl" style={delay(2)}>
                            Discreet
                            <br />
                            Delivery
                        </h2>
                        <span aria-hidden="true" className="promise-rise mt-3 block h-px w-12 bg-accent-gold-deep/70" style={delay(3)} />

                        <ul className="mt-3 space-y-2">
                            {POINTS.map(({ icon: Icon, text }, index) => {
                                const start = 450 + index * 180;
                                return (
                                    <li
                                        key={text}
                                        className="promise-point flex w-fit items-center gap-3 rounded-xl bg-white/60 py-2 pl-2 pr-4 shadow-[0_6px_18px_rgba(33,46,73,0.08)] ring-1 ring-brand-navy/10"
                                        style={{ animationDelay: `${start}ms` }}
                                    >
                                        <span
                                            className="promise-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-navy text-white"
                                            // pop-in after the row arrives, then the glow takes turns
                                            style={{ animationDelay: `${start + 250}ms, ${1600 + index * 1200}ms` }}
                                        >
                                            <Icon size={15} aria-hidden="true" />
                                        </span>
                                        <span className="font-body text-sm font-medium text-brand-navy/90">{text}</span>
                                    </li>
                                );
                            })}
                        </ul>

                        {showShopButton && (
                            <div className="promise-rise" style={delay(8)}>
                                <Link
                                    href="/shop"
                                    className="group mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-navy px-7 font-body text-xs font-bold uppercase tracking-[0.3em] text-white shadow-lg transition hover:bg-brand-navy/90"
                                >
                                    Shop now
                                    <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                                </Link>
                            </div>
                        )}
                    </div>

                    <div className="promise-rise w-full max-w-[240px] sm:max-w-[280px] lg:max-w-[320px]" style={delay(2)}>
                        <BoxVideo />
                    </div>
                </div>

                <DeliveryTruck />
            </div>
        </section>
    );
}

/**
 * The packing video. Loads only when the banner is near the screen (saves
 * ~0.8 MB on pages where nobody scrolls that far), plays while visible and
 * pauses when scrolled away. With "reduce motion" on it doesn't autoplay.
 */
function BoxVideo() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [load, setLoad] = useState(false);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // Start downloading a little before it scrolls into view.
        const loader = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setLoad(true);
                    loader.disconnect();
                }
            },
            { rootMargin: "400px 0px" },
        );
        // Play only while on screen.
        const player = new IntersectionObserver(([entry]) => {
            if (reduceMotion) return;
            if (entry.isIntersecting) void video.play().catch(() => {});
            else video.pause();
        });
        loader.observe(video);
        player.observe(video);
        return () => {
            loader.disconnect();
            player.disconnect();
        };
    }, []);

    return (
        <div className="aspect-square w-full overflow-hidden rounded-3xl bg-mist-light shadow-[0_20px_50px_rgba(33,46,73,0.18)] ring-1 ring-white/70">
            <video
                ref={videoRef}
                src={load ? BOX_VIDEO.src : undefined}
                aria-label={BOX_VIDEO.label}
                muted
                loop
                playsInline
                preload="auto"
                // Picked up by the "play while visible" observer once loaded.
                onLoadedData={(event) => {
                    const video = event.currentTarget;
                    const visible = video.getBoundingClientRect().top < window.innerHeight && video.getBoundingClientRect().bottom > 0;
                    if (visible && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) void video.play().catch(() => {});
                }}
                className="h-full w-full object-cover"
            />
        </div>
    );
}

/** Light lion logo (reads on the navy truck). */
const TRUCK_LOGO =
    "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/7dea7f70-17ce-4059-ae58-1e7da21d2220.webp";

/** HTML/CSS truck on a road: drives in, a parcel drops in, speeds off (decorative). */
function DeliveryTruck() {
    return (
        <div aria-hidden="true" className="relative mx-auto h-[118px] max-w-5xl overflow-hidden">
            {/* Road */}
            <div className="absolute inset-x-0 bottom-[10px] h-[2px] rounded-full bg-brand-navy/20" />
            <div className="absolute inset-x-0 bottom-[4px] h-[2px] bg-[repeating-linear-gradient(90deg,rgb(33_46_73/0.25)_0_18px,transparent_18px_36px)]" />

            {/* Parcel: drops onto the truck where it stops */}
            <div className="truck-parcel absolute bottom-[88px] left-[calc(50%-39px)] h-[24px] w-[28px] rounded-[3px] bg-[#c9a477] shadow-sm">
                <span className="absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 bg-brand-navy/80" />
            </div>

            <div className="truck-run absolute inset-x-0 bottom-[12px]">
                <div className="truck-body relative h-[76px] w-[150px] origin-bottom">
                    {/* Speed lines when it leaves */}
                    <div className="truck-speed absolute -left-[58px] bottom-[26px] origin-right space-y-[7px]">
                        <span className="ml-auto block h-[3px] w-[46px] rounded-full bg-brand-navy/35" />
                        <span className="ml-auto block h-[3px] w-[30px] rounded-full bg-brand-navy/25" />
                        <span className="ml-auto block h-[3px] w-[40px] rounded-full bg-brand-navy/30" />
                    </div>

                    {/* Cargo box */}
                    <div className="absolute bottom-[16px] left-0 flex h-[56px] w-[100px] flex-col items-center justify-center gap-[2px] rounded-md bg-brand-navy pb-[4px] shadow-[inset_0_-6px_0_rgba(0,0,0,0.15)]">
                        {/* White lion logo (same as the old navy banner) */}
                        <Image src={TRUCK_LOGO} alt="" width={48} height={48} className="h-[24px] w-[24px] object-contain" />
                        <span className="font-heading text-[8px] leading-none tracking-[0.18em] text-white">ALPHA MALE</span>
                    </div>
                    {/* Cab */}
                    <div className="absolute bottom-[16px] left-[102px] h-[40px] w-[44px] rounded-tl-[4px] rounded-tr-[16px] rounded-br-[4px] bg-[#2d3d60]">
                        <span className="absolute right-[6px] top-[6px] h-[14px] w-[20px] rounded-tr-[9px] rounded-tl-[2px] bg-mist-light/90" />
                        <span className="absolute bottom-[6px] right-[-2px] h-[5px] w-[5px] rounded-full bg-accent-amber shadow-[0_0_8px_2px_rgba(240,198,91,0.7)]" />
                    </div>
                    {/* Chassis */}
                    <div className="absolute bottom-[12px] left-[2px] h-[5px] w-[144px] rounded-full bg-[#141c2e]" />
                    {/* Wheels */}
                    {[16, 112].map((left) => (
                        <div key={left} className="truck-wheel absolute bottom-0 h-[24px] w-[24px] rounded-full border-[5px] border-[#141c2e] bg-[#b9c6dc]" style={{ left }}>
                            <span className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-[#141c2e]" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
