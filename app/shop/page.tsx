import type { Metadata } from "next";

import { productFetchOptions } from "@/lib/product-cache";
import { CATEGORY_SEO, SITE_LOGO } from "@/lib/seo";
import ShopPageClient from "./ShopPageClient";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** Category name from GET /categories (cached like other product data), or "". */
async function categoryName(slug: string) {
    try {
        const response = await fetch(`${API_URL}/categories`, productFetchOptions);
        if (!response.ok) return "";
        const data = await response.json();
        const list: { slug?: string; name?: string }[] = Array.isArray(data?.categories) ? data.categories : [];
        return list.find((category) => category.slug === slug)?.name?.trim() ?? "";
    } catch {
        return "";
    }
}

/**
 * Title / description per shop view, so /shop?category=condoms ranks for
 * "condoms" instead of sharing one "Shop All Products" title:
 *  - ?category=<slug>  own title, description and canonical
 *  - ?bestSellers=1    best sellers
 *  - ?search=...       not indexed (thin duplicate of /shop)
 */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
    const params = await searchParams;
    const rawCategory = first(params.category).trim().toLowerCase();
    const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawCategory) && rawCategory.length <= 100 ? rawCategory : "";
    const search = first(params.search).trim();

    if (search) {
        return {
            title: `Search results for “${search.slice(0, 60)}”`,
            robots: { index: false, follow: true },
            alternates: { canonical: "/shop" },
        };
    }

    if (first(params.bestSellers) === "1") {
        return {
            title: "Best Sellers – Top Condoms & Men's Wellness Products",
            description:
                "Shop Alpha Male best sellers: our most-loved condoms and men's sexual wellness products. Genuine products and discreet delivery across India.",
            alternates: { canonical: "/shop?bestSellers=1" },
        };
    }

    if (slug) {
        const known = CATEGORY_SEO[slug];
        const name = known ? "" : await categoryName(slug);
        // Unknown slug with no matching category: fall back to the shop page.
        if (known || name) {
            const title = known?.title ?? `Buy ${name} Online in India`;
            const description =
                known?.description ??
                `Shop Alpha Male ${name.toLowerCase()} online. Genuine men's sexual wellness products with plain packaging and discreet delivery across India.`;
            const url = `/shop?category=${encodeURIComponent(slug)}`;
            return {
                title,
                description,
                keywords: known?.keywords ?? [name, "sexual wellness", "men's wellness"],
                alternates: { canonical: url },
                openGraph: {
                    siteName: "Alpha Male",
                    locale: "en_IN",
                    type: "website",
                    url,
                    title,
                    description,
                    images: [{ url: SITE_LOGO, alt: "Alpha Male" }],
                },
            };
        }
    }

    return {
        title: "Shop Condoms, Lube & Men's Sexual Wellness Products",
        description:
            "Browse the full Alpha Male range: condoms, lubricants, delay spray, oral strips and men's wellness products. Genuine products, plain packaging and discreet delivery across India.",
        alternates: { canonical: "/shop" },
    };
}

export default function ShopPage() {
    return <ShopPageClient />;
}
