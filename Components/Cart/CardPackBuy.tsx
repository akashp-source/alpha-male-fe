"use client";

import { useState } from "react";

import AddToCartButton from "@/Components/Cart/AddToCartButton";
import { defaultPackQuantity, packOptions, type PackProduct } from "@/lib/packs";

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
 * that many packs (the cart applies the combo price). Starts on the same pack
 * the product page pre-selects.
 */
export default function CardPackBuy({ product, layout = "stack", tabIndex }: Props) {
    const options = packOptions(product);
    const [quantity, setQuantity] = useState(() => defaultPackQuantity(product));
    const selected = options.find((option) => option.quantity === quantity) ?? options[0];

    // Saving vs MRP (or vs buying single packs when there's no MRP).
    const unitMrp = product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice : product.price;
    const compare = unitMrp * selected.quantity;
    const off = compare > selected.price ? Math.round(((compare - selected.price) / compare) * 100) : 0;
    const outOfStock = product.stock <= 0;

    const picker = options.length > 1 && (
        // Wraps onto a second line on narrow cards instead of spilling past the card edge.
        <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5" role="group" aria-label="Choose pack">
            <span className="mr-0.5 font-body text-[11px] font-semibold text-brand-navy-muted sm:text-xs">Pack</span>
            {options.map((option) => {
                const active = option.quantity === selected.quantity;
                return (
                    <button
                        key={option.quantity}
                        type="button"
                        tabIndex={tabIndex}
                        aria-pressed={active}
                        aria-label={`Pack of ${option.quantity}, ${money(option.price)}`}
                        onClick={() => setQuantity(option.quantity)}
                        className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border px-1 font-body text-[11px] font-bold transition sm:h-7 sm:min-w-7 sm:px-1.5 sm:text-xs ${
                            active
                                ? "border-brand-navy bg-brand-navy text-white"
                                : "border-brand-navy/25 bg-white text-brand-navy hover:border-brand-navy"
                        }`}
                    >
                        {option.quantity}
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
