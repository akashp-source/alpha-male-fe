import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, Star } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";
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
 * Homepage, above the hero: the same round category icons as the /shop page
 * (All products, Best sellers, then each category in the admin's order). Each
 * opens the shop with that filter. Phones: the row scrolls sideways.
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
            <div className="no-scrollbar mx-auto flex max-w-[1320px] gap-3 overflow-x-auto px-4 pb-3 pt-4 sm:gap-5 sm:pb-4 sm:pt-5 md:flex-wrap md:justify-center md:overflow-visible md:px-6 lg:px-8">
                {items.map((item, index) => (
                    <Link
                        key={item.key}
                        href={item.href}
                        // Pops up from below, one after another (same as /shop).
                        style={{ animationDelay: `${index * 70}ms` }}
                        className="category-pop group flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center outline-none sm:w-24 sm:gap-2"
                    >
                        <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-pale-gray shadow-sm ring-2 ring-transparent ring-offset-2 ring-offset-white transition group-hover:shadow-md group-hover:ring-brand-navy/30 group-focus-visible:ring-brand-navy sm:h-20 sm:w-20">
                            {item.image ? (
                                // Above the fold: not lazy. Fixed 80px (largest circle) = short srcset.
                                <Image
                                    src={item.image}
                                    alt=""
                                    width={80}
                                    height={80}
                                    loading="eager"
                                    unoptimized={!canOptimizeImage(item.image)}
                                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                                />
                            ) : item.fallback === "all" ? (
                                <LayoutGrid aria-hidden="true" size={24} className="text-brand-navy" />
                            ) : item.fallback === "best" ? (
                                <Star aria-hidden="true" size={24} className="fill-accent-amber text-accent-amber-dark" />
                            ) : (
                                <span aria-hidden="true" className="font-heading text-xl font-semibold text-brand-navy sm:text-2xl">
                                    {item.label.charAt(0)}
                                </span>
                            )}
                        </span>
                        <span className="line-clamp-2 font-body text-[11px] leading-tight text-brand-navy-muted group-hover:text-brand-navy sm:text-sm">
                            {item.label}
                        </span>
                    </Link>
                ))}
            </div>
        </nav>
    );
}
