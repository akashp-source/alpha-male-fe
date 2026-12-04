import Link from "next/link";

import CategoryTile, { TILE_CLASS } from "@/Components/Shop/CategoryTile";
import { categoryLabel } from "@/lib/category-label";

/** One category from GET /categories (only the fields this row uses). */
export interface CategoryRowItem {
    name: string;
    slug: string;
    productCount?: number;
    title?: string;
    iconImage?: string;
    image?: string;
    portraitImage?: string;
}

interface ShopCategoryRowProps {
    categories: CategoryRowItem[];
    /** Icons of "All products" and "Best sellers" (admin → Categories → Shop page icons). */
    shopIcons?: { allProducts?: string; bestSellers?: string };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * Homepage, above the hero: category tiles (Components/Shop/CategoryTile) using the shop's artwork.
 * Each opens the shop with that filter. Phones: the row scrolls sideways.
 */
export default function ShopCategoryRow({ categories, shopIcons }: ShopCategoryRowProps) {
    const items = [
        { key: "all", label: "All products", href: "/shop", image: text(shopIcons?.allProducts), fallback: "all" as const },
        { key: "best", label: "Best sellers", href: "/shop?bestSellers=1", image: text(shopIcons?.bestSellers), fallback: "best" as const },
        // Same rules as the shop: categories with products only; icon, else another image, else the initial.
        ...categories
            .filter((item) => text(item.slug) && text(item.name) && Number(item.productCount ?? 1) > 0)
            .map((item) => ({
                key: item.slug,
                label: text(item.title) || categoryLabel(item.name),
                href: `/shop?category=${encodeURIComponent(item.slug)}`,
                image: text(item.iconImage) || text(item.image) || text(item.portraitImage),
                fallback: "initial" as const,
            })),
    ];

    return (
        <nav aria-label="Shop by category" className="w-full bg-white">
            <div className="no-scrollbar mx-auto flex max-w-[1320px] gap-2.5 overflow-x-auto px-4 pb-4 pt-4 sm:gap-4 sm:pb-5 sm:pt-6 md:flex-wrap md:justify-center md:overflow-visible md:px-6 lg:px-8">
                {items.map((item, index) => (
                    <Link
                        key={item.key}
                        href={item.href}
                        aria-label={item.label}
                        // Pops up from below, one after another (same as /shop).
                        style={{ animationDelay: `${index * 70}ms` }}
                        className={TILE_CLASS}
                    >
                        <CategoryTile label={item.label} image={item.image} fallback={item.fallback} eager />
                    </Link>
                ))}
            </div>
        </nav>
    );
}
