import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

/**
 * Category slugs (admin → Categories). "delay-spary" is the slug as saved in
 * the database; update it here if the category's slug is ever corrected.
 */
const CATEGORY = {
    oralStrips: "oral-strip",
    condoms: "condoms",
    lube: "lube",
    delaySpray: "delay-spary",
} as const;

/**
 * Card images. PLACEHOLDERS for now: replace each with the final image URL
 * (S3/CDN https://... or a /images/... path in /public). Top-row (big) cards
 * are 3:2 (about 1200 × 800), bottom-row cards 4:3 (about 1000 × 750); keep
 * the product in the middle, the bottom third sits under the title.
 */
const IMAGES = {
    performance: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/2225d0f8-0491-4c11-b2d7-d55e18d9fa32.webp",
    condomsLube: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/87bc251e-b044-4dd0-a66d-7c95fd614e61.webp",
    delaySprayCondoms: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/e8b88adc-71aa-45fe-83a9-e918ae90052a.webp",
    stripsCondoms: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/8a8977c9-95f4-4898-a4b7-fbeadf542548.webp",
    delaySprayLube: "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/686f5fc9-d869-4cf7-95cf-2c82bde98136.webp",
};

/**
 * Cards of "Explore the Alpha Male Range", in order: the first 2 are the big
 * top-row cards, the next 3 the smaller bottom row. Each opens the shop on
 * its categories: one category, or a combo (/shop?category=condoms,lube).
 */
const picks: { title: string; line: string; categories: string[]; image: string; alt: string }[] = [
    {
        title: "Performance, Unlocked",
        line: "Drive, stamina and energy in a single melt-in-mouth strip.",
        categories: [CATEGORY.oralStrips],
        image: IMAGES.performance,
        alt: "Alpha Male oral strips",
    },
    {
        title: "Last Longer",
        line: "Take your time. Delay spray and condoms for nights that don't rush.",
        categories: [CATEGORY.delaySpray, CATEGORY.condoms],
        image: IMAGES.delaySprayCondoms,
        alt: "Alpha Male delay spray and condoms",
    },
    {
        title: "Smooth Moves",
        line: "Ultra-thin feel meets silky glide. Better together.",
        categories: [CATEGORY.condoms, CATEGORY.lube],
        image: IMAGES.condomsLube,
        alt: "Alpha Male condoms and lube",
    },
    {
        title: "Bring Your A-Game",
        line: "Energy switched on, protection never off.",
        categories: [CATEGORY.oralStrips, CATEGORY.condoms],
        image: IMAGES.stripsCondoms,
        alt: "Alpha Male oral strips and condoms",
    },
    {
        title: "Slow & Smooth",
        line: "Hold on to the moment, let everything glide. Delay spray and lube, made for each other.",
        categories: [CATEGORY.delaySpray, CATEGORY.lube],
        image: IMAGES.delaySprayLube,
        alt: "Alpha Male delay spray and lube",
    },
];

export default function ProductPicks() {
    const cards = picks
        .filter((pick) => pick.image.trim())
        .map((pick) => ({ ...pick, href: `/shop?category=${pick.categories.map(encodeURIComponent).join(",")}` }));

    if (!cards.length) return null;

    return (
        <section aria-labelledby="product-picks" className="bg-pale-gray px-4 py-10 text-brand-navy sm:px-8 sm:py-16 lg:px-12">
            <div className="mx-auto max-w-7xl">
                <h2 id="product-picks" className="mb-5 text-2xl sm:mb-8 sm:text-4xl">Explore the Alpha Male Range</h2>
                <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-6">
                    {cards.map(({ title, line, href, image, alt }, index) => {
                        // Top row: 2 big cards; bottom row: 3 smaller ones (tablet: 2 per row, the 5th full width).
                        const wide = index < 2;
                        const lastAlone = index === cards.length - 1 && cards.length % 2 === 1;

                        return (
                            <li key={href} className={`${wide ? "lg:col-span-3" : "lg:col-span-2"} ${lastAlone ? "sm:col-span-2 lg:col-span-2" : ""}`}>
                                <Link
                                    href={href}
                                    className={`group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-olympus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy ${wide ? "lg:aspect-[3/2]" : ""} ${lastAlone ? "sm:aspect-[2/1] lg:aspect-[4/3]" : ""}`}
                                >
                                    <Image
                                        src={image}
                                        alt={alt}
                                        fill
                                        sizes={`(min-width: 1024px) ${wide ? "50vw" : "33vw"}, (min-width: 640px) 50vw, 100vw`}
                                        unoptimized={!canOptimizeImage(image)}
                                        className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 isolate flex items-end justify-between gap-3 p-4 text-white before:pointer-events-none before:absolute before:inset-x-0 before:-top-full before:bottom-0 before:-z-10 before:bg-linear-to-t before:from-brand-navy/95 before:via-brand-navy/75 before:via-60% before:to-transparent sm:p-5">
                                        <div className="min-w-0">
                                            <h3 className="text-base leading-tight sm:text-xl">{title}</h3>
                                            <p className="mt-1 max-w-md font-body text-xs leading-snug text-white/85 sm:text-sm">{line}</p>
                                        </div>
                                        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-white/70 transition-colors group-hover:bg-white group-hover:text-brand-navy" aria-hidden="true">
                                            <ArrowUpRight size={16} />
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
