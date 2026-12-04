import type { Campaign, CampaignProduct } from "@/Components/Campaign/config";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4001";

export type PublicCampaign = Campaign & { products: CampaignProduct[] };

/* ------------------------------------------------------------------ */
/* UTM tracking (browser only)                                         */
/* ------------------------------------------------------------------ */

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export type UtmParams = Partial<Record<(typeof UTM_KEYS)[number], string>>;

const UTM_STORAGE_KEY = "alpha_male_utm";

/** Read utm_* params from a query string. */
export function readUtm(search: string): UtmParams {
    const params = new URLSearchParams(search);
    const utm: UtmParams = {};
    UTM_KEYS.forEach((key) => {
        const value = params.get(key)?.trim();
        if (value) utm[key] = value.slice(0, 120);
    });
    return utm;
}

/** What gets saved in the browser and sent with the order at checkout. */
export type Attribution = UtmParams & {
    campaignSlug?: string;
    landingPage?: string;
    referrer?: string;
    capturedAt?: string;
};

// A sale counts for a UTM link if the order is placed within this window.
const ATTRIBUTION_DAYS = 30;

// Only real slugs (letters, digits, dashes). A mangled URL such as
// "/campaign/some-offerhttp://localhost:3001/home" is ignored.
function campaignSlugFromPath(pathname: string) {
    const match = pathname.match(/^\/campaign\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/i);
    return match ? match[1].toLowerCase() : "";
}

/* ---------- Source without UTM tags: ad click ids and the referrer ---------- */

