/**
 * GA4 ecommerce events for Google Tag Manager (GTM-MCDSLJLR, see
 * Components/GoogleTagManager.tsx). Pushed to window.dataLayer with the GA4
 * names (add_to_cart, begin_checkout, purchase) so GTM can forward them to
 * GA4, Google Ads and Meta with their usual tags. Browser only; never throws.
 *
 * In GTM: add a "Custom Event" trigger per event name and a GA4 Event tag
 * with "Send Ecommerce data" on (Data source: Data Layer).
 */

export type AnalyticsItem = {
    item_id: string;
    item_name: string;
    item_category?: string;
    price: number;
    quantity: number;
};

export type PurchaseEvent = {
    transaction_id: string;
    value: number;
    shipping?: number;
    coupon?: string;
    payment_type?: string;
    items: AnalyticsItem[];
};

type DataLayerWindow = Window & { dataLayer?: Record<string, unknown>[] };

const CURRENCY = "INR";
const SENT_KEY = "alpha_male_purchases_sent";
const PENDING_KEY = "alpha_male_pending_purchase";
const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const money = (value: unknown) => Math.round((Number(value) || 0) * 100) / 100;

function push(event: string, ecommerce: Record<string, unknown>) {
    try {
        const w = window as DataLayerWindow;
        w.dataLayer = w.dataLayer || [];
        // Clear the previous ecommerce object first (Google's recommendation).
        w.dataLayer.push({ ecommerce: null });
        w.dataLayer.push({ event, ecommerce: { currency: CURRENCY, ...ecommerce } });
    } catch {
        // Analytics must never break the page.
    }
}

const cleanItems = (items: AnalyticsItem[]) =>
    items
        .filter((item) => item.item_id && item.quantity > 0)
        .map((item) => ({ ...item, price: money(item.price) }));

export function trackAddToCart(item: AnalyticsItem) {
    const items = cleanItems([item]);
    if (!items.length) return;
    push("add_to_cart", { value: money(item.price * item.quantity), items });
}

export function trackBeginCheckout(items: AnalyticsItem[], value: number) {
    push("begin_checkout", { value: money(value), items: cleanItems(items) });
}

/** Sends `purchase` once per order (a reload of the success page doesn't count twice). */
export function trackPurchase(purchase: PurchaseEvent) {
    if (!purchase.transaction_id) return;
    try {
        const sent: string[] = JSON.parse(localStorage.getItem(SENT_KEY) || "[]");
        if (sent.includes(purchase.transaction_id)) return;
        localStorage.setItem(SENT_KEY, JSON.stringify([...sent, purchase.transaction_id].slice(-20)));
    } catch {
        // Without storage the event may repeat on reload; still send it.
    }
    push("purchase", {
        transaction_id: purchase.transaction_id,
        value: money(purchase.value),
        shipping: money(purchase.shipping),
        ...(purchase.coupon ? { coupon: purchase.coupon } : {}),
        ...(purchase.payment_type ? { payment_type: purchase.payment_type } : {}),
        items: cleanItems(purchase.items),
    });
}

/**
 * Online payment: the customer leaves for the payment page first, so the
 * purchase is saved here and sent by /payment-success/:orderId, which the
 * backend opens only after the payment is verified.
 */
export function savePendingPurchase(orderId: string, purchase: PurchaseEvent) {
    try {
        localStorage.setItem(PENDING_KEY, JSON.stringify({ orderId, purchase, savedAt: Date.now() }));
    } catch {
        // ignore
    }
}

/** Sends the saved purchase if it is for this order (and recent). */
export function sendPendingPurchase(orderId: string) {
    try {
        const raw = localStorage.getItem(PENDING_KEY);
        if (!raw) return;
        const pending = JSON.parse(raw) as { orderId?: string; purchase?: PurchaseEvent; savedAt?: number };
        if (Date.now() - Number(pending.savedAt || 0) > PENDING_MAX_AGE_MS) {
            localStorage.removeItem(PENDING_KEY);
            return;
        }
        if (pending.orderId !== orderId || !pending.purchase) return;
        localStorage.removeItem(PENDING_KEY);
        trackPurchase(pending.purchase);
    } catch {
        // ignore
    }
}
