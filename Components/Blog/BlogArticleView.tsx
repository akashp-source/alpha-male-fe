"use client";

import Link from "next/link";

import BlogRenderer, { type BlogBlock, type BlogProduct, type BlogTheme } from "@/Components/Blog/BlogRenderer";
import ProductStoryBanners from "@/Components/Product/ProductStoryBanners";

type Props = {
    post: {
        title: string;
        category: string;
        authorName?: string;
        publishedAt?: string | null;
        readMinutes?: number;
        estimatedMinutes?: number;
        theme?: BlogTheme;
        blocks: BlogBlock[];
    };
    products: BlogProduct[];
};

/** Client wrapper: the renderer has interactive blocks (flip cards, share, wallet). */
export default function BlogArticleView({ post, products }: Props) {
    return (
        <BlogRenderer
            post={post}
            products={products}
            LinkComponent={Link}
            renderStoryBanners={(product) => (
                <ProductStoryBanners
                    header={product.storyHeader}
                    banners={product.storyBanners}
                    pageTheme={product.pageTheme}
                    pageAccent={product.pageAccent}
                />
            )}
        />
    );
}
