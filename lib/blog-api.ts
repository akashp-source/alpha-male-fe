import { cache } from "react";

import type { BlogBlock, BlogProduct, BlogTheme } from "@/Components/Blog/blog-shared";
import { productFetchOptions } from "@/lib/product-cache";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

/** Card fields returned by GET /blog (no article content). */
export type BlogCard = {
    _id: string;
    title: string;
    slug: string;
    excerpt?: string;
    category: string;
    coverImage?: string;
    authorName?: string;
    readMinutes?: number;
    estimatedMinutes?: number;
    publishedAt?: string | null;
    featured?: boolean;
    theme?: BlogTheme;
};

export type BlogListResponse = {
    posts: BlogCard[];
    featured: BlogCard | null;
    pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type BlogArticle = BlogCard & {
    tags?: string[];
    seo?: { title?: string; description?: string; keywords?: string; ogImage?: string };
    blocks: BlogBlock[];
    products: BlogProduct[];
    related: BlogCard[];
    updatedAt?: string;
};

/*
 * Blog responses use the product cache: the backend refreshes the "products"
 * tag whenever an article is saved, and product data inside articles (price,
 * story banners) changes with products anyway.
 */

export async function getBlogList(params: { page?: number; category?: string; search?: string; limit?: number }): Promise<BlogListResponse> {
    const query = new URLSearchParams();
    if (params.page && params.page > 1) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.category) query.set("category", params.category);
    if (params.search) query.set("search", params.search);
    const empty: BlogListResponse = { posts: [], featured: null, pagination: { page: 1, limit: 9, total: 0, totalPages: 0 } };
    try {
        const response = await fetch(`${API_URL}/blog?${query.toString()}`, productFetchOptions);
        if (!response.ok) return empty;
        const data = await response.json();
        return {
            posts: Array.isArray(data?.posts) ? data.posts : [],
            featured: data?.featured ?? null,
            pagination: data?.pagination ?? empty.pagination,
        };
    } catch (error) {
        console.error("Blog list error:", error);
        return empty;
    }
}

/** Published article by slug, or null. Shared by generateMetadata and the page. */
export const getBlogArticle = cache(async function getBlogArticle(slug: string): Promise<BlogArticle | null> {
    const response = await fetch(`${API_URL}/blog/slug/${encodeURIComponent(slug)}`, productFetchOptions);
    if (response.status === 404 || response.status === 400) return null;
    if (!response.ok) throw new Error(`Failed to load article (${response.status})`);
    return response.json();
});

/** Slugs for the sitemap; an error returns none. */
export async function getBlogSitemap(): Promise<{ slug: string; updatedAt?: string; coverImage?: string }[]> {
    try {
        const response = await fetch(`${API_URL}/blog/sitemap`, { next: { revalidate: 3600 } });
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data?.posts) ? data.posts : [];
    } catch (error) {
        console.error("Sitemap blog error:", error);
        return [];
    }
}
