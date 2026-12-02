/**
 * Blog types and small helpers shared by server and client code (kept out of
 * BlogRenderer.tsx because a "use client" file's functions can't run on the
 * server). Same file in alpha-male-fe and alphamale-admin-fe: keep identical.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type BlogBlockType =
    | "hero"
    | "feature_cards"
    | "intro"
    | "rich_text"
    | "highlight"
    | "steps"
    | "quote"
    | "myth_fact"
    | "gallery"
    | "image"
    | "video"
    | "products"
    | "story_banners"
    | "faq"
    | "note";

export type BlogBlock = {
    id: string;
    type: BlogBlockType;
    enabled: boolean;
    order: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: Record<string, any>;
};

export type BlogTheme = "navy" | "rose";

export type BlogProduct = {
    _id: string;
    name: string;
    slug?: string;
    price?: number;
    compareAtPrice?: number | null;
    images?: string[];
    isActive?: boolean;
    // Story banner data (rendered by the storefront's own component).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
};

export type BlogPostView = {
    title: string;
    category: string;
    authorName?: string;
    publishedAt?: string | null;
    readMinutes?: number;
    estimatedMinutes?: number;
    theme?: BlogTheme;
    blocks: BlogBlock[];
};

export const BLOG_CATEGORIES: { value: string; label: string }[] = [
    { value: "wellness", label: "Wellness" },
    { value: "sexual-health", label: "Sexual Health" },
    { value: "products", label: "Products" },
    { value: "lifestyle", label: "Lifestyle" },
    { value: "delivery-orders", label: "Delivery & Orders" },
];

export const categoryLabel = (value: string) => BLOG_CATEGORIES.find((c) => c.value === value)?.label ?? value;

export const formatBlogDate = (value?: string | null) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export const readTime = (post: { readMinutes?: number; estimatedMinutes?: number }) =>
    `${post.readMinutes || post.estimatedMinutes || 1} min read`;
