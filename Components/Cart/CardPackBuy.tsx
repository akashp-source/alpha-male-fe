"use client";

import { useState } from "react";

import AddToCartButton from "@/Components/Cart/AddToCartButton";
import { packOptions, type PackProduct } from "@/lib/packs";

const money = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

type Props = {
    product: PackProduct & { _id: string };
    /** "stack": pack, price, full-width button (shop). "inline": pack, then price + small Add (best sellers). */
    layout?: "stack" | "inline";
    /** -1 for marquee duplicates. */
    tabIndex?: number;
};

/**
 * Product card buying block: "Pack [1] [2] [3]" picker (when the product has
 * combos), the price of the chosen pack with the saving, and Add to cart for
 * that many packs (the cart applies the combo price). Nothing is selected at
 * first (the card shows the single-pack price and adds 1 pack); only the
 * product page pre-selects a pack.
 */
export default function CardPackBuy({ product, layout = "stack", tabIndex }: Props) {
    const options = packOptions(product);
    // null = nothing chosen yet: price and Add to cart use the single pack.
    const [quantity, setQuantity] = useState<number | null>(null);
    const selected = options.find((option) => option.quantity === quantity) ?? options[0];

    // Saving vs MRP (or vs buying single packs when there's no MRP).
    const unitMrp = product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice : product.price;
    const compare = unitMrp * selected.quantity;
    const off = compare > selected.price ? Math.round(((compare - selected.price) / compare) * 100) : 0;
    const outOfStock = product.stock <= 0;

    const picker = options.length > 1 && (
        // Segmented control: one track, the chosen pack becomes a raised white pill.
        <div
            className="grid w-full rounded-xl bg-pale-gray p-0.5"
            style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
            role="group"
            aria-label="Choose pack"
        >
            {options.map((option) => {
                const active = option.quantity === quantity;
                return (
                    <button
                        key={option.quantity}
                        type="button"
                        tabIndex={tabIndex}
                        aria-pressed={active}
                        aria-label={`Pack of ${option.quantity}, ${money(option.price)}${option.badge ? `, ${option.badge}` : ""}`}
                        // Tap the chosen pack again to go back to a single pack.
                        onClick={() => setQuantity(active ? null : option.quantity)}
                        className={`flex min-w-0 flex-col items-center justify-center rounded-[10px] py-1 font-body leading-none transition sm:py-1.5 ${
                            active
                                ? "bg-white text-brand-navy shadow-[0_2px_8px_rgba(33,46,73,0.18)] ring-1 ring-brand-navy"
                                : "text-brand-navy-muted hover:bg-white/60 hover:text-brand-navy"
                        }`}
                    >
                        <span className="text-[13px] font-extrabold sm:text-sm">{option.quantity}</span>
                        <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide sm:text-[10px]">{option.quantity === 1 ? "pack" : "packs"}</span>
                    </button>
                );
            })}
        </div>
    );

    const price = (
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className={`font-body font-extrabold text-brand-navy ${layout === "inline" ? "text-sm sm:text-base" : "text-base md:text-lg"}`}>
                {money(selected.price)}
            </span>
            {off > 0 && (
                <>
                    <span className="font-body text-[10px] text-slate-400 line-through md:text-xs">{money(compare)}</span>
                    <span className="font-body text-[10px] font-bold text-success-green md:text-xs">{off}% off</span>
                </>
            )}
        </div>
    );

    if (layout === "inline") {
        return (
            <div className="space-y-2">
                {picker}
                <div className="flex items-center justify-between gap-2">
                    {price}
                    {outOfStock ? (
                        <span className="font-body text-xs font-semibold text-red-600">Out of stock</span>
                    ) : (
                        <AddToCartButton
                            productId={product._id}
                            quantity={selected.quantity}
                            label="Add"
                            iconSize={13}
                            tabIndex={tabIndex}
                            className="h-8 shrink-0 justify-center gap-1.5 rounded-full bg-brand-navy px-3.5 font-body text-xs font-semibold text-white transition hover:bg-[#14284d] disabled:opacity-60"
                        />
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {picker}
            {price}
            {outOfStock ? (
                <p className="flex min-h-10 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-500">Out of stock</p>
            ) : (
                <AddToCartButton
                    productId={product._id}
                    quantity={selected.quantity}
                    label="Add to cart"
                    className="w-full min-h-10 justify-center gap-2 rounded-xl bg-brand-navy px-3 py-2 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-[#14284d] disabled:cursor-not-allowed disabled:opacity-50"
                />
            )}
        </div>
    );
}
