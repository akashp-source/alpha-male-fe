import http from "node:http";

/**
 * Tiny stand-in for the product backend, used only by e2e/pendulum-showcase.spec.ts.
 * Serves one published campaign and one blog article containing a
 * `pendulum_showcase` section/block next to existing section types, in the
 * shapes the real endpoints return (GET /campaign/slug/:slug, GET /blog/slug/:slug).
 * Everything else is 404, like an empty backend.
 */

/** 4001 = the storefront's default API URL; override when a real backend uses it. */
export const MOCK_PORT = Number(process.env.PENDULUM_MOCK_PORT || 4001);
export const CAMPAIGN_SLUG = "pendulum-e2e";
export const INVALID_CAMPAIGN_SLUG = "pendulum-e2e-invalid";
export const BLOG_SLUG = "pendulum-e2e";

export const pendulumData = {
    leftEyebrow: "E2E left label",
    leftHeading: "E2E left heading",
    leftDescription: "E2E left description text.",
    leftCtaLabel: "E2E left button",
    leftCtaUrl: "/policies/privacy",
    leftBackgroundImage: "/images/footer-navy-satin.webp",
    leftBackgroundColor: "#212e49",
    leftProductImage: "/images/daily-wellness2.png",
    leftProductAlt: "E2E left product",
    leftTextColor: "#fefefe",
    leftOverlayColor: "#000000",
    leftOverlayOpacity: 30,
    rightEyebrow: "E2E right label",
    rightHeading: "E2E right heading",
    rightDescription: "E2E right description text.",
    rightCtaLabel: "E2E right button",
    rightCtaUrl: "/policies/terms",
    rightBackgroundImage: "/images/banner/alpha-male-banner2.webp",
    rightBackgroundColor: "#e9e9ea",
    rightProductImage: "/images/intimacy-care.png",
    rightProductAlt: "E2E right product",
    rightTextColor: "#212e49",
    rightOverlayColor: "#e9e9ea",
    rightOverlayOpacity: 55,
    swingAngle: 24,
    speed: 160,
    wireLength: 84,
    wireWidth: 2,
    wireColor: "#b0b1b0",
    bobSize: 70,
    bobColor: "#d5d5d7",
    bobImage: "/images/logo2.webp",
};

const campaign = (slug: string, data: Record<string, unknown>) => ({
    _id: "6650000000000000000000e2",
    name: "Pendulum E2E",
    slug,
    description: "",
    status: "published",
    schedule: { startsAt: null, endsAt: null },
    seo: { title: "Pendulum E2E", description: "", keywords: "", ogImage: "" },
    settings: { backgroundColor: "#e9e9ea", contentWidth: "full", showAnnouncementBar: false },
    primaryProductId: null,
    productIds: [],
    products: [],
    sections: [
        { id: "hero-1", type: "hero", enabled: true, order: 1, data: { layout: "text-only", heading: "E2E existing hero", eyebrow: "", subheading: "" } },
        { id: "pendulum-1", type: "pendulum_showcase", enabled: true, order: 2, data: { ...data, style: { paddingTop: 80, paddingBottom: 80, paddingX: 24, mobilePaddingTop: 56, mobilePaddingBottom: 56, mobilePaddingX: 20, contentWidth: "default" } /* saved spacing: must be ignored */ } },
        { id: "faq-1", type: "faq", enabled: true, order: 3, data: { heading: "E2E existing FAQ", items: [{ _key: "q1", question: "E2E question?", answer: "E2E answer." }] } },
    ],
});

const article = {
    _id: "6650000000000000000000b2",
    title: "Pendulum E2E article",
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
    related: [{ _id: "6650000000000000000000b3", title: "E2E related article", slug: "e2e-related", category: "lifestyle", excerpt: "Related.", coverImage: "", publishedAt: "2026-01-01T00:00:00.000Z", readMinutes: 1, estimatedMinutes: 1 }],
    blocks: [
        { id: "hero-b", type: "hero", enabled: true, order: 1, data: { titleLine1: "E2E existing blog hero", showBreadcrumb: true, showAuthor: true, chips: [] } },
        { id: "note-b", type: "note", enabled: true, order: 2, data: { text: "E2E existing note", tone: "info" } },
        // Last block (no gap before "Keep reading"); both switches off.
        { id: "pendulum-b", type: "pendulum_showcase", enabled: true, order: 3, data: { ...pendulumData, dropIn: false, grabbable: false } },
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
        if (url.pathname === `/campaign/slug/${CAMPAIGN_SLUG}`) return send(200, campaign(CAMPAIGN_SLUG, pendulumData));
        if (url.pathname === `/campaign/slug/${INVALID_CAMPAIGN_SLUG}`) {
            // Data that bypassed backend validation: the storefront must still render it safely.
            return send(200, campaign(INVALID_CAMPAIGN_SLUG, {
                ...pendulumData,
                leftCtaUrl: "javascript:alert(1)",
                rightCtaUrl: "//evil.example.com",
                leftBackgroundImage: "javascript:alert(1)",
                leftTextColor: "red;background:url(x)",
                swingAngle: 500,
                dropIn: false, // checks the set swing alone stays on screen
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
