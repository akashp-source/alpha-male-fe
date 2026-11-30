"use client";

import { useEffect, useState } from "react";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

export interface StoreCategory {
    _id: string;
    name: string;
    slug: string;
    productCount: number;
    /** Card heading (admin → Categories → Card title); "" = none. */
    title: string;
    /** Small square icon (admin → Categories → Icon image); "" = none. */
    iconImage: string;
    /** Other images, used when there is no icon; "" = none. */
    image: string;
    portraitImage: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Keeps only usable categories (id, name, slug, products) and fills missing fields. */
function toStoreCategories(value: unknown): StoreCategory[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((raw) => {
        if (!raw || typeof raw !== "object") return [];
        const item = raw as Record<string, unknown>;
        const id = text(item._id) || (item._id ? String(item._id) : "");
        const name = text(item.name);
        const slug = text(item.slug);
        const productCount = Number(item.productCount);
        if (!id || !name || !slug || !Number.isFinite(productCount) || productCount <= 0) return [];
        return [{
            _id: id,
            name,
            slug,
            productCount: Math.floor(productCount),
            title: text(item.title),
            iconImage: text(item.iconImage),
            image: text(item.image),
            portraitImage: text(item.portraitImage),
        }];
    });
}

/**
 * Categories for storefront filters, from GET /categories (active only).
 * Hides categories with no active products. `slug` is the value products are
 * filtered by (GET /product?category=<slug>).
 */
export function useStoreCategories() {
    return useStoreCategoryData().categories;
}

/** Icons of the /shop "All products" and "Best sellers" chips ("" = default icon). */
export interface ShopIcons {
    allProducts: string;
    bestSellers: string;
}

const NO_SHOP_ICONS: ShopIcons = { allProducts: "", bestSellers: "" };

/** Categories plus the shop chip icons, from the same GET /categories call. */
export function useStoreCategoryData() {
    const [data, setData] = useState<{ categories: StoreCategory[]; shopIcons: ShopIcons }>({
        categories: [],
        shopIcons: NO_SHOP_ICONS,
    });

    useEffect(() => {
        const controller = new AbortController();
        fetch(`${API_URL}/categories`, { signal: controller.signal, cache: "no-store" })
            .then((response) => (response.ok ? response.json() : { categories: [] }))
            .then((body) => {
                // Bad or partial data is dropped, never shown or crashed on.
                const icons = (body?.shopIcons ?? {}) as Record<string, unknown>;
                setData({
                    categories: toStoreCategories(body?.categories),
                    shopIcons: { allProducts: text(icons.allProducts), bestSellers: text(icons.bestSellers) },
                });
            })
            .catch((error: unknown) => {
                if (error instanceof Error && error.name === "AbortError") return;
                console.error("Categories fetching error:", error);
            });
        return () => controller.abort();
    }, []);

    return data;
}

// Moved to lib/category-label.ts (usable on the server too); re-exported here.
export { categoryLabel } from "./category-label";
