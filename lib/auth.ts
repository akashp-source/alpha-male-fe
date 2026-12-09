/**
 * Customer login session in the browser (token in localStorage).
 * Logins last 3 days (backend: expiresIn '3d'). An expired or broken token is
 * removed straight away, so the site shows "Sign in" instead of "Sign out".
 */

import { useSyncExternalStore } from "react";

export const AUTH_EVENT = "auth-updated";

/** Expiry of a JWT in ms since 1970, or null if it can't be read. */
export function tokenExpiresAt(token: string): number | null {
    try {
        const part = token.split(".")[1];
        if (!part) return null;
        const json = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
        const exp = Number(JSON.parse(json)?.exp);
        return Number.isFinite(exp) ? exp * 1000 : null;
    } catch {
        return null;
    }
}

/** Signs the customer out in this browser and tells the navbar (and other tabs via storage). */
export function clearSession() {
    if (typeof window === "undefined") return;
    const had = localStorage.getItem("token") !== null;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    if (had) window.dispatchEvent(new Event(AUTH_EVENT));
}

/** The saved token if it is still valid; an expired / unreadable one is cleared and null returned. */
export function getValidToken(): string | null {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem("token");
    if (!token) return null;
    const expiresAt = tokenExpiresAt(token);
    // Small margin, so a token about to expire isn't sent.
    if (expiresAt === null || expiresAt - 5000 <= Date.now()) {
        clearSession();
        return null;
    }
    return token;
}

/**
 * Where to go after login / sign-up: the "?redirect=" page (e.g. /checkout)
 * if it's a page on this site, otherwise the homepage. Other sites
 * ("//x.com", "https://x.com", "/\x.com") are never followed.
 */
export function getAuthRedirect(): string {
    if (typeof window === "undefined") return "/";
    const target = new URLSearchParams(window.location.search).get("redirect") ?? "";
    if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return "/";
    // Back to the login / sign-up page would loop.
    if (/^\/user\/(login|register)(?=$|[/?#])/.test(target)) return "/";
    return target;
}

const noSubscribe = () => () => {};

/** getAuthRedirect() for rendering (links): "/" on the server, the real value in the browser. */
export function useAuthRedirect(): string {
    return useSyncExternalStore(noSubscribe, getAuthRedirect, () => "/");
}

/** Login (or sign-up) page link that comes back to `returnTo` afterwards. */
export function authHref(page: "/user/login" | "/user/register", returnTo: string): string {
    return returnTo && returnTo !== "/" ? `${page}?redirect=${encodeURIComponent(returnTo)}` : page;
}