const SEARCH_ENGINES: [RegExp, string][] = [
    [/(^|\.)google\./, "google"],
    [/(^|\.)bing\.com$/, "bing"],
    [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
    [/(^|\.)yahoo\./, "yahoo"],
    [/(^|\.)yandex\./, "yandex"],
    [/(^|\.)ecosia\.org$/, "ecosia"],
];

const SOCIAL_SITES: [RegExp, string][] = [
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
    [/(^|\.)instagram\.com$/, "instagram"],
    [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "twitter"],
    [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
    [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
    [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
    [/(^|\.)reddit\.com$/, "reddit"],
    [/(^|\.)pinterest\./, "pinterest"],
    [/(^|\.)quora\.com$/, "quora"],
    [/(^|\.)snapchat\.com$/, "snapchat"],
    [/(^|\.)telegram\.(org|me)$|(^|\.)t\.me$/, "telegram"],
];

// Our own pages and checkout steps (payment page, OTP) are never a source.
const IGNORED_REFERRERS = /(^|\.)(alphamale\.co\.in|razorpay\.com|rzp\.io|payu\.in|paytm\.com|phonepe\.com|shiprocket\.(in|co)|localhost)$/;

/** Ad click ids added by the ad platforms when the ad URL has no UTM tags. */
const CLICK_IDS: [string, string, string][] = [
    ["gclid", "google", "cpc"],
    ["gbraid", "google", "cpc"],
    ["wbraid", "google", "cpc"],
    ["msclkid", "bing", "cpc"],
];

const hostOf = (url: string) => {
    try {
        return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
        return "";
    }
};

/**
 * utm_source / utm_medium worked out from an ad click id or the referrer,
 * for visits without UTM tags. Empty for direct visits and our own pages.
 *   gclid -> google / cpc, fbclid -> facebook|instagram / social,
 *   Google search -> google / organic, instagram.com -> instagram / social,
 *   any other site -> its domain / referral.
 */
export function inferSource(search: string, referrer: string, ownHost: string): UtmParams {
    const params = new URLSearchParams(search);
    const host = hostOf(referrer);

    for (const [param, source, medium] of CLICK_IDS) {
        if (params.get(param)) return { utm_source: source, utm_medium: medium };
    }
    if (params.get("fbclid")) {
        return { utm_source: /instagram/.test(host) ? "instagram" : "facebook", utm_medium: "social" };
    }

    if (!host || host === ownHost.replace(/^www\./, "") || IGNORED_REFERRERS.test(host)) return {};

    const search_ = SEARCH_ENGINES.find(([pattern]) => pattern.test(host));
    if (search_) return { utm_source: search_[1], utm_medium: "organic" };
    const social = SOCIAL_SITES.find(([pattern]) => pattern.test(host));
    if (social) return { utm_source: social[1], utm_medium: "social" };
    return { utm_source: host.slice(0, 120), utm_medium: "referral" };
}

const ENTRY_KEY = "alpha_male_entry_seen";

/** True only on the first page of this browser tab's visit. */
function isEntryPage() {
    try {
        if (sessionStorage.getItem(ENTRY_KEY)) return false;
        sessionStorage.setItem(ENTRY_KEY, "1");
        return true;
    } catch {
        return false;
    }
}

/**
 * Call on every page load. Remembers where the visitor came from
 * (last non-direct visit wins, like Google Analytics) in localStorage under
 * "alpha_male_utm":
 * - a URL with utm_* tags always replaces what was stored;
 * - on the first page of a visit, an ad click id (gclid, fbclid, ...) or an
 *   outside referrer (Google search, Instagram, another site) replaces it too;
 * - a campaign page without tags is stored only if nothing recent is stored,
 *   so it never overwrites a real source like Instagram;
 * - direct visits (typed URL, bookmark) never overwrite anything.
 */
export function captureAttribution() {
    try {
        const entry = isEntryPage();
        const tagged = readUtm(window.location.search);
        const campaignSlug = campaignSlugFromPath(window.location.pathname);
        const hasUtm = Object.keys(tagged).length > 0;
        // The referrer stays the same while browsing inside the site, so only the entry page uses it.
        const inferred = !hasUtm && entry ? inferSource(window.location.search, document.referrer, window.location.hostname) : {};
        const utm = hasUtm ? tagged : inferred;
        const hasSource = Object.keys(utm).length > 0;

        if (!hasSource && !campaignSlug) return;
        if (!hasSource && getStoredAttribution()) return;

        const attribution: Attribution = {
            ...utm,
            campaignSlug,
            landingPage: window.location.pathname,
            referrer: document.referrer ? document.referrer.slice(0, 300) : "",
            capturedAt: new Date().toISOString(),
        };

        localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(attribution));
    } catch {
        // Storage can be blocked (private mode); tracking is best-effort.
    }
}

/** The stored attribution if it's still within the window, else null. */
export function getStoredAttribution(): Attribution | null {
    try {
        const raw = localStorage.getItem(UTM_STORAGE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw) as Attribution;
        const age = Date.now() - new Date(data.capturedAt || 0).getTime();
        if (!(age >= 0 && age < ATTRIBUTION_DAYS * 86400000)) {
            localStorage.removeItem(UTM_STORAGE_KEY);
            return null;
        }
        return data;
    } catch {
        return null;
    }
}

/** Same guest id the cart uses, so visits and carts can be linked. */
function getGuestId() {
    try {
        let guestId = localStorage.getItem("guestId");
        if (!guestId) {
            guestId = crypto.randomUUID();
            localStorage.setItem("guestId", guestId);
        }
        return guestId;
    } catch {
        return "";
    }
}

/** Record one visit per browser session per campaign. */
export function trackCampaignVisit(slug: string, utm: UtmParams, device: "mobile" | "desktop") {
    const sessionKey = `campaign_visit_${slug}_${utm.utm_source || "direct"}`;
    try {
        if (sessionStorage.getItem(sessionKey)) return;
        sessionStorage.setItem(sessionKey, "1");
    } catch {
        // continue without the de-duplication guard
    }

    fetch(`${API_URL}/campaign/slug/${encodeURIComponent(slug)}/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
            ...utm,
            referrer: document.referrer || "",
            guestId: getGuestId(),
            device,
        }),
    }).catch(() => {
        // Analytics must never break the page.
    });
}
