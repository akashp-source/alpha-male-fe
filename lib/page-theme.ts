import type { CSSProperties } from "react";

/**
 * Product page theme (admin → Page theme): a preset name ("sand", "wine"...)
 * or a custom colour code like #3E2A1E. Custom colours are passed to the page
 * as CSS variables (--page-bg, --page-accent...) and used through the
 * "custom" / "customdark" entries in each section's colour map.
 */

const COLOUR_CODE = /^#[0-9a-f]{6}$/i;

export const isColourCode = (value?: string | null): value is string => COLOUR_CODE.test(value ?? "");

/** Perceived brightness 0 (black) - 1 (white). */
function brightness(hex: string) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.299 * r + 0.587 * g + 0.114 * b;
}

/** Dark custom background: white text on it. */
export const isDarkColour = (hex: string) => brightness(hex) < 0.5;

/** Theme key for colour maps: the preset name, or "custom" / "customdark" for a colour code. */
export function pageThemeKey(theme?: string | null) {
    if (isColourCode(theme)) return isDarkColour(theme) ? "customdark" : "custom";
    return theme ?? "";
}

/** Accent key for colour maps: the preset name, or "custom" for a colour code. */
export function pageAccentKey(accent?: string | null) {
    return isColourCode(accent) ? "custom" : accent ?? "";
}

/** CSS variables for custom colours (empty when both are presets). */
export function pageThemeVars(theme?: string | null, accent?: string | null): CSSProperties {
    const vars: Record<string, string> = {};
    if (isColourCode(theme)) vars["--page-bg"] = theme;
    if (isColourCode(accent)) {
        vars["--page-accent"] = accent;
        // Lighter version for text on dark backgrounds.
        vars["--page-accent-light"] = `color-mix(in srgb, ${accent} 45%, white)`;
    }
    return vars as CSSProperties;
}
