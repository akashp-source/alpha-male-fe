import net from "node:net";
import type http from "node:http";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { BLOG_SLUG, CAMPAIGN_SLUG, INVALID_CAMPAIGN_SLUG, MOCK_PORT, NO_LOOP_CAMPAIGN_SLUG, startMockBackend } from "./fixtures/hero-dissolve-mock-backend";

/**
 * Hero dissolve in real browsers (desktop / tablet / mobile projects).
 *
 * Needs the storefront pointed at http://localhost:4001 (the default) and port
 * 4001 free: the spec serves fixture campaign/blog data there
 * (e2e/fixtures/hero-dissolve-mock-backend.ts). If a real backend is running on
 * 4001 the spec is skipped. Run with one worker so projects share the mock:
 *   npx playwright test e2e/hero-dissolve.spec.ts --workers=1
 *
 * With a real backend on 4001, build a storefront against another mock port:
 *   NEXT_PUBLIC_API_URL=http://localhost:4011 npx next build && npx next start -p 3100
 *   HERO_DISSOLVE_MOCK_PORT=4011 PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/hero-dissolve.spec.ts --workers=1
 */

test.describe.configure({ mode: "serial" });

let server: http.Server | null = null;
let mockReady = false;

const portFree = async (port: number) => {
    const answers = (host: string) =>
        new Promise<boolean>((resolve) => {
            const socket = net.connect({ port, host });
            socket.once("connect", () => (socket.destroy(), resolve(true)));
            socket.once("error", () => resolve(false));
        });
    const [v4, v6] = await Promise.all([answers("127.0.0.1"), answers("::1")]);
    return !v4 && !v6;
};

test.beforeAll(async () => {
    if (await portFree(MOCK_PORT)) {
        server = await startMockBackend();
        mockReady = true;
        return;
    }
    const res = await fetch(`http://localhost:${MOCK_PORT}/campaign/slug/${CAMPAIGN_SLUG}`).catch(() => null);
    mockReady = !!res?.ok && (await res.json().catch(() => null))?.name === "Hero Dissolve E2E";
});

test.afterAll(async () => {
    await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    server = null;
});

test.beforeEach(() => {
    test.skip(!mockReady, `Port ${MOCK_PORT} is used by another backend; stop it to run this spec.`);
});

function collectErrors(page: Page) {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
        if (message.type() === "error" && !/Failed to load resource|favicon|ERR_CONNECTION_REFUSED|Cart count error/i.test(message.text())) {
            errors.push(message.text());
        }
    });
    return errors;
}

const current = (section: Locator) => section.locator('.hdv-copy[data-state="current"]');

async function open(page: Page, slug: string, path = "campaign") {
    await page.goto(`/${path}/${slug}`);
    const section = page.locator("section.hdv").first();
    await expect(section).toBeVisible();
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
    // Images decoded, so the canvas snapshot has the photo.
    await section.locator(".hdv-media img").first().evaluate((img: HTMLImageElement) => img.decode().catch(() => undefined));
    return section;
}

/** Alpha of the canvas at fractions of its size (the fixture images are same-origin, so it can be read). */
const canvasAlpha = (section: Locator, points: [number, number][]) =>
    section.locator("canvas.hdv-canvas:not(.hdv-fx)").evaluate((canvas: HTMLCanvasElement, pts) => {
        const ctx = canvas.getContext("2d")!;
        return pts.map(([fx, fy]) => ctx.getImageData(Math.floor(fx * (canvas.width - 1)), Math.floor(fy * (canvas.height - 1)), 1, 1).data[3]);
    }, points);

