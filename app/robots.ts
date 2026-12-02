import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

/**
 * robots.txt: public shop pages are crawlable; account, checkout, payment,
 * preview, test and API routes are not (they're private or have no value in
 * search results).
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: [
                "/api/",
                "/checkout",
                "/user/",
                "/order-success",
                "/payment-success",
                "/payment-failed",
                "/preview/",
                "/test",
                "/track",
                // Search result pages (?search=...) are thin duplicates of /shop.
                "/shop?search=",
            ],
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
        host: SITE_URL,
    };
}
