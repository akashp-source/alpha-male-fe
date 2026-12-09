"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BadgeCheck, GraduationCap } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

/* ──────────────────────────────────────────────────────────────────────────
   EDIT HERE: the experts shown on the homepage.

   - image: paste the photo URL (S3 link, e.g. https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/...)
            or a file in /public (e.g. "/images/experts/dr-sharma.webp").
            Best size: portrait, about 600 × 750 px.
   - Only real people who agreed to appear, with true details.
   - An expert is shown only when BOTH name and image are filled in.
     While no expert is filled in, the whole section stays hidden.
   ────────────────────────────────────────────────────────────────────────── */
const EXPERTS: Expert[] = [
    {
        name: "Dr. Prerana Mishra", // e.g. "Dr. Full Name, MBBS, MD"
        role: "Chief Medical Officer", // e.g. "Chief Medical Advisor"
        bio: "Triple board-certified Obesity Medicine, Facial Plastic and Reconstructive Surgeon, and Otolaryngologist", // e.g. "Consultant Urologist with 15 years of practice"
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/21de2fe3-49bf-4ba4-8ad5-91d3bed96d97.webp", // ← paste photo URL here
        credentials: [], // e.g. ["AIIMS New Delhi", "Urological Society of India"]
    },
    {
        name: "Dr. Aman Verma",
        role: "Senior Director, Clinical Strategy",
        bio: "Board-certified Internal Medicine Physician",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/4524fe23-5da0-481a-89b5-8ea89f70afaa.webp", // ← paste photo URL here
        credentials: [],
    },
    {
        name: "Dr.Tarun Kumar",
        role: "Director, Clinical Strategy",
        bio: "General Surgeon and Clinical Pathologist trainee",
        image: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/cc0102a3-fec1-4c0d-9ee0-52e9dae581cd.webp", // ← paste photo URL here
        credentials: [],
    },
];

// Left column text. Keep every line true for your team.
const TITLE = "Backed by qualified medical experts";
const INTRO =
    "Our doctors and advisors review our products, safety information and guidance, so every Alpha Male product reaches you with care.";
const HIGHLIGHTS: { title: string; text: string }[] = [
    { title: "Qualified doctors", text: "Registered medical practitioners" },
    { title: "Product review", text: "Formulas and safety information checked" },
    { title: "Safe-use guidance", text: "Clear advice on who should and shouldn't use" },
];
/* ────────────────────────────────────────────────────────────────────────── */

type Expert = {
    name: string;
    role: string;
    bio: string;
    image: string;
    credentials: string[];
};

/**
 * Homepage "experts" section: intro + highlights on the left, a scrollable
 * row of expert cards on the right (arrows on desktop, swipe on mobile).
 */
export default function ExpertsSection() {
    const trackRef = useRef<HTMLUListElement>(null);
    const experts = EXPERTS.filter((expert) => expert.name.trim() && expert.image.trim());

    if (!experts.length) return null;

    const scroll = (direction: 1 | -1) => {
        const track = trackRef.current;
        if (!track) return;
        const card = track.querySelector("li");
        const step = card ? card.getBoundingClientRect().width + 24 : track.clientWidth * 0.8;
        track.scrollBy({ left: step * direction, behavior: "smooth" });
    };

    return (
        <section aria-labelledby="experts-title" className="w-full overflow-hidden bg-white py-14 text-brand-navy sm:py-20">
            <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-12">

                {/* Left: intro */}
                <div className="lg:py-4">
                    <BadgeCheck size={36} strokeWidth={1.5} aria-hidden="true" />
                    <h2 id="experts-title" className="mt-4 font-heading text-3xl leading-tight sm:text-4xl">
                        {TITLE}
                    </h2>
                    <p className="mt-5 font-body text-sm leading-relaxed text-brand-navy-muted sm:text-base">{INTRO}</p>

                    <ul className="mt-7 space-y-4">
                        {HIGHLIGHTS.map((item) => (
                            <li key={item.title} className="flex gap-2.5">
                                <BadgeCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                                <span className="font-body text-sm">
                                    <span className="block font-semibold">{item.title}</span>
                                    <span className="text-brand-navy-muted">{item.text}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Right: expert cards */}
                <div className="min-w-0">
                    <ul
                        ref={trackRef}
                        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0"
                    >
                        {/* Whole cards only: 1 + a peek on mobile, 2 on tablet, 3 on desktop (gap-6 = 1.5rem). */}
                        {experts.map((expert) => (
                            <li key={expert.name} className="w-[72vw] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]">
                                <div className="relative aspect-[4/5] overflow-hidden bg-pale-gray">
                                    <Image
                                        src={expert.image}
                                        alt={expert.name}
                                        fill
                                        sizes="(max-width: 639px) 72vw, (max-width: 1023px) 45vw, 300px"
                                        unoptimized={!canOptimizeImage(expert.image)}
                                        className="object-cover"
                                    />
                                </div>

                                <h3 className="mt-4 flex items-center gap-1.5 font-body text-base">
                                    {expert.name}
                                    <BadgeCheck size={15} className="shrink-0" aria-label="Verified" />
                                </h3>
                                {expert.role && <p className="font-body text-sm font-medium">{expert.role}</p>}
                                {expert.bio && (
                                    <p className="mt-3 font-body text-sm leading-relaxed text-brand-navy-muted">{expert.bio}</p>
                                )}

                                {expert.credentials.length > 0 && (
                                    <ul className="mt-4 space-y-2">
                                        {expert.credentials.map((credential) => (
                                            <li key={credential} className="flex items-start gap-2 font-body text-sm">
                                                <GraduationCap size={18} strokeWidth={1.5} className="mt-px shrink-0 text-brand-navy-muted" aria-hidden="true" />
                                                {credential}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>

                    {/* Arrows (only useful when the cards overflow) */}
                    {experts.length > 1 && (
                        <div className={`mt-6 flex justify-end gap-2 ${experts.length <= 3 ? "lg:hidden" : ""}`}>
                            <button
                                type="button"
                                onClick={() => scroll(-1)}
                                aria-label="Previous expert"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-olympus transition hover:border-brand-navy"
                            >
                                <ArrowLeft size={16} aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => scroll(1)}
                                aria-label="Next expert"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-olympus transition hover:border-brand-navy"
                            >
                                <ArrowRight size={16} aria-hidden="true" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
