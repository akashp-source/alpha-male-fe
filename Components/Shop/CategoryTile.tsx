import Image from "next/image";
import { LayoutGrid, Star } from "lucide-react";

import { canOptimizeImage } from "@/lib/image-hosts";

/**
 * "Shop by category" tile (homepage row and /shop filter row): a portrait
 * card with the category artwork filling it and the name on a navy fade at
 * the bottom. Only the face; the parent wraps it in a Link or button with
 * TILE_CLASS (the `group` used for hover/focus/selected styles).
 */

/** Wrapper classes for the Link / button around a tile. */
export const TILE_CLASS =
    "category-pop group block w-[92px] shrink-0 rounded-2xl outline-none sm:w-32";

/** 92px wide on phones, 128px from sm; sharp on 2x/3x screens. */
const SIZES = "(min-width: 640px) 128px, 92px";

export default function CategoryTile({
    label,
    image,
    fallback = "initial",
    selected = false,
    eager = false,
}: {
    label: string;
    image?: string;
    fallback?: "all" | "best" | "initial";
    selected?: boolean;
    /** Above the fold (homepage): load right away. */
    eager?: boolean;
}) {
    return (
        <span
            className={`relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-brand-navy shadow-[0_6px_18px_rgba(33,46,73,0.14)] ring-offset-2 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_14px_28px_rgba(33,46,73,0.22)] group-focus-visible:ring-2 group-focus-visible:ring-brand-navy motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 ${selected ? "ring-2 ring-brand-navy" : ""}`}
        >
            {image ? (
                <Image
                    src={image}
                    alt=""
                    fill
                    sizes={SIZES}
                    quality={85}
                    loading={eager ? "eager" : "lazy"}
                    unoptimized={!canOptimizeImage(image)}
                    className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
            ) : (
                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center pb-8 text-white">
                    {fallback === "all" ? (
                        <LayoutGrid size={28} />
                    ) : fallback === "best" ? (
                        <Star size={28} className="fill-accent-amber text-accent-amber" />
                    ) : (
                        <span className="font-heading text-3xl font-semibold">{label.charAt(0)}</span>
                    )}
                </span>
            )}

            {/* Name on a navy fade, so it reads on any artwork. */}
            <span className="absolute inset-x-0 bottom-0 flex min-h-[46%] items-end bg-linear-to-t from-brand-navy via-brand-navy/70 to-transparent px-2 pb-2.5 sm:px-3 sm:pb-3">
                <span className="line-clamp-2 w-full text-center font-body text-[11px] font-semibold leading-tight text-white sm:text-[13px]">
                    {label}
                </span>
            </span>

            {selected && (
                <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-white ring-2 ring-brand-navy sm:right-2 sm:top-2" />
            )}
        </span>
    );
}
