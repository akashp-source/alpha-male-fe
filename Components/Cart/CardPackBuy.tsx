"use client";

import { useState } from "react";
import { BadgePercent, Minus, Plus } from "lucide-react";

import AddToCartButton from "@/Components/Cart/AddToCartButton";
import { calculateComboPricing, getBulkDiscountMinQuantity, getBulkDiscountPercent } from "@/lib/comboPricing";
import { packOptions, packUnitsText, type PackProduct } from "@/lib/packs";

const money = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const packLabel = (quantity: number) => `${quantity} ${quantity === 1 ? "pack" : "packs"}`;

type Props = {
    product: PackProduct & { _id: string };
    /** -1 for marquee duplicates. */
    tabIndex?: number;
    /** Where the offer pill sits on the card image (default: top-left corner).
        Cards with their own top-left badge pass a lower position. */
    offerPillPosition?: string;
};

export default function CardPackBuy({ product, tabIndex, offerPillPosition = "left-3.5 top-3.5 sm:left-4 sm:top-4" }: Props) {
    const options = packOptions(product);
    const [quantity, setQuantity] = useState(1);
    const bulkMinimum = getBulkDiscountMinQuantity(product);
    const bulkAvailable = getBulkDiscountPercent(product) > 0 && bulkMinimum <= product.stock;
    const inBulkRange = bulkAvailable && quantity >= bulkMinimum && quantity <= product.stock;
    const index = Math.max(0, options.findIndex((option) => option.quantity === quantity));
    const selectedQuantity = inBulkRange ? quantity : options[index].quantity;
    const previous = inBulkRange
        ? (quantity > bulkMinimum ? quantity - 1 : options.at(-1)?.quantity)
        : options[index - 1]?.quantity;
    const next = inBulkRange
        ? (quantity + 1 <= product.stock ? quantity + 1 : undefined)
        : options[index + 1]?.quantity ?? (bulkAvailable ? bulkMinimum : undefined);

    const { total, appliedOffer } = calculateComboPricing(product, selectedQuantity);
    const additionalPacks = next ? next - selectedQuantity : 0;
    const extraSavings = next ? Math.round((total + additionalPacks * product.price - calculateComboPricing(product, next).total) * 100) / 100 : 0;
    const bulkOffer = appliedOffer?.type === "BULK_PERCENT" ? appliedOffer : null;
    const currentMrp = product.compareAtPrice ?? 0;
    const compare = Math.max(currentMrp, product.price) * selectedQuantity;
    // What the customer gets, e.g. "20 strips" (admin → Pack sizes).
    const unitsText = packUnitsText(product, selectedQuantity);

    return (
        <div className="@container space-y-2">
            {/* Offer pill on the product image's top-left, slightly tilted and
                see-through so the pack art shows behind it (the card must be `relative`). */}
            {(options.length > 1 || bulkAvailable) && (bulkOffer || extraSavings > 0) && (
                <p
                    aria-live="polite"
                    className={`pointer-events-none absolute z-10 inline-flex max-w-[calc(100%-2rem)] origin-left -rotate-[4deg] items-center gap-0.5 rounded-full border border-white/50 bg-[#22c55e]/90 px-1.5 py-0.5 font-body text-[8px] font-semibold leading-tight text-white shadow-[0_3px_8px_-4px_rgba(0,0,0,0.3)] backdrop-blur-[2px] sm:gap-1 sm:px-2 sm:text-[9.5px] ${offerPillPosition}`}
                >
                    <BadgePercent aria-hidden="true" className="size-2.5 shrink-0 sm:size-3" />
                    <span className="truncate">
                        {bulkOffer ? `${bulkOffer.percent}% bulk off` : `+${packLabel(additionalPacks)}, get ${money(extraSavings)} off`}
                    </span>
                </p>
            )}

            {(options.length > 1 || bulkAvailable) && (
                <div role="group" aria-label="Choose pack quantity" className="grid grid-cols-[auto_1fr_auto] items-center gap-1 rounded-xl border border-olympus bg-white p-1 sm:p-1.5">
                    <button
                        type="button"
                        tabIndex={tabIndex}
                        disabled={!previous}
                        aria-label={previous ? `Decrease to ${packLabel(previous)}` : "Decrease packs"}
                        onClick={() => previous && setQuantity(previous)}
                        className="grid size-8 shrink-0 place-items-center rounded-full border border-brand-navy bg-white text-brand-navy transition-colors enabled:hover:bg-pale-gray disabled:opacity-40 sm:size-9"
                    >
                        <Minus size={15} aria-hidden="true" />
                    </button>
                    {/* Centre: the number starts at the exact middle of the bar (two equal
                        halves), so nothing moves between 1, 2 and 3. The stack sits midway
                        between the "−" button and the number.
                        Narrow phone cards: no stack, the number is centred on its own. */}
                    <div className="grid min-w-0 grid-cols-1 items-center @min-[11rem]:grid-cols-2 @min-[11rem]:gap-2">
                        {/* Pack stack: one filled layer per pack (bottom up), the rest dashed. */}
                        <span aria-hidden="true" className="hidden w-6 shrink-0 flex-col-reverse gap-[3px] justify-self-center @min-[11rem]:flex sm:w-7">
                            {[1, 2, 3].map((layer) => (
                                <span
                                    key={layer}
                                    className={`h-1.5 w-full rounded-[3px] transition-colors sm:h-2 ${layer <= selectedQuantity ? "bg-brand-navy" : "border border-dashed border-brand-navy-muted"}`}
                                />
                            ))}
                        </span>
                        <span aria-live="polite" aria-atomic="true" className="flex flex-col items-center justify-self-center leading-none text-brand-navy @min-[11rem]:items-start @min-[11rem]:justify-self-start">
                            <span className="font-heading text-[22px] font-semibold tabular-nums sm:text-2xl">{selectedQuantity}</span>{" "}
                            <span className="font-body text-[9px] font-semibold uppercase tracking-[0.12em] text-brand-navy-muted">{selectedQuantity === 1 ? "pack" : "packs"}</span>
                            {/* Always rendered (empty when the product has no pack size), so every
                                card's selector is the same height and the pill sits at the same gap
                                under the title. */}
                            <span aria-hidden={!unitsText || undefined} className="mt-0.5 min-h-[1em] whitespace-nowrap font-body text-[10px] font-semibold text-brand-navy sm:text-[11px]">{unitsText}</span>
                        </span>
                    </div>
                    <button
                        type="button"
                        tabIndex={tabIndex}
                        disabled={!next}
                        aria-label={next ? `Increase to ${packLabel(next)}` : "Increase packs"}
                        onClick={() => next && setQuantity(next)}
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-navy text-white transition-colors enabled:hover:bg-brand-navy/90 disabled:opacity-40 sm:size-9"
                    >
                        <Plus size={15} aria-hidden="true" />
                    </button>
                </div>
            )}

            <div className="space-y-0.5 font-body text-brand-navy">
                <span className="block text-base font-semibold leading-tight sm:text-lg">{money(total)}</span>
                <div className="flex min-h-[1.25em] items-baseline justify-between gap-x-2 text-[10px] leading-tight sm:text-xs">
                    {compare > total && (
                        <span className="text-brand-navy-muted">
                            {currentMrp > product.price ? "MRP" : "Singles"} <s>{money(compare)}</s>
                        </span>
                    )}
                    <span className="ml-auto whitespace-nowrap font-semibold">
                        {money(total / selectedQuantity)} / pack
                    </span>
                </div>
            </div>

            {product.stock <= 0 ? (
                <p className="flex h-9 items-center justify-center rounded-full bg-pale-gray sm:h-10 text-center text-xs font-semibold text-brand-navy-muted sm:text-sm">Out of stock</p>
            ) : (
                <AddToCartButton
                    productId={product._id}
                    quantity={selectedQuantity}
                    label={`Add ${packLabel(selectedQuantity)} · ${money(total)}`}
                    showIcon={false}
                    tabIndex={tabIndex}
                    className="h-9 w-full justify-center gap-1 overflow-hidden whitespace-nowrap rounded-full bg-brand-navy px-2 text-center text-[11px] font-semibold leading-none text-white transition hover:bg-[#14284d] disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:text-xs"
                />
            )}
        </div>
    );
}
