/**
 * Pendulum showcase: data contract shared by the admin forms, the server and
 * the renderer (Components/Creative/PendulumShowcase.tsx). Kept out of the
 * "use client" component so server code (campaign/blog config) can use it.
 *
 * Same file in alpha-male-fe and alphamale-admin-fe: keep identical. The
 * backend validates the same fields and limits in
 * alpha-male-backend/src/common/pendulum-showcase.ts.
 */

/* ------------------------------------------------------------------ */
/* Config: field keys, limits, validation                               */
/* ------------------------------------------------------------------ */

export const PENDULUM_SIDES = ["left", "right"] as const;
export type PendulumSideKey = (typeof PENDULUM_SIDES)[number];

/** [min, max, default]. Must match alpha-male-backend/src/common/pendulum-showcase.ts. */
export const PENDULUM_LIMITS = {
    swingAngle: [5, 45, 30], // degrees: the first swing
    speed: [30, 250, 100], // % of the natural speed
    wireLength: [30, 92, 86], // no longer used: the weight always hangs just above the bottom (kept for saved data)
    wireWidth: [1, 6, 2], // px
    bobSize: [24, 120, 64], // px
    overlayOpacity: [0, 90, 0], // %
} as const;

export const PENDULUM_TEXT_LIMITS = { eyebrow: 60, heading: 160, description: 600, ctaLabel: 40, alt: 160 } as const;

export const PENDULUM_COLOUR_DEFAULTS = {
    leftBackgroundColor: "#212e49",
    leftTextColor: "#fefefe",
    leftOverlayColor: "#000000",
    rightBackgroundColor: "#e9e9ea",
    rightTextColor: "#212e49",
    rightOverlayColor: "#000000",
    wireColor: "#b0b1b0",
    bobColor: "#d5d5d7",
} as const;

export type PendulumSide = {
    eyebrow: string;
    heading: string;
    description: string;
    ctaLabel: string;
    ctaUrl: string;
    backgroundImage: string;
    backgroundColor: string;
    productImage: string;
    productAlt: string;
    textColor: string;
    overlayColor: string;
    overlayOpacity: number;
};

export type PendulumShowcaseConfig = {
    left: PendulumSide;
    right: PendulumSide;
    swingAngle: number;
    speed: number;
    wireLength: number;
    wireWidth: number;
    wireColor: string;
    bobSize: number;
    bobColor: string;
    bobImage: string;
    /** Released from high up when the section first comes into view. */
    dropIn: boolean;
    /** Visitors can grab the weight (mouse/touch), drag and throw it. */
    grabbable: boolean;
};

/** Settings an admin starts with (no copy or images: those always come from the admin). */
export function pendulumShowcaseDefaults(): Record<string, string | number | boolean> {
    return {
        ...PENDULUM_COLOUR_DEFAULTS,
        leftOverlayOpacity: PENDULUM_LIMITS.overlayOpacity[2],
        rightOverlayOpacity: PENDULUM_LIMITS.overlayOpacity[2],
        swingAngle: PENDULUM_LIMITS.swingAngle[2],
        speed: PENDULUM_LIMITS.speed[2],
        wireLength: PENDULUM_LIMITS.wireLength[2],
        wireWidth: PENDULUM_LIMITS.wireWidth[2],
        bobSize: PENDULUM_LIMITS.bobSize[2],
        dropIn: true,
        grabbable: true,
    };
}

/**
 * Admin form fields (one list for the campaign builder and the blog editor,
 * each maps it to its own field format). Upload fields use the admin's
 * existing image uploader.
 */
export type PendulumField = { key: string; label: string; help?: string; placeholder?: string } & (
    | { kind: "text" | "textarea" | "url" | "image" | "color" | "toggle" }
    | { kind: "number"; min: number; max: number; suffix?: string }
);

const sideFields = (side: PendulumSideKey): PendulumField[] => {
    const name = side === "left" ? "Left" : "Right";
    return [
        { key: `${side}Eyebrow`, label: `${name}: small label`, kind: "text" },
        { key: `${side}Heading`, label: `${name}: heading`, kind: "textarea", help: "Press Enter for a line break." },
        { key: `${side}Description`, label: `${name}: description`, kind: "textarea" },
        { key: `${side}CtaLabel`, label: `${name}: button text`, kind: "text", help: "Leave empty to hide the button." },
        { key: `${side}CtaUrl`, label: `${name}: button link`, kind: "url", placeholder: "/products/slug, #anchor or https://…" },
        { key: `${side}BackgroundImage`, label: `${name}: background image`, kind: "image", help: "Recommended 2560 × 1440 px (16:9, at least 1920 × 1080), WebP or JPG under 500 KB. Fills the whole screen behind this side and is cropped (never stretched), so keep the subject near the middle." },
        { key: `${side}BackgroundColor`, label: `${name}: background colour`, kind: "color", help: "Shown behind / instead of the image." },
        { key: `${side}ProductImage`, label: `${name}: product image`, kind: "image", help: "Recommended about 1200 × 1400 px, transparent PNG or WebP, with the product filling the image. Shown as uploaded, never cropped." },
        { key: `${side}ProductAlt`, label: `${name}: product image description`, kind: "text" },
        { key: `${side}TextColor`, label: `${name}: text colour`, kind: "color" },
        { key: `${side}OverlayColor`, label: `${name}: overlay colour`, kind: "color", help: "Tint over the background image for readable text." },
        { key: `${side}OverlayOpacity`, label: `${name}: overlay strength`, kind: "number", min: 0, max: 90, suffix: "%" },
    ];
};

