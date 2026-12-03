const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Same cap as the backend (GET /product?category=a,b,...). */
const MAX = 10;

/**
 * `?category=` value -> valid category slugs: one ("condoms") or a comma list
 * for combined pages ("condoms,lube"). Lower-cased, de-duplicated; anything
 * that isn't a slug is dropped.
 */
export function categorySlugs(value: string): string[] {
    const slugs = value
        .split(",")
        .map((slug) => slug.trim().toLowerCase())
        .filter((slug) => slug.length <= 100 && SLUG.test(slug));
    return [...new Set(slugs)].slice(0, MAX);
}
