import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { categoryLabel } from "@/lib/category-label";
import { canOptimizeImage } from "@/lib/image-hosts";
import { usableCategories, type BrowseCategory } from "./BrowseByCategory";

type Collection = {
    title: string;
    href: string;
    image: string;
};

export default function ShopCollections({ categories, bestSellerImage }: {
    categories: BrowseCategory[];
    bestSellerImage?: string;
}) {
    const collections: Collection[] = bestSellerImage ? [{
        title: "Best Sellers",
        href: "/shop?bestSellers=1",
        image: bestSellerImage,
    }] : [];

    for (const category of usableCategories(categories)) {
        const image = category.portraitImage || category.image || category.bannerImage;
        if (!image) continue;

        collections.push({
            title: categoryLabel(category.name),
            href: `/shop?category=${encodeURIComponent(category.slug)}`,
            image,
        });
        if (collections.length === 5) break;
    }

    if (!collections.length) return null;

    return (
        <section aria-labelledby="shop-collections" className="bg-white px-4 py-10 text-brand-navy sm:px-8 sm:py-16 lg:px-12">
            <div className="mx-auto max-w-7xl">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b border-olympus pb-4 sm:mb-7">
                    <h2 id="shop-collections" className="text-2xl sm:text-4xl">Shop Collections</h2>
                    <Link href="/shop" className="text-sm font-semibold underline underline-offset-4">
                        View all products
                    </Link>
                </div>

                <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0 lg:gap-7 lg:overflow-visible lg:pb-0">
                    {collections.map(({ title, href, image }) => (
                        <li key={href} className="flex w-[64%] max-w-76 shrink-0 snap-start snap-always scroll-ml-4 sm:w-[29%] sm:scroll-ml-0 lg:w-auto lg:min-w-0 lg:flex-1">
                            <Link href={href} className="group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-pale-gray focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-navy">
                                <Image
                                    src={image}
                                    alt=""
                                    fill
                                    sizes={`(min-width: 1024px) ${Math.ceil(100 / collections.length)}vw, (min-width: 640px) 29vw, 64vw`}
                                    unoptimized={!canOptimizeImage(image)}
                                    className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                                />
                                <div className="absolute inset-x-0 bottom-0 isolate flex items-center justify-between gap-2 px-3 py-3 text-white before:pointer-events-none before:absolute before:inset-x-0 before:-top-full before:bottom-0 before:-z-10 before:bg-linear-to-t before:from-brand-navy/95 before:via-brand-navy/75 before:via-60% before:to-transparent sm:px-4">
                                    <h3 className="min-w-0 text-sm leading-tight sm:text-base">{title}</h3>
                                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-white/70 transition-colors group-hover:bg-white group-hover:text-brand-navy group-focus-visible:bg-white group-focus-visible:text-brand-navy">
                                        <ArrowUpRight size={16} />
                                    </span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