export const PENDULUM_FIELDS: PendulumField[] = [
    ...sideFields("left"),
    ...sideFields("right"),
    { key: "swingAngle", label: "Pendulum: swing angle", kind: "number", min: 5, max: 45, suffix: "°", help: "Size of the first swing. It then slows down and comes to rest. Narrow screens swing less so the weight stays on screen." },
    { key: "speed", label: "Pendulum: speed", kind: "number", min: 30, max: 250, suffix: "%", help: "100% = natural speed." },
    { key: "wireWidth", label: "Pendulum: wire thickness", kind: "number", min: 1, max: 6, suffix: "px" },
    { key: "wireColor", label: "Pendulum: wire colour", kind: "color" },
    { key: "bobSize", label: "Pendulum: weight size", kind: "number", min: 24, max: 120, suffix: "px" },
    { key: "bobColor", label: "Pendulum: weight colour", kind: "color" },
    { key: "bobImage", label: "Pendulum: weight image (optional)", kind: "image", help: "Small logo shown on the weight. Recommended 256 × 256 px square, transparent PNG or WebP." },
    { key: "dropIn", label: "Pendulum: drop in when shown", kind: "toggle", help: "Starts raised to one side and is released when the section comes into view." },
    { key: "grabbable", label: "Pendulum: visitors can grab the weight", kind: "toggle", help: "Pull the weight either way with a mouse or finger and let go, or throw it." },
];

const COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const clampNumber = (value: unknown, [min, max, fallback]: readonly [number, number, number]) => {
    const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const colour = (value: unknown, fallback: string) =>
    typeof value === "string" && COLOUR.test(value.trim()) ? value.trim() : fallback;

/** https image or a site path; anything else is dropped. */
export function pendulumImage(value: unknown) {
    const url = text(value, 2048);
    if (/^https:\/\/[^\s"'<>()\\]+$/i.test(url)) return url;
    if (/^\/(?![/\\])[^\s"'<>()\\]*$/.test(url)) return url;
    return "";
}

/** Site path, #anchor or https link; javascript:, data:, //host and /\host are dropped. */
export function pendulumLink(value: unknown) {
    const url = text(value, 2048);
    if (/^\/(?![/\\])[^\s"'<>\\]*$/.test(url)) return url;
    if (/^#[\w-]*$/.test(url)) return url;
    if (/^https:\/\/[^\s"'<>\\]+$/i.test(url)) return url;
    return "";
}

/** Section/block data (flat admin fields) to a safe, complete config. */
export function normalizePendulumShowcase(data: Record<string, unknown> | null | undefined): PendulumShowcaseConfig {
    const d = data && typeof data === "object" ? data : {};
    const side = (key: PendulumSideKey): PendulumSide => ({
        eyebrow: text(d[`${key}Eyebrow`], PENDULUM_TEXT_LIMITS.eyebrow),
        heading: text(d[`${key}Heading`], PENDULUM_TEXT_LIMITS.heading),
        description: text(d[`${key}Description`], PENDULUM_TEXT_LIMITS.description),
        ctaLabel: text(d[`${key}CtaLabel`], PENDULUM_TEXT_LIMITS.ctaLabel),
        ctaUrl: pendulumLink(d[`${key}CtaUrl`]),
        backgroundImage: pendulumImage(d[`${key}BackgroundImage`]),
        backgroundColor: colour(d[`${key}BackgroundColor`], PENDULUM_COLOUR_DEFAULTS[`${key}BackgroundColor`]),
        productImage: pendulumImage(d[`${key}ProductImage`]),
        productAlt: text(d[`${key}ProductAlt`], PENDULUM_TEXT_LIMITS.alt),
        textColor: colour(d[`${key}TextColor`], PENDULUM_COLOUR_DEFAULTS[`${key}TextColor`]),
        overlayColor: colour(d[`${key}OverlayColor`], PENDULUM_COLOUR_DEFAULTS[`${key}OverlayColor`]),
        overlayOpacity: clampNumber(d[`${key}OverlayOpacity`], PENDULUM_LIMITS.overlayOpacity),
    });
    return {
        left: side("left"),
        right: side("right"),
        swingAngle: clampNumber(d.swingAngle, PENDULUM_LIMITS.swingAngle),
        speed: clampNumber(d.speed, PENDULUM_LIMITS.speed),
        wireLength: clampNumber(d.wireLength, PENDULUM_LIMITS.wireLength),
        wireWidth: clampNumber(d.wireWidth, PENDULUM_LIMITS.wireWidth),
        wireColor: colour(d.wireColor, PENDULUM_COLOUR_DEFAULTS.wireColor),
        bobSize: clampNumber(d.bobSize, PENDULUM_LIMITS.bobSize),
        bobColor: colour(d.bobColor, PENDULUM_COLOUR_DEFAULTS.bobColor),
        bobImage: pendulumImage(d.bobImage),
        // On unless switched off (older saved sections get the new behaviour).
        dropIn: d.dropIn !== false,
        grabbable: d.grabbable !== false,
    };
}

export const pendulumSideHasContent = (side: PendulumSide) =>
    !!(side.heading || side.description || side.eyebrow || side.backgroundImage || side.productImage);

