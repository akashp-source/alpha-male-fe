/**
 * Meta Conversions API (CAPI), server side only (used by app/api/meta-capi).
 * Never import this from a client component: it reads CAPI_ACCESS_TOKEN.
 *
 * Normalising + SHA-256 hashing follows Meta's customer information rules and
 * matches the backend (alpha-male-backend/src/meta-capi/meta-capi.util.ts),
 * which sends the Purchase event.
 */
import { createHash } from "crypto";

export const META_PIXEL_ID = process.env.META_PIXEL_ID || "1484162143841277";

/** Events the browser may report through /api/meta-capi. Purchase is backend-only (trusted order data). */
export const BROWSER_CAPI_EVENTS = ["AddToCart", "InitiateCheckout", "AddPaymentInfo"] as const;
export type BrowserCapiEvent = (typeof BROWSER_CAPI_EVENTS)[number];

export type CapiUserInput = {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
    state?: string;
    pincode?: string;
    country?: string;
    externalId?: string;
};

const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const text = (value: unknown, max = 254) => (typeof value === "string" ? value.slice(0, max) : "");

const normalizeEmail = (value: unknown) => text(value).trim().toLowerCase();
function normalizePhone(value: unknown) {
    let digits = text(value).replace(/\D/g, "");
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) digits = `91${digits}`;
    return digits.length >= 8 && digits.length <= 15 ? digits : "";
}
const normalizeLetters = (value: unknown) => text(value).toLowerCase().replace(/[^\p{L}]/gu, "");
const normalizeZip = (value: unknown) => text(value).toLowerCase().replace(/[^a-z0-9]/g, "");
function normalizeCountry(value: unknown) {
    const country = text(value).trim().toLowerCase();
    if (!country || country === "india" || country === "in") return "in";
    return /^[a-z]{2}$/.test(country) ? country : "";
}
const hashed = (value: string) => (value ? sha256(value) : undefined);

const FBP_PATTERN = /^fb\.[0-2]\.\d{10,16}\.\d{1,30}$/;
const FBC_PATTERN = /^fb\.[0-2]\.\d{10,16}\.[A-Za-z0-9_-]{1,450}$/;

export function buildUserData(
    user: CapiUserInput,
    browser: { clientIp: string; userAgent: string; fbp: string; fbc: string },
) {
    const data: Record<string, string | undefined> = {
        em: hashed(normalizeEmail(user.email)),
        ph: hashed(normalizePhone(user.phone)),
        fn: hashed(normalizeLetters(user.firstName)),
        ln: hashed(normalizeLetters(user.lastName)),
        ct: hashed(normalizeLetters(user.city)),
        st: hashed(normalizeLetters(user.state)),
        zp: hashed(normalizeZip(user.pincode)),
        // Only with an address (AddToCart has none).
        country: user.city || user.pincode ? hashed(normalizeCountry(user.country)) : undefined,
        external_id: hashed(text(user.externalId, 100).trim()),
        // Not hashed (Meta's rules).
        client_ip_address: browser.clientIp || undefined,
        client_user_agent: browser.userAgent || undefined,
        fbp: FBP_PATTERN.test(browser.fbp) ? browser.fbp : undefined,
        fbc: FBC_PATTERN.test(browser.fbc) ? browser.fbc : undefined,
    };
    return Object.fromEntries(Object.entries(data).filter(([, value]) => value)) as Record<string, string>;
}

/** First address in x-forwarded-for (set by the host, e.g. Vercel), else x-real-ip. */
export function clientIpFrom(headers: Headers) {
    const ip = (headers.get("x-forwarded-for")?.split(",")[0] || headers.get("x-real-ip") || "").trim();
    return ip.length <= 64 && /^[0-9a-fA-F:.]+$/.test(ip) ? ip : "";
}

/** Send events to Meta. Never throws; logs Meta's error only (no token, no customer data). */
export async function sendCapiEvents(events: Record<string, unknown>[]) {
    const token = process.env.CAPI_ACCESS_TOKEN;
    if (!token || !events.length) return;

    const version = process.env.META_CAPI_API_VERSION || "v26.0";
    const testEventCode = process.env.META_CAPI_TEST_EVENT_CODE;

    try {
        const response = await fetch(`https://graph.facebook.com/${version}/${META_PIXEL_ID}/events`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ data: events, ...(testEventCode ? { test_event_code: testEventCode } : {}) }),
            signal: AbortSignal.timeout(8000),
            cache: "no-store",
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            const error = body?.error;
            console.error(
                `[meta-capi] ${events.map((event) => event.event_name).join(",")} rejected: ` +
                `httpStatus=${response.status} code=${error?.code ?? "n/a"} message=${error?.message ?? "n/a"} ` +
                `fbtrace_id=${error?.fbtrace_id ?? "n/a"}`,
            );
        }
    } catch (error) {
        console.error(`[meta-capi] request failed: ${error instanceof Error ? error.name : "unknown"}`);
    }
}
