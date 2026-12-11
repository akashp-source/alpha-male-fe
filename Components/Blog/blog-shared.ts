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
    | "note"
    | "pendulum_showcase"
    | "hero_dissolve";

export type BlogBlock = {
    id: string;
    type: BlogBlockType;
    enabled: boolean;
    order: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: Record<string, any>;
};

export const BLOG_THEME_VALUES = ["navy", "rose", "mist", "gold", "wine", "emerald", "teal", "orange"] as const;
export type BlogTheme = (typeof BLOG_THEME_VALUES)[number];

/**
 * Colour themes (admin dropdown order). Each matches a product page's look,
 * so an article about a product can use that product's colours.
 * `progress` = the reading-progress bar at the top of the article.
 */
export const BLOG_THEME_OPTIONS: { value: BlogTheme; label: string; progress: string }[] = [
    { value: "navy", label: "Navy (brand)", progress: "linear-gradient(90deg, #212e49, #b0b1b0)" },
    { value: "rose", label: "Rose / burgundy (BARE condoms)", progress: "linear-gradient(90deg, #4e1222, #f3a9ba)" },
    { value: "mist", label: "Mist blue (Bold)", progress: "linear-gradient(90deg, #26365a, #b9c6dc)" },
    { value: "gold", label: "Sand & gold (Boss)", progress: "linear-gradient(90deg, #4a3510, #e0c08a)" },
    { value: "wine", label: "Petal & wine (Legend)", progress: "linear-gradient(90deg, #4a1520, #eba3b0)" },
    { value: "emerald", label: "Mint & emerald (Icon)", progress: "linear-gradient(90deg, #123b26, #8fd1ab)" },
    { value: "teal", label: "Deep teal (Long Play)", progress: "linear-gradient(90deg, #0a3436, #7fd3cc)" },
    { value: "orange", label: "Cream & orange", progress: "linear-gradient(90deg, #5a2408, #f4a261)" },
];

/** A stored theme, or navy for anything unknown. */
export const blogTheme = (value: unknown): BlogTheme =>
    (BLOG_THEME_VALUES as readonly string[]).includes(String(value)) ? (value as BlogTheme) : "navy";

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
