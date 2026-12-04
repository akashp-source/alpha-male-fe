// Pack (combo) options shared by the product page and product cards.
// A combo is "N packs for ₹X" (admin → Combo offers); the cart applies the
// combo price automatically when that quantity is added.

export type PackProduct = {
    price: number;
    compareAtPrice?: number | null;
    stock: number;
    category?: string;
    comboOffers?: { quantity: number; offerPrice: number; badge?: string }[];
    bulkDiscountPercent?: number | null;
};

export type PackOptionLite = { quantity: number; price: number; badge?: string };

/** Single pack + combos (by quantity, no duplicates), only what's in stock. */
export function packOptions(product: PackProduct): PackOptionLite[] {
    const options = new Map<number, PackOptionLite>([[1, { quantity: 1, price: product.price }]]);
    for (const offer of product.comboOffers ?? []) {
        if (offer.quantity > 1 && offer.offerPrice > 0 && !options.has(offer.quantity)) {
            options.set(offer.quantity, { quantity: offer.quantity, price: offer.offerPrice, badge: offer.badge });
        }
    }
    return [...options.values()]
        .filter((option) => option.quantity === 1 || option.quantity <= product.stock)
        .sort((a, b) => a.quantity - b.quantity);
}

/**
 * Pack selected on load: the combo badged "Most popular" for condoms,
 * "Recommended" for everything else (and as the condoms fallback), else 1.
 */
export function defaultPackQuantity(product: PackProduct): number {
    const withBadge = (badge: string) =>
        product.comboOffers?.find((offer) => offer.badge?.trim().toLowerCase() === badge);
    const isCondoms = String(product.category ?? "").toLowerCase() === "condoms";
    const offer = (isCondoms ? withBadge("most popular") : undefined) ?? withBadge("recommended");
    return offer && offer.quantity <= product.stock ? offer.quantity : 1;
}
