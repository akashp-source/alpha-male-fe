import { categorySlugs } from "@/lib/category-slugs";
import { productFetchOptions } from "@/lib/product-cache";

/**
 * The /shop product list, shared by the server page (first page in the
 * initial HTML, so search engines see real products) and the client list
 * (filters, paging, sorting). Both build the backend query the same way,
 * so the client can tell when the server already loaded what it needs.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

export const SHOP_PAGE_SIZE = 12;

/** Value of the "Best sellers" chip (":" can't appear in a category slug). */
export const BEST_SELLERS = ":best-sellers";

export type ShopProduct = {
    _id: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number;
    images?: string[];
    category: string;
    stock: number;
    isActive: boolean;
    comboOffers?: {
        quantity: number;
        offerPrice: number;
        title?: string;
    }[];
};

/** A loaded page of products; `key` is the backend query it came from. */
export type ShopListing = {
    key: string;
    products: ShopProduct[];
    total: number;
    totalPages: number;
};

/**
 * Filters from the URL: ?search=, ?category= (one slug or a comma list) and
 * ?bestSellers=1. `get` reads one URL parameter (server or client).
 */
export function shopFilters(get: (name: string) => string | null | undefined) {
    const search = (get("search") ?? "").trim().slice(0, 100);
    const slug = categorySlugs(get("category") ?? "").join(",");
    const category = get("bestSellers") === "1" ? BEST_SELLERS : slug;
    return { search, category };
}

export type ShopQuery = {
    page: number;
    search: string;
    category: string;
    inStock?: boolean;
    priceRange?: string;
};

/** Backend query string for GET /product (sorting is done on the page). */
export function shopProductQuery({ page, search, category, inStock = false, priceRange = "all" }: ShopQuery) {
    const params = new URLSearchParams({ page: String(page), limit: String(SHOP_PAGE_SIZE) });

    if (search.trim()) params.set("search", search.trim());
    // "Best sellers" chip filters by the flag, not a category.
    if (category === BEST_SELLERS) params.set("bestSeller", "true");
    else if (category) params.set("category", category);
    if (inStock) params.set("inStock", "true");

    if (priceRange === "under500") params.set("maxPrice", "499");
    if (priceRange === "500-1000") {
        params.set("minPrice", "500");
        params.set("maxPrice", "1000");
    }
    if (priceRange === "over1000") params.set("minPrice", "1001");

    return params.toString();
}

/**
 * SERVER: first page of products for the URL's filters, using the shared
 * product cache (public data, never test products). null if the backend
 * can't be reached; the page then loads the products in the browser.
 */
export async function fetchShopListing(filters: { search: string; category: string }): Promise<ShopListing | null> {
    const key = shopProductQuery({ page: 1, ...filters });
    try {
        const response = await fetch(`${API_URL}/product?${key}`, productFetchOptions);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        const data = await response.json();
        return {
            key,
            products: Array.isArray(data?.products) ? data.products : [],
            total: Number(data?.pagination?.total) || 0,
            totalPages: Number(data?.pagination?.totalPages) || 1,
        };
    } catch (error) {
        console.error("Shop products error:", error);
        return null;
    }
}
