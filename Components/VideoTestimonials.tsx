"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";
import { productHref } from "@/lib/productUrl";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

type VideoTestimonial = {
    _id: string;
    type: string | null;
    url: string;
    title: string | null;
    product: { _id: string; name: string; slug?: string; image?: string | null };
};

type Source =
    | { kind: "youtube"; id: string }
    | { kind: "vimeo"; id: string }
    | { kind: "file"; src: string };

/** YouTube / Vimeo link or a direct video file (e.g. an S3 .mp4). */
function videoSource(url: string): Source {
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return { kind: "youtube", id: yt[1] };
    const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeo) return { kind: "vimeo", id: vimeo[1] };
    return { kind: "file", src: url };
}

function playerSrc(source: Source) {
    if (source.kind === "youtube") return `https://www.youtube.com/embed/${source.id}?autoplay=1&rel=0&playsinline=1`;
    if (source.kind === "vimeo") return `https://player.vimeo.com/video/${source.id}?autoplay=1`;
    return source.src;
}

interface VideoTestimonialsProps {
    /** Product page: only this product's videos. Homepage: leave out for all products. */
    productId?: string;
    /** Show the product name under each video (useful on the homepage). */
    showProduct?: boolean;
}

/**
 * "Video testimonials": a sliding row of portrait video cards from
 * GET /ratings/videos (homepage) or /ratings/videos/product/:id (product page).
 * Clicking a card plays it with sound in a pop-up. Renders nothing when there
 * are no videos or the request fails.
 */
export default function VideoTestimonials({ productId, showProduct = false }: VideoTestimonialsProps) {
    const [videos, setVideos] = useState<VideoTestimonial[]>([]);
    const [open, setOpen] = useState<VideoTestimonial | null>(null);
    const trackRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const controller = new AbortController();
        const path = productId ? `/ratings/videos/product/${encodeURIComponent(productId)}` : "/ratings/videos";
        fetch(`${API_URL}${path}?limit=12`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`API Error: ${res.status}`))))
            .then((data) => setVideos(Array.isArray(data?.testimonials) ? data.testimonials : []))
            .catch((error) => {
                if (error?.name !== "AbortError") console.error("Video testimonials error:", error);
            });
        return () => controller.abort();
    }, [productId]);

    const close = useCallback(() => setOpen(null), []);

    if (!videos.length) return null;

    const scroll = (direction: 1 | -1) => {
        const track = trackRef.current;
        if (!track) return;
        track.scrollBy({ left: direction * Math.max(track.clientWidth * 0.8, 240), behavior: "smooth" });
    };

    return (
        <section aria-label="Video testimonials" className="w-full bg-white py-12 sm:py-16">
            <div className="pdp-container">
                <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
                    <div>
                        <p className="font-body text-[10px] font-semibold uppercase tracking-[0.3em] text-brand-navy-muted sm:text-xs">
                            Video testimonials
                        </p>
                        <h2 className="mt-2 font-heading text-2xl leading-tight text-brand-navy sm:text-4xl">
                            Hear it from our customers
                        </h2>
                    </div>
                    {videos.length > 1 && (
                        <div className="hidden shrink-0 gap-2 sm:flex">
                            <button type="button" onClick={() => scroll(-1)} aria-label="Previous videos" className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-navy/30 text-brand-navy transition hover:bg-brand-navy hover:text-white">
                                <ChevronLeft size={18} aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => scroll(1)} aria-label="Next videos" className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-navy/30 text-brand-navy transition hover:bg-brand-navy hover:text-white">
                                <ChevronRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                    )}
                </div>

                <div
                    ref={trackRef}
                    className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:gap-4 sm:px-0 [&::-webkit-scrollbar]:hidden"
                >
                    {videos.map((video) => (
                        <VideoCard key={video._id} video={video} showProduct={showProduct} onPlay={() => setOpen(video)} />
                    ))}
                </div>
            </div>

            {open && <VideoModal video={open} onClose={close} />}
        </section>
    );
}

function VideoCard({ video, showProduct, onPlay }: { video: VideoTestimonial; showProduct: boolean; onPlay: () => void }) {
    const source = videoSource(video.url);
    const label = video.title || `Video review of ${video.product.name}`;

    return (
        <article className="w-[62vw] max-w-[260px] shrink-0 snap-start sm:w-[230px]">
            <button
                type="button"
                onClick={onPlay}
                aria-label={`Play: ${label}`}
                className="group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-brand-navy text-left shadow-sm ring-1 ring-olympus transition-shadow hover:shadow-lg"
            >
                {source.kind === "youtube" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={`https://i.ytimg.com/vi/${source.id}/hqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                ) : source.kind === "file" ? (
                    // First frame as the cover; muted preview plays on hover.
                    <video
                        src={`${source.src}#t=0.1`}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        aria-hidden="true"
                        onMouseEnter={(e) => void e.currentTarget.play().catch(() => undefined)}
                        onMouseLeave={(e) => e.currentTarget.pause()}
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                ) : null}

                {/* Fade so the text reads */}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/20 to-transparent" />

                <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-brand-navy shadow-lg transition-transform group-hover:scale-110">
                    <Play size={22} className="ml-0.5" fill="currentColor" />
                </span>

                {video.title && (
                    <span className="absolute inset-x-0 bottom-0 p-3 font-body text-sm font-semibold leading-snug text-white sm:p-4">
                        {video.title}
                    </span>
                )}
            </button>

            {showProduct && (
                <Link href={productHref(video.product)} className="mt-3 flex items-center gap-2.5 rounded-xl p-1 transition hover:bg-pale-gray">
                    {video.product.image && (
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-pale-gray">
                            <Image
                                src={video.product.image}
                                alt=""
                                fill
                                sizes="40px"
                                unoptimized={!canOptimizeImage(video.product.image)}
                                className="object-contain"
                            />
                        </span>
                    )}
                    <span className="min-w-0 truncate font-body text-xs font-semibold text-brand-navy sm:text-sm">{video.product.name}</span>
                </Link>
            )}
        </article>
    );
}

function VideoModal({ video, onClose }: { video: VideoTestimonial; onClose: () => void }) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const source = videoSource(video.url);
    const label = video.title || `Video review of ${video.product.name}`;

    // Esc closes; page doesn't scroll behind the pop-up.
    useEffect(() => {
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = overflow;
            window.removeEventListener("keydown", onKey);
        };
    }, [onClose]);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={onClose}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-navy/90 p-4 backdrop-blur-sm"
        >
            <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close video"
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-lg"
            >
                <X size={20} aria-hidden="true" />
            </button>
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative aspect-[9/16] h-[min(85vh,760px)] max-w-full overflow-hidden rounded-2xl bg-black shadow-2xl"
            >
                {source.kind === "file" ? (
                    <video src={source.src} controls autoPlay playsInline className="absolute inset-0 h-full w-full object-contain" />
                ) : (
                    <iframe
                        src={playerSrc(source)}
                        title={label}
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full border-0"
                    />
                )}
            </div>
        </div>
    );
}