/** Logs the canvas alpha at the given points every frame (until recorded() is called). */
const recordCanvas = (section: Locator, points: [number, number][]) =>
    section.locator("canvas.hdv-canvas:not(.hdv-fx)").evaluate((canvas: HTMLCanvasElement, pts) => {
        const w = window as unknown as { __alpha: number[][]; __stop: boolean };
        w.__alpha = [];
        w.__stop = false;
        const ctx = canvas.getContext("2d")!;
        const tick = () => {
            if (w.__stop) return;
            if (canvas.width > 1) {
                w.__alpha.push(pts.map(([fx, fy]) => ctx.getImageData(Math.floor(fx * (canvas.width - 1)), Math.floor(fy * (canvas.height - 1)), 1, 1).data[3]));
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }, points);
const recorded = (page: Page) =>
    page.evaluate(() => {
        const w = window as unknown as { __alpha: number[][]; __stop: boolean };
        w.__stop = true;
        return w.__alpha;
    });

/** Tap on touch projects, click elsewhere. */
async function press(page: Page, section: Locator, fx: number, fy: number) {
    const box = (await section.boundingBox())!;
    const x = box.x + box.width * fx;
    const y = Math.min(box.y + box.height * fy, (page.viewportSize()?.height ?? 800) - 10);
    if (test.info().project.name === "desktop") await page.mouse.click(x, y);
    else await page.touchscreen.tap(x, y);
}

test("campaign: banners stack, the top one dissolves from the click and reveals the next", async ({ page }) => {
    const errors = collectErrors(page);
    const section = await open(page, CAMPAIGN_SLUG);

    // Full screen, edge to edge, saved section spacing ignored.
    const box = (await section.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(Math.abs(box.width - viewport.width)).toBeLessThanOrEqual(1);
    expect(box.height).toBeGreaterThanOrEqual(Math.min(viewport.height, 560) - 1);
    const wrapper = section.locator("xpath=ancestor::section[1]");
    if (await wrapper.count()) {
        const padding = await wrapper.evaluate((el) => [getComputedStyle(el).paddingTop, getComputedStyle(el).paddingBottom]);
        expect(padding).toEqual(["0px", "0px"]);
    }

    // Every banner's text is in the HTML; only the top one is shown and reachable.
    for (const heading of ["E2E banner one", "E2E banner two", "E2E banner three"]) {
        await expect(section.getByRole("heading", { name: heading, includeHidden: true })).toHaveCount(1);
    }
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner one");
    await expect(section.getByRole("heading", { name: "E2E banner two" })).toBeHidden();
    await expect(section.locator(".hdv-num")).toHaveText("01");
    await expect(section.locator(".hdv-total")).toHaveText("/ 03");
    await expect(section.locator(".hdv-hint")).toBeVisible();
    await expect(section.locator(".hdv-media img").first()).toHaveAttribute("alt", "E2E banner one image");

    // Click near the top left: the dissolve starts there and spreads.
    await recordCanvas(section, [[0.2, 0.25], [0.98, 0.98]]);
    await press(page, section, 0.2, 0.25);
    await expect(section).toHaveAttribute("data-mode", "dissolve");
    await expect(section).not.toHaveAttribute("data-mode", /.*/, { timeout: 4000 });
    const timeline = await recorded(page);
    // Whole banner first, then gone where it was clicked while still there far away, then all gone.
    expect(timeline.some(([near, far]) => near > 200 && far > 200)).toBe(true);
    const nearFirst = timeline.findIndex(([near, far]) => near === 0 && far > 200);
    expect(nearFirst).toBeGreaterThan(-1);
    expect(timeline.slice(nearFirst).some(([, far]) => far === 0)).toBe(true);

    // Done: banner two on top, its text in, banner one's text gone, hint gone.
    await expect(section).not.toHaveAttribute("data-mode", /.*/, { timeout: 3000 });
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner two");
    await expect(section.getByRole("heading", { name: "E2E banner two" })).toBeVisible();
    await expect(section.getByRole("heading", { name: "E2E banner one" })).toBeHidden();
    await expect(section.locator(".hdv-num")).toHaveText("02");
    await expect(section.locator(".hdv-hint")).toHaveCSS("opacity", "0");
    await expect(section.locator(".hdv-sr")).toHaveText("Banner 2 of 3: E2E banner two");
    await expect.poll(async () => Math.max(...(await canvasAlpha(section, [[0.5, 0.5], [0.1, 0.9], [0.9, 0.1]]))), { timeout: 3000 }).toBe(0);

    // Next button (keyboard), then it loops back to the first.
    await section.getByRole("button", { name: "Next banner" }).focus();
    await page.keyboard.press("Enter");
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner three", { timeout: 4000 });
    await expect(section.getByRole("button", { name: "Next banner" })).toBeEnabled({ timeout: 4000 });
    await section.getByRole("button", { name: "Next banner" }).click();
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner one", { timeout: 4000 });
    expect(errors).toEqual([]);
});

test("campaign: jump to a banner, button links work and don't dissolve", async ({ page }) => {
    test.skip(test.info().project.name === "mobile", "The numbered marks are hidden on phones");
    const errors = collectErrors(page);
    const section = await open(page, CAMPAIGN_SLUG);

    await section.getByRole("button", { name: "Show banner 3: E2E banner three" }).click();
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner three", { timeout: 4000 });
    await expect(section.getByRole("button", { name: "Show banner 3: E2E banner three" })).toHaveAttribute("aria-current", "true");

    // While a dissolve runs, more clicks are ignored.
    await press(page, section, 0.5, 0.4);
    await press(page, section, 0.5, 0.4);
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner one", { timeout: 4000 });
    await page.waitForTimeout(300);
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner one");

    // The banner's button navigates instead of dissolving.
    await current(section).getByRole("link", { name: "E2E one button" }).click();
    await expect(page).toHaveURL(/\/policies\/privacy$/);
    expect(errors).toEqual([]);
});

test("campaign: without looping it stops on the last banner", async ({ page }) => {
    const section = await open(page, NO_LOOP_CAMPAIGN_SLUG);
    await expect(section.locator(".hdv-total")).toHaveText("/ 02");
    await press(page, section, 0.6, 0.4);
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner two", { timeout: 4000 });
    await expect(section.getByRole("button", { name: "Next banner" })).toBeDisabled();
    await press(page, section, 0.6, 0.4);
    await page.waitForTimeout(400);
    await expect(section).not.toHaveAttribute("data-mode", /.*/);
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner two");
});

test("campaign: unsafe or broken data is dropped, not rendered", async ({ page }) => {
    const errors = collectErrors(page);
    const section = await open(page, INVALID_CAMPAIGN_SLUG);
    await expect(section.locator(".hdv-total")).toHaveText("/ 02"); // empty and non-object banners dropped
    expect(await section.locator('a[href^="javascript"], img[src^="javascript"]').count()).toBe(0);
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner one");
    await expect(current(section)).not.toHaveCSS("color", "rgb(255, 0, 0)");
    await expect(current(section)).toHaveAttribute("data-pos", "bottom-left");
    // The banner's link was unsafe, so no button.
    await expect(current(section).getByRole("link")).toHaveCount(0);
    expect(errors).toEqual([]);
});

test("reduced motion: banners cross-fade instead of dissolving", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const section = await open(page, CAMPAIGN_SLUG);
    await press(page, section, 0.5, 0.4);
    await expect(section).toHaveAttribute("data-mode", "fade");
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner two", { timeout: 2000 });
    expect(Math.max(...(await canvasAlpha(section, [[0.5, 0.5], [0.1, 0.1]])))).toBe(0);
});

test("blog: block is full-bleed and dissolves; existing blocks still render", async ({ page }) => {
    const errors = collectErrors(page);
    const section = await open(page, BLOG_SLUG, "blog");
    const box = (await section.boundingBox())!;
    expect(Math.abs(box.width - page.viewportSize()!.width)).toBeLessThanOrEqual(1);
    await expect(page.getByText("E2E existing note")).toBeVisible();
    await press(page, section, 0.5, 0.5);
    await expect(section).toHaveAttribute("data-mode", "dissolve");
    await expect(current(section).getByRole("heading")).toHaveText("E2E banner two", { timeout: 4000 });
    expect(errors).toEqual([]);
});

test("desktop: the dissolve does little work per frame", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "Measured once, on desktop");
    // Time every animation-frame callback: the effect is the only animation running during the dissolve.
    // Whole-frame time is not asserted: headless Chromium composites in software, unlike real browsers.
    await page.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window);
        const w = window as unknown as { __work: number[] };
        w.__work = [];
        window.requestAnimationFrame = (callback) =>
            raf((time) => {
                const start = performance.now();
                callback(time);
                w.__work.push(performance.now() - start);
            });
    });
    const section = await open(page, CAMPAIGN_SLUG);
    await page.evaluate(() => ((window as unknown as { __work: number[] }).__work = []));
    await press(page, section, 0.5, 0.5);
    await expect(section).not.toHaveAttribute("data-mode", /.*/, { timeout: 4000 });
    const work = (await page.evaluate(() => (window as unknown as { __work: number[] }).__work)).filter((ms) => ms > 0.05).sort((a, b) => a - b);
    const p90 = work[Math.floor(work.length * 0.9)];
    console.log(`dissolve work per frame: median ${work[work.length >> 1].toFixed(2)} ms, p90 ${p90.toFixed(2)} ms, max ${work[work.length - 1].toFixed(2)} ms`);
    expect(work.length).toBeGreaterThan(30);
    expect(p90).toBeLessThan(8); // well inside a 16.7 ms frame
});
