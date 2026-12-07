/**
 * Ecommerce events. Browser only; never throws.
 *
 * GA4 via Google Tag Manager (GTM-MCDSLJLR, see Components/GoogleTagManager.tsx):
 * pushed to window.dataLayer with the GA4 names (add_to_cart, begin_checkout,
 * add_payment_info, purchase). In GTM: a "Custom Event" trigger per event name
 * and a GA4 Event tag with "Send Ecommerce data" on (Data source: Data Layer).
 *
 * Meta: the pixel (Components/MetaPixel.tsx) gets AddToCart, InitiateCheckout,
 * AddPaymentInfo and Purchase. The first three are also sent server side
 * (Conversions API) through /api/meta-capi with the same event id, so Meta
 * counts each once. The server Purchase comes from the backend once the order
 * is confirmed, with event id `purchase_<orderId>` (see trackPurchase).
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
    /** Meta event id shared with the backend's CAPI Purchase: `purchase_<orderId>`. */
    meta_event_id?: string;
};

/** Checkout form details, hashed on the server before they go to Meta. */
export type CheckoutCustomer = {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
};

type DataLayerWindow = Window & {
    dataLayer?: Record<string, unknown>[];
    fbq?: (...args: unknown[]) => void;
};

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

// ─── Meta pixel + Conversions API ───────────────────────────────────────

/** Purchase event id; the backend uses the same one (meta-capi.util purchaseEventId). */
export const metaPurchaseEventId = (orderId: string) => `purchase_${orderId}`;

function newEventId(prefix: string) {
    const random = typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    return `${prefix}_${random}`;
}

/** Meta's standard ecommerce parameters for a list of items. */
function metaParams(items: AnalyticsItem[], value: number) {
    const clean = cleanItems(items);
    return {
        currency: CURRENCY,
        value: money(value),
        content_type: "product",
        content_ids: clean.map((item) => item.item_id),
        contents: clean.map((item) => ({ id: item.item_id, quantity: item.quantity, item_price: item.price })),
        num_items: clean.reduce((sum, item) => sum + item.quantity, 0),
    };
}

function metaPixel(eventName: string, params: Record<string, unknown>, eventId: string) {
    try {
        (window as DataLayerWindow).fbq?.("track", eventName, params, { eventID: eventId });
    } catch {
        // Analytics must never break the page.
    }
}

/** Server copy of a pixel event (app/api/meta-capi); same event id for deduplication. */
function metaServer(eventName: string, eventId: string, customData: Record<string, unknown>, customer?: CheckoutCustomer) {
    try {
        fetch("/api/meta-capi", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                event_name: eventName,
                event_id: eventId,
                event_source_url: window.location.href.slice(0, 500),
                custom_data: customData,
                user: { ...customer, externalId: localStorage.getItem("guestId") || undefined },
            }),
            // Still sent when the page navigates away (e.g. to the payment page).
            keepalive: true,
        }).catch(() => undefined);
    } catch {
        // ignore
    }
}

function readCookie(name: string) {
    try {
        const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
        return match ? decodeURIComponent(match[1]) : "";
    } catch {
        return "";
    }
}

/**
 * Sent with the order (create-order / create-cod-order) so the backend's CAPI
 * Purchase can be matched to this browser.
 */
export function metaCheckoutFields() {
    try {
        return { fbp: readCookie("_fbp"), fbc: readCookie("_fbc"), eventSourceUrl: window.location.href.slice(0, 500) };
    } catch {
        return undefined;
    }
}

// ─── Events ─────────────────────────────────────────────────────────────

export function trackAddToCart(item: AnalyticsItem) {
    const items = cleanItems([item]);
    if (!items.length) return;
    const value = item.price * item.quantity;
    push("add_to_cart", { value: money(value), items });

    const eventId = newEventId("add_to_cart");
    const params = { ...metaParams(items, value), content_name: item.item_name };
    metaPixel("AddToCart", params, eventId);
    metaServer("AddToCart", eventId, params);
}

export function trackBeginCheckout(items: AnalyticsItem[], value: number) {
    push("begin_checkout", { value: money(value), items: cleanItems(items) });

    const eventId = newEventId("initiate_checkout");
    const params = metaParams(items, value);
    metaPixel("InitiateCheckout", params, eventId);
    metaServer("InitiateCheckout", eventId, params);
}

/**
 * Customer submits the checkout (Place order / Pay). Sends the form details
 * (email, phone, name, address) to Meta CAPI, hashed on the server.
 */
export function trackAddPaymentInfo(
    items: AnalyticsItem[],
    value: number,
    paymentType: "cod" | "online",
    customer: CheckoutCustomer,
) {
    push("add_payment_info", { value: money(value), payment_type: paymentType, items: cleanItems(items) });

    const eventId = newEventId("add_payment_info");
    const params = { ...metaParams(items, value), payment_type: paymentType };
    metaPixel("AddPaymentInfo", params, eventId);
    metaServer("AddPaymentInfo", eventId, params, customer);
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

    // Browser copy of the backend's CAPI Purchase (same event id -> counted once).
    if (purchase.meta_event_id) {
        metaPixel(
            "Purchase",
            { ...metaParams(purchase.items, purchase.value), order_id: purchase.transaction_id },
            purchase.meta_event_id,
        );
    }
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
