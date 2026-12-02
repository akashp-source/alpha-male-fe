import type { MetadataRoute } from "next";

import { getBlogSitemap } from "@/lib/blog-api";
import { fetchProductCards } from "@/lib/product-api";
import { productHref } from "@/lib/productUrl";
import { absoluteUrl } from "@/lib/seo";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

/** Rebuilt at most once an hour (new products show up within the hour). */
export const revalidate = 3600;

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

type ProductLink = { _id: string; slug?: string | null; images?: string[]; updatedAt?: string };

/** Every active product, page by page. An error keeps what was read so far. */
async function getProducts(): Promise<ProductLink[]> {
    const products: ProductLink[] = [];
    try {
        for (let page = 1; page <= MAX_PAGES; page++) {
            const response = await fetchProductCards(API_URL, `page=${page}&limit=${PAGE_SIZE}`, { next: { revalidate } });
            if (!response.ok) break;
            const data = await response.json();
            const list: ProductLink[] = Array.isArray(data?.products) ? data.products : [];
            products.push(...list);
            const total = Number(data?.pagination?.total) || 0;
            if (list.length < PAGE_SIZE || products.length >= total) break;
        }
    } catch (error) {
        console.error("Sitemap products error:", error);
    }
    return products;
}

/** Active categories that have products. */
async function getCategorySlugs(): Promise<string[]> {
    try {
        const response = await fetch(`${API_URL}/categories`, { next: { revalidate } });
        if (!response.ok) return [];
        const data = await response.json();
        const list: { slug?: string; productCount?: number }[] = Array.isArray(data?.categories) ? data.categories : [];
        return list
            .filter((category) => typeof category.slug === "string" && category.slug && Number(category.productCount) > 0)
            .map((category) => category.slug as string);
    } catch (error) {
        console.error("Sitemap categories error:", error);
        return [];
    }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [products, categories, posts] = await Promise.all([getProducts(), getCategorySlugs(), getBlogSitemap()]);
    const now = new Date();

    const pages: MetadataRoute.Sitemap = [
        { url: absoluteUrl("/home"), lastModified: now, changeFrequency: "daily", priority: 1 },
        { url: absoluteUrl("/shop"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
        { url: absoluteUrl("/blog"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
        { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
        { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.4 },
        { url: absoluteUrl("/help"), changeFrequency: "monthly", priority: 0.4 },
        ...["privacy", "terms", "shipping", "returns", "cancellation", "it-policy"].map((policy) => ({
            url: absoluteUrl(`/policies/${policy}`),
            changeFrequency: "yearly" as const,
            priority: 0.2,
        })),
    ];

    const categoryPages: MetadataRoute.Sitemap = categories.map((slug) => ({
        url: absoluteUrl(`/shop?category=${encodeURIComponent(slug)}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
    }));

    const productPages: MetadataRoute.Sitemap = products
        .filter((product) => product?._id)
        .map((product) => ({
            url: absoluteUrl(productHref(product)),
            ...(product.updatedAt ? { lastModified: new Date(product.updatedAt) } : {}),
            changeFrequency: "weekly",
            priority: 0.8,
            ...(product.images?.[0] ? { images: [product.images[0]] } : {}),
        }));

    const blogPages: MetadataRoute.Sitemap = posts
        .filter((post) => post?.slug)
        .map((post) => ({
            url: absoluteUrl(`/blog/${encodeURIComponent(post.slug)}`),
            ...(post.updatedAt ? { lastModified: new Date(post.updatedAt) } : {}),
            changeFrequency: "monthly",
            priority: 0.6,
            ...(post.coverImage ? { images: [post.coverImage] } : {}),
        }));

    return [...pages, ...categoryPages, ...productPages, ...blogPages];
}
