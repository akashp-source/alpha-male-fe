import { BEST_SELLERS } from "@/lib/shop-listing";

/**
 * Main heading (H1) and intro text of the shop page, per category, so each
 * category page's heading matches its title (lib/seo.ts CATEGORY_SEO).
 * Keyed by category slug; both spellings of slugs that exist in the data
 * ("delay-spary", "oral-strip") and their correct forms are listed.
 */

type Heading = { heading: string; intro: string; /** Name inside a combined heading ("Condoms & Lube"). */ short: string };

const CONDOMS: Heading = {
    heading: "Condoms",
    short: "Condoms",
    intro: "Ultra-thin and extra-delay condoms, made for comfort and confidence. Genuine products, packed plain and delivered discreetly across India.",
};
const LUBE: Heading = {
    heading: "Personal Lubricant",
    short: "Lube",
    intro: "Smooth, body-safe lube for extra comfort and pleasure. Plain packaging and discreet delivery across India.",
};
const DELAY_SPRAY: Heading = {
    heading: "Delay Spray for Men",
    short: "Delay Spray",
    intro: "Stay in the moment longer with Alpha Male delay spray, made for men who want more control. Genuine product, delivered discreetly across India.",
};
const ORAL_STRIPS: Heading = {
    heading: "Oral Strips for Men",
    short: "Oral Strips",
    intro: "Fast-dissolving men's wellness strips for drive, stamina and energy, with no water needed. Discreet delivery across India.",
};
const WELLNESS: Heading = {
    heading: "Men's Wellness",
    short: "Wellness",
    intro: "Everyday wellness essentials for men, with plain packaging and discreet delivery across India.",
};

const HEADINGS: Record<string, Heading> = {
    condoms: CONDOMS,
    lube: LUBE,
    "delay-spary": DELAY_SPRAY,
    "delay-spray": DELAY_SPRAY,
    "oral-strip": ORAL_STRIPS,
    "oral-strips": ORAL_STRIPS,
    wellness: WELLNESS,
};

const ALL_PRODUCTS = {
    heading: "Shop All Products",
    intro: "Condoms, lube, delay spray and oral strips, delivered discreetly.",
};

const titleCase = (text: string) => text.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

/**
 * Heading + intro for the shop's current filter: "" (all products), the
 * Best sellers chip, one category slug, or a comma list ("condoms,lube").
 * `nameOf` gives a category's display name for slugs not listed above.
 */
export function shopHeading(category: string, nameOf: (slug: string) => string | undefined = () => undefined) {
    if (!category) return { ...ALL_PRODUCTS, label: "" };

    if (category === BEST_SELLERS) {
        return {
            heading: "Best Sellers",
            intro: "Our most-loved condoms, lube, delay spray and oral strips, chosen again and again. Discreet delivery across India.",
            label: "Best Sellers",
        };
    }

    const slugs = category.split(",").filter(Boolean);
    const named = (slug: string) => HEADINGS[slug] ?? { heading: nameOf(slug) || titleCase(slug), short: nameOf(slug) || titleCase(slug), intro: "" };

    if (slugs.length === 1) {
        const one = named(slugs[0]);
        return {
            heading: one.heading,
            intro: one.intro || `Shop Alpha Male ${one.heading.toLowerCase()} online. Genuine products with plain packaging and discreet delivery across India.`,
            label: one.short,
        };
    }

    const names = slugs.map((slug) => named(slug).short);
    const joined = names.length > 1 ? `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}` : names[0];
    return {
        heading: joined,
        intro: `${joined}, better together and all in one place. Genuine products, plain packaging and discreet delivery across India.`,
        label: joined,
    };
}
