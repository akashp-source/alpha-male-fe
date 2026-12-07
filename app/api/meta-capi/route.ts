import { after, type NextRequest } from "next/server";

import {
    BROWSER_CAPI_EVENTS,
    buildUserData,
    clientIpFrom,
    sendCapiEvents,
    type BrowserCapiEvent,
    type CapiUserInput,
} from "@/lib/meta-capi-server";

/**
 * POST /api/meta-capi
 * Server copy (Meta Conversions API) of the browser pixel's AddToCart,
 * InitiateCheckout and AddPaymentInfo, with the same event_id so Meta
 * deduplicates them. Called by lib/analytics.ts. Purchase is not accepted
 * here: the backend sends it from the confirmed order.
 *
 * Always answers 202 quickly; the request to Meta runs after the response.
 */

const MAX_BODY_BYTES = 8 * 1024;
const EVENT_ID_PATTERN = /^[a-z_]{2,40}_[A-Za-z0-9-]{8,64}$/;
const PRODUCT_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const accepted = () => new Response(null, { status: 202 });

const str = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : undefined);
const amount = (value: unknown, max = 10_000_000) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max ? Math.round(value * 100) / 100 : undefined;
const count = (value: unknown) =>
    typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 1000 ? value : undefined;

function cleanCustomData(input: unknown) {
    const data = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const contents = Array.isArray(data.contents)
        ? data.contents.slice(0, 50).flatMap((item) => {
            const entry = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
            const id = str(entry.id, 64);
            const quantity = count(entry.quantity);
            if (!id || !PRODUCT_ID_PATTERN.test(id) || !quantity) return [];
            return [{ id, quantity, item_price: amount(entry.item_price) ?? 0 }];
        })
        : [];
    const paymentType = str(data.payment_type, 20);

    return {
        currency: "INR",
        value: amount(data.value) ?? 0,
        content_type: "product",
        content_ids: contents.map((item) => item.id),
        contents,
        num_items: contents.reduce((sum, item) => sum + item.quantity, 0),
        ...(str(data.content_name, 150) ? { content_name: str(data.content_name, 150) } : {}),
        ...(paymentType === "cod" || paymentType === "online" ? { payment_type: paymentType } : {}),
    };
}

function cleanUser(input: unknown): CapiUserInput {
    const user = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    return {
        email: str(user.email, 254),
        phone: str(user.phone, 20),
        firstName: str(user.firstName, 100),
        lastName: str(user.lastName, 100),
        city: str(user.city, 100),
        state: str(user.state, 100),
        pincode: str(user.pincode, 12),
        country: str(user.country, 60),
        externalId: str(user.externalId, 100),
    };
}

export async function POST(request: NextRequest) {
    // Nothing to do without a token (e.g. local dev without .env).
    if (!process.env.CAPI_ACCESS_TOKEN) return accepted();

    const length = Number(request.headers.get("content-length") || 0);
    if (length > MAX_BODY_BYTES) return new Response(null, { status: 413 });

    let body: Record<string, unknown>;
    try {
        const raw = await request.text();
        if (raw.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });
        body = JSON.parse(raw);
    } catch {
        return new Response(null, { status: 400 });
    }

    const eventName = body?.event_name;
    const eventId = str(body?.event_id, 120);
    if (!BROWSER_CAPI_EVENTS.includes(eventName as BrowserCapiEvent) || !eventId || !EVENT_ID_PATTERN.test(eventId)) {
        return new Response(null, { status: 400 });
    }

    const sourceUrl = str(body.event_source_url, 500);
    const userAgent = request.headers.get("user-agent")?.slice(0, 500) || "";
    if (!userAgent) return accepted(); // Meta requires it for website events.

    const event = {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: "website",
        event_source_url: sourceUrl && /^https?:\/\//.test(sourceUrl) ? sourceUrl : request.nextUrl.origin,
        user_data: buildUserData(cleanUser(body.user), {
            clientIp: clientIpFrom(request.headers),
            userAgent,
            fbp: request.cookies.get("_fbp")?.value || "",
            fbc: request.cookies.get("_fbc")?.value || "",
        }),
        custom_data: cleanCustomData(body.custom_data),
    };

    after(() => sendCapiEvents([event]));
    return accepted();
}
