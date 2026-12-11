/**
 * Hero dissolve: data contract shared by the admin forms, the server and the
 * renderer (Components/Creative/HeroDissolve.tsx). Kept out of the
 * "use client" component so server code (campaign/blog config) can use it.
 *
 * Same file in alpha-male-fe and alpha-male-admin-fe: keep identical. The
 * backend validates the same fields and limits in
 * alpha-male-backend/src/common/hero-dissolve.ts.
 */

export const HERO_DISSOLVE_MAX_BANNERS = 8;

/** [min, max, default]. Must match the backend. */
export const HERO_DISSOLVE_LIMITS = {
    duration: [600, 4000, 1800], // ms
    overlayOpacity: [0, 90, 30], // %
} as const;

export const HERO_DISSOLVE_TEXT_LIMITS = { eyebrow: 60, heading: 160, description: 400, ctaLabel: 40, imageAlt: 160, hintText: 40 } as const;

export const HERO_DISSOLVE_EFFECTS = ["ember", "smoke", "sand"] as const;
export type HeroDissolveEffect = (typeof HERO_DISSOLVE_EFFECTS)[number];

export const HERO_DISSOLVE_TEXT_POSITIONS = ["bottom-left", "center-left", "center", "bottom-center", "center-right", "bottom-right"] as const;
export type HeroDissolveTextPosition = (typeof HERO_DISSOLVE_TEXT_POSITIONS)[number];

export const HERO_DISSOLVE_IMAGE_POSITIONS = ["center", "top", "bottom", "left", "right"] as const;
export type HeroDissolveImagePosition = (typeof HERO_DISSOLVE_IMAGE_POSITIONS)[number];

export const HERO_DISSOLVE_COLOUR_DEFAULTS = {
    textColor: "#fefefe",
    overlayColor: "#000000",
    backgroundColor: "#212e49",
    edgeColor: "#fefefe",
} as const;

export type HeroDissolveBanner = {
    key: string;
    image: string;
    mobileImage: string;
    imageAlt: string;
    imagePosition: HeroDissolveImagePosition;
    backgroundColor: string;
    eyebrow: string;
    heading: string;
    description: string;
    ctaLabel: string;
    ctaUrl: string;
    textPosition: HeroDissolveTextPosition;
    textColor: string;
    overlayColor: string;
    overlayOpacity: number;
};

export type HeroDissolveConfig = {
    banners: HeroDissolveBanner[];
    effect: HeroDissolveEffect;
    /** ms */
    duration: number;
    edgeColor: string;
    /** After the last banner, start again with the first. */
    loop: boolean;
    hintText: string;
};

/** Settings an admin starts with (no copy or images: those always come from the admin). */
export function heroDissolveDefaults(): Record<string, unknown> {
    return {
        banners: [],
        effect: "ember",
        duration: HERO_DISSOLVE_LIMITS.duration[2],
        edgeColor: HERO_DISSOLVE_COLOUR_DEFAULTS.edgeColor,
        loop: true,
        hintText: "Tap to reveal",
    };
}

/** A new banner in the admin list. */
export function heroDissolveBannerDefaults(): Record<string, unknown> {
    return {
        imagePosition: "center",
        backgroundColor: HERO_DISSOLVE_COLOUR_DEFAULTS.backgroundColor,
        textPosition: "bottom-left",
        textColor: HERO_DISSOLVE_COLOUR_DEFAULTS.textColor,
        overlayColor: HERO_DISSOLVE_COLOUR_DEFAULTS.overlayColor,
        overlayOpacity: HERO_DISSOLVE_LIMITS.overlayOpacity[2],
    };
}

/**
 * Admin form fields (one list for the campaign builder and the blog editor,
 * each maps it to its own field format). Upload fields use the admin's
 * existing image uploader.
 */
type Option = { value: string; label: string };
export type HeroDissolveField = { key: string; label: string; help?: string; placeholder?: string } & (
    | { kind: "text" | "textarea" | "url" | "image" | "color" | "toggle" }
    | { kind: "number"; min: number; max: number; suffix?: string }
    | { kind: "select"; options: Option[] }
    | { kind: "list"; itemLabel: string; titleKey: string; max: number; fields: HeroDissolveField[] }
);

