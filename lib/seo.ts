/**
 * Shared SEO settings: site URL, target keywords, default share image and
 * a safe JSON-LD serializer. Used by app/layout.tsx, sitemap.ts, robots.ts,
 * the homepage, shop and product pages.
 */

export const SITE_URL = "https://www.alphamale.co.in";
export const SITE_NAME = "Alpha Male";

/** Logo (square artwork from BRAND_GUIDELINES.md), used as the default share image. */
export const SITE_LOGO =
    "https://alpha-male-mumbai.s3.ap-south-1.amazonaws.com/products/6af5afef82ff2dc6bab65f0b/7dea7f70-17ce-4059-ae58-1e7da21d2220.webp";

export const DEFAULT_TITLE = "Buy Condoms & Men's Sexual Wellness Products Online in India | Alpha Male";

export const DEFAULT_DESCRIPTION =
    "Shop condoms, lubricants, delay spray, oral strips and men's wellness products from Alpha Male. Genuine sexual wellness products, plain packaging and discreet delivery across India.";

/**
 * Search terms we want to be found for. Google ignores the keywords meta tag,
 * but Bing and others still read it; the same words are also used in titles,
 * descriptions and page copy, which is what actually ranks.
 */
export const SITE_KEYWORDS = [
    "condoms",
    "buy condoms online",
    "condoms online India",
    "ultra thin condoms",
    "wellness",
    "mens wellness",
    "men's wellness",
    "men's health",
    "sexual wellness",
    "sexual wellness products",
    "men's sexual wellness",
    "sexual health",
    "intimate wellness",
    "lubricant",
    "lube",
    "delay spray",
    "oral strips",
    "discreet delivery",
    "Alpha Male",
];

/**
 * Keyword-focused title / description per shop category slug. Unknown
 * categories fall back to a generic text built from the category name.
 * ("delay-spary" is the stored slug, sic.)
 */
export const CATEGORY_SEO: Record<string, { title: string; description: string; keywords: string[] }> = {
    condoms: {
        title: "Buy Condoms Online in India – Ultra Thin Condoms",
        description:
            "Buy Alpha Male condoms online: ultra thin condoms for safe, comfortable sex. Genuine products, plain packaging and discreet delivery across India.",
        keywords: ["condoms", "buy condoms online", "ultra thin condoms", "condoms online India", "sexual wellness"],
    },
    lube: {
        title: "Buy Lubricant (Lube) Online in India – Personal Lube",
        description:
            "Shop Alpha Male personal lubricant online. Smooth, body-safe lube for comfort and pleasure, delivered discreetly across India.",
        keywords: ["lube", "lubricant", "personal lubricant", "sexual wellness"],
    },
    "delay-spary": {
        title: "Delay Spray for Men – Buy Online in India",
        description:
            "Buy Alpha Male delay spray for men online. Last longer with confidence. Genuine men's sexual wellness product with discreet delivery across India.",
        keywords: ["delay spray", "delay spray for men", "last longer", "men's sexual wellness"],
    },
    "delay-spray": {
        title: "Delay Spray for Men – Buy Online in India",
        description:
            "Buy Alpha Male delay spray for men online. Last longer with confidence. Genuine men's sexual wellness product with discreet delivery across India.",
        keywords: ["delay spray", "delay spray for men", "last longer", "men's sexual wellness"],
    },
    "oral-strips": {
        title: "Oral Strips for Men – Men's Wellness Online in India",
        description:
            "Shop Alpha Male oral strips: fast-dissolving men's wellness strips, no water needed. Genuine products with discreet delivery across India.",
        keywords: ["oral strips", "men's wellness", "mens wellness", "men's health"],
    },
};

/** Absolute URL on the site for a path ("/shop" -> "https://www.alphamale.co.in/shop"). */
export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);

/**
 * JSON for a <script type="application/ld+json"> tag. "<" is escaped so text
 * from the database can't close the script tag (Next.js JSON-LD guide).
 */
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

/** Organization + WebSite (with site search) for every page. */
export const SITE_JSON_LD = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Organization",
            "@id": `${SITE_URL}/#organization`,
            name: SITE_NAME,
            url: SITE_URL,
            logo: SITE_LOGO,
            email: "info@alphamale.co.in",
            description: DEFAULT_DESCRIPTION,
        },
        {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: SITE_NAME,
            url: SITE_URL,
            inLanguage: "en-IN",
            publisher: { "@id": `${SITE_URL}/#organization` },
            potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?search={search_term_string}` },
                "query-input": "required name=search_term_string",
            },
        },
    ],
};
