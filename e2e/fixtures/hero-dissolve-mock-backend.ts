import http from "node:http";

/**
 * Tiny stand-in for the product backend, used only by e2e/hero-dissolve.spec.ts.
 * Serves campaigns and a blog article containing a `hero_dissolve`
 * section/block next to existing section types, in the shapes the real
 * endpoints return (GET /campaign/slug/:slug, GET /blog/slug/:slug).
 * Everything else is 404, like an empty backend.
 */

/** 4001 = the storefront's default API URL; override when a real backend uses it. */
export const MOCK_PORT = Number(process.env.HERO_DISSOLVE_MOCK_PORT || 4001);
export const CAMPAIGN_SLUG = "hero-dissolve-e2e";
export const NO_LOOP_CAMPAIGN_SLUG = "hero-dissolve-e2e-no-loop";
export const INVALID_CAMPAIGN_SLUG = "hero-dissolve-e2e-invalid";
export const BLOG_SLUG = "hero-dissolve-e2e";

export const banners = [
    {
        _key: "b1",
        image: "/images/banner/alpha-male-banner2.webp",
        imageAlt: "E2E banner one image",
        eyebrow: "E2E one label",
        heading: "E2E banner one",
        description: "E2E banner one description.",
        ctaLabel: "E2E one button",
        ctaUrl: "/policies/privacy",
        textPosition: "bottom-left",
        textColor: "#fefefe",
        overlayColor: "#000000",
        overlayOpacity: 30,
    },
    {
        _key: "b2",
        image: "/images/footer-navy-satin.webp",
        imageAlt: "E2E banner two image",
        heading: "E2E banner two",
        description: "E2E banner two description.",
        textPosition: "center",
        textColor: "#fefefe",
        overlayOpacity: 10,
    },
    {
        _key: "b3",
        backgroundColor: "#e9e9ea",
        heading: "E2E banner three",
        ctaLabel: "E2E three button",
        ctaUrl: "/policies/privacy",
        textPosition: "center-right",
        textColor: "#212e49",
        overlayOpacity: 0,
    },
];

export const dissolveData = {
    banners,
    effect: "ember",
    duration: 1200,
    edgeColor: "#fefefe",
    loop: true,
    hintText: "E2E tap to reveal",
};

const campaign = (slug: string, data: Record<string, unknown>) => ({
    _id: "6650000000000000000000f2",
    name: "Hero Dissolve E2E",
    slug,
    description: "",
    status: "published",
    schedule: { startsAt: null, endsAt: null },
    seo: { title: "Hero Dissolve E2E", description: "", keywords: "", ogImage: "" },
    settings: { backgroundColor: "#e9e9ea", contentWidth: "full", showAnnouncementBar: false },
    primaryProductId: null,
    productIds: [],
    products: [],
    sections: [
        { id: "dissolve-1", type: "hero_dissolve", enabled: true, order: 1, data: { ...data, style: { paddingTop: 80, paddingBottom: 80, paddingX: 24, contentWidth: "default" } /* saved spacing: must be ignored */ } },
        { id: "faq-1", type: "faq", enabled: true, order: 2, data: { heading: "E2E existing FAQ", items: [{ _key: "q1", question: "E2E question?", answer: "E2E answer." }] } },
    ],
});

const article = {
    _id: "6650000000000000000000f3",
    title: "Hero dissolve E2E article",
    slug: BLOG_SLUG,
    excerpt: "",
    category: "lifestyle",
    authorName: "Alpha Male Team",
    readMinutes: 1,
    estimatedMinutes: 1,
    publishedAt: "2026-01-01T00:00:00.000Z",
    theme: "navy",
    tags: [],
    seo: {},
    products: [],
    related: [],
    blocks: [
        { id: "dissolve-b", type: "hero_dissolve", enabled: true, order: 1, data: { ...dissolveData, effect: "sand" } },
        { id: "note-b", type: "note", enabled: true, order: 2, data: { text: "E2E existing note", tone: "info" } },
    ],
};

export function startMockBackend(): Promise<http.Server> {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url || "/", `http://localhost:${MOCK_PORT}`);
        const send = (status: number, body?: unknown) => {
            res.writeHead(status, {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "*",
                "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            });
            res.end(body === undefined ? "" : JSON.stringify(body));
        };
        if (req.method === "OPTIONS") return send(204);
        if (req.method === "POST" && /^\/campaign\/slug\/[^/]+\/visit$/.test(url.pathname)) return send(201, { ok: true });
        if (req.method !== "GET") return send(404, { message: "Not found" });
        if (url.pathname === `/campaign/slug/${CAMPAIGN_SLUG}`) return send(200, campaign(CAMPAIGN_SLUG, dissolveData));
        if (url.pathname === `/campaign/slug/${NO_LOOP_CAMPAIGN_SLUG}`) {
            return send(200, campaign(NO_LOOP_CAMPAIGN_SLUG, { ...dissolveData, banners: banners.slice(0, 2), loop: false, effect: "smoke" }));
        }
        if (url.pathname === `/campaign/slug/${INVALID_CAMPAIGN_SLUG}`) {
            // Data that bypassed backend validation: the storefront must still render it safely.
            return send(200, campaign(INVALID_CAMPAIGN_SLUG, {
                ...dissolveData,
                effect: "explode",
                duration: 99999,
                banners: [
                    { ...banners[0], ctaUrl: "javascript:alert(1)", image: "javascript:alert(1)", textColor: "red;background:url(x)", textPosition: "nowhere" },
                    { heading: "", image: "" }, // empty: dropped
                    "not a banner",
                    banners[1],
                ],
            }));
        }
        if (url.pathname === `/blog/slug/${BLOG_SLUG}`) return send(200, article);
        return send(404, { message: "Not found" });
    });
    return new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(MOCK_PORT, () => resolve(server));
    });
}