export const HERO_DISSOLVE_BANNER_FIELDS: HeroDissolveField[] = [
    { key: "image", label: "Banner image", kind: "image", help: "Recommended 2560 × 1440 px (16:9, at least 1920 × 1080), WebP or JPG under 500 KB. Fills the whole screen and is cropped (never stretched)." },
    { key: "mobileImage", label: "Phone image (optional)", kind: "image", help: "Recommended 1080 × 1920 px (9:16) for phones. Empty = the banner image, cropped to fit." },
    { key: "imageAlt", label: "Image description (for Google and screen readers)", kind: "text" },
    {
        key: "imagePosition",
        label: "Keep in view when cropped",
        kind: "select",
        options: [
            { value: "center", label: "Centre" },
            { value: "top", label: "Top" },
            { value: "bottom", label: "Bottom" },
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
        ],
    },
    { key: "backgroundColor", label: "Background colour", kind: "color", help: "Shown while the image loads, or instead of it." },
    { key: "eyebrow", label: "Small label", kind: "text", placeholder: "NEW" },
    { key: "heading", label: "Heading", kind: "textarea", help: "Press Enter for a line break." },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "ctaLabel", label: "Button text", kind: "text", help: "Leave empty to hide the button." },
    { key: "ctaUrl", label: "Button link", kind: "url", placeholder: "/products/slug, #anchor or https://…" },
    {
        key: "textPosition",
        label: "Text position",
        kind: "select",
        options: [
            { value: "bottom-left", label: "Bottom left" },
            { value: "center-left", label: "Middle left" },
            { value: "center", label: "Centre" },
            { value: "bottom-center", label: "Bottom centre" },
            { value: "center-right", label: "Middle right" },
            { value: "bottom-right", label: "Bottom right" },
        ],
    },
    { key: "textColor", label: "Text colour", kind: "color" },
    { key: "overlayColor", label: "Overlay colour", kind: "color", help: "Tint over the image so the text stays readable." },
    { key: "overlayOpacity", label: "Overlay strength", kind: "number", min: 0, max: 90, suffix: "%" },
];

export const HERO_DISSOLVE_FIELDS: HeroDissolveField[] = [
    {
        key: "banners",
        label: "Banners",
        kind: "list",
        itemLabel: "Banner",
        titleKey: "heading",
        max: HERO_DISSOLVE_MAX_BANNERS,
        help: `Up to ${HERO_DISSOLVE_MAX_BANNERS}. The first banner is on top; clicking it dissolves it and shows the next one.`,
        fields: HERO_DISSOLVE_BANNER_FIELDS,
    },
    {
        key: "effect",
        label: "Dissolve style",
        kind: "select",
        options: [
            { value: "ember", label: "Ember – burns away from the click with a glowing edge" },
            { value: "smoke", label: "Smoke – soft, cloudy fade that drifts up" },
            { value: "sand", label: "Sand – crumbles into fine grains that fall" },
        ],
    },
    { key: "duration", label: "Dissolve duration", kind: "number", min: 600, max: 4000, suffix: "ms", help: "1800 ms = default." },
    { key: "edgeColor", label: "Glow and grain colour", kind: "color", help: "Colour of the burning edge and the sparks or grains." },
    { key: "loop", label: "Start again after the last banner", kind: "toggle" },
    { key: "hintText", label: "Hint text", kind: "text", placeholder: "Tap to reveal", help: "Shown until the first click. Leave empty to hide." },
];

const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const clampNumber = (value: unknown, [min, max, fallback]: readonly [number, number, number]) => {
    const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n))) : fallback;
};

const colour = (value: unknown, fallback: string) => (typeof value === "string" && COLOUR.test(value.trim()) ? value.trim() : fallback);

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
    typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** https image or a site path; anything else is dropped. */
