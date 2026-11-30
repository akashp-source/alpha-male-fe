/**
 * Slim product lists for the homepage, with a safe fallback.
 *
 * The backend has light versions of two lists, holding only what the homepage
 * shows (the full ones also carry every product's FAQs, story banners,
 * comparison..., ~10x bigger):
 *   GET /product/cards     = GET /product (same filters, paging, order), card fields only
 *   GET /product/featured  = GET /product/hero, featured slider fields only
 *
 * Deploy order safe: if the backend doesn't have the new endpoint yet (404,
 * e.g. the storefront was deployed before the backend), the old endpoint is
 * used instead, so the page keeps working either way.
 */

/** Fetch `slimUrl`; on 404 (older backend), fetch `fullUrl` instead. */
export async function fetchSlimOrFull(slimUrl: string, fullUrl: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(slimUrl, init);
    if (response.status !== 404) return response;
    return fetch(fullUrl, init);
}

/** GET /product/cards?…, falling back to GET /product?… on an older backend. */
export function fetchProductCards(apiUrl: string, query: string, init?: RequestInit) {
    const search = query ? `?${query}` : "";
    return fetchSlimOrFull(`${apiUrl}/product/cards${search}`, `${apiUrl}/product${search}`, init);
}

/** GET /product/featured, falling back to GET /product/hero on an older backend. */
export function fetchFeaturedProducts(apiUrl: string, init?: RequestInit) {
    return fetchSlimOrFull(`${apiUrl}/product/featured`, `${apiUrl}/product/hero`, init);
}