export function heroDissolveImage(value: unknown) {
    const url = text(value, 2048);
    if (/^https:\/\/[^\s"'<>()\\]+$/i.test(url)) return url;
    if (/^\/(?![/\\])[^\s"'<>()\\]*$/.test(url)) return url;
    return "";
}

/** Site path, #anchor or https link; javascript:, data:, //host and /\host are dropped. */
export function heroDissolveLink(value: unknown) {
    const url = text(value, 2048);
    if (/^\/(?![/\\])[^\s"'<>\\]*$/.test(url)) return url;
    if (/^#[\w-]*$/.test(url)) return url;
    if (/^https:\/\/[^\s"'<>\\]+$/i.test(url)) return url;
    return "";
}

const bannerHasContent = (b: HeroDissolveBanner) => !!(b.image || b.mobileImage || b.heading || b.description || b.eyebrow);

/** Section/block data to a safe, complete config. Empty banners are dropped. */
export function normalizeHeroDissolve(data: Record<string, unknown> | null | undefined): HeroDissolveConfig {
    const d = data && typeof data === "object" ? data : {};
    const raw = Array.isArray(d.banners) ? d.banners.slice(0, HERO_DISSOLVE_MAX_BANNERS) : [];
    const banners = raw
        .map((item, index): HeroDissolveBanner => {
            const b = item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>) : {};
            return {
                key: typeof b._key === "string" && b._key ? b._key : `banner-${index}`,
                image: heroDissolveImage(b.image),
                mobileImage: heroDissolveImage(b.mobileImage),
                imageAlt: text(b.imageAlt, HERO_DISSOLVE_TEXT_LIMITS.imageAlt),
                imagePosition: oneOf(b.imagePosition, HERO_DISSOLVE_IMAGE_POSITIONS, "center"),
                backgroundColor: colour(b.backgroundColor, HERO_DISSOLVE_COLOUR_DEFAULTS.backgroundColor),
                eyebrow: text(b.eyebrow, HERO_DISSOLVE_TEXT_LIMITS.eyebrow),
                heading: text(b.heading, HERO_DISSOLVE_TEXT_LIMITS.heading),
                description: text(b.description, HERO_DISSOLVE_TEXT_LIMITS.description),
                ctaLabel: text(b.ctaLabel, HERO_DISSOLVE_TEXT_LIMITS.ctaLabel),
                ctaUrl: heroDissolveLink(b.ctaUrl),
                textPosition: oneOf(b.textPosition, HERO_DISSOLVE_TEXT_POSITIONS, "bottom-left"),
                textColor: colour(b.textColor, HERO_DISSOLVE_COLOUR_DEFAULTS.textColor),
                overlayColor: colour(b.overlayColor, HERO_DISSOLVE_COLOUR_DEFAULTS.overlayColor),
                overlayOpacity: clampNumber(b.overlayOpacity, HERO_DISSOLVE_LIMITS.overlayOpacity),
            };
        })
        .filter(bannerHasContent);
    // Keys must be unique (React keys, admin copies of the same banner).
    const seen = new Set<string>();
    banners.forEach((banner, index) => {
        if (seen.has(banner.key)) banner.key = `${banner.key}-${index}`;
        seen.add(banner.key);
    });
    return {
        banners,
        effect: oneOf(d.effect, HERO_DISSOLVE_EFFECTS, "ember"),
        duration: clampNumber(d.duration, HERO_DISSOLVE_LIMITS.duration),
        edgeColor: colour(d.edgeColor, HERO_DISSOLVE_COLOUR_DEFAULTS.edgeColor),
        loop: d.loop !== false,
        hintText: text(d.hintText, HERO_DISSOLVE_TEXT_LIMITS.hintText),
    };
}

/** CSS object-position for each "keep in view" choice. */
export const HERO_DISSOLVE_OBJECT_POSITION: Record<HeroDissolveImagePosition, [number, number]> = {
    center: [0.5, 0.5],
    top: [0.5, 0],
    bottom: [0.5, 1],
    left: [0, 0.5],
    right: [1, 0.5],
};
