import net from "node:net";
import type http from "node:http";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { BLOG_SLUG, CAMPAIGN_SLUG, INVALID_CAMPAIGN_SLUG, MOCK_PORT, startMockBackend } from "./fixtures/pendulum-mock-backend";

/**
 * Pendulum showcase in real browsers (desktop / tablet / mobile projects).
 *
 * Needs the storefront dev server pointed at http://localhost:4001 (the
 * default) and port 4001 free: the spec serves fixture campaign/blog data
 * there (e2e/fixtures/pendulum-mock-backend.ts). If a real backend is running
 * on 4001 the spec is skipped. Run with one worker so projects share the mock:
 *   npx playwright test e2e/pendulum-showcase.spec.ts --workers=1
 *
 * With a real backend on 4001, build a storefront against another mock port:
 *   NEXT_PUBLIC_API_URL=http://localhost:4011 npx next build && npx next start -p 3100
 *   PENDULUM_MOCK_PORT=4011 PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/pendulum-showcase.spec.ts --workers=1
 */

test.describe.configure({ mode: "serial" });

let server: http.Server | null = null;
let mockReady = false;

/** Nothing answers on the port over IPv4 or IPv6 (a real backend may bind only one of them). */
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
    // Something else is on 4001: only continue if it is this fixture.
    const res = await fetch(`http://localhost:${MOCK_PORT}/campaign/slug/${CAMPAIGN_SLUG}`).catch(() => null);
    mockReady = !!res?.ok && (await res.json().catch(() => null))?.name === "Pendulum E2E";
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
        // Site-wide widgets (cart count...) call endpoints the fixture backend doesn't serve.
        if (message.type() === "error" && !/Failed to load resource|favicon|ERR_CONNECTION_REFUSED|Cart count error/i.test(message.text())) {
            errors.push(message.text());
        }
    });
    return errors;
}

/** Where the divider meets the bottom edge (0 = left edge, 1 = right edge), and the wire rotation. */
async function readDivider(section: Locator) {
    return section.evaluate((el: HTMLElement) => {
        // Left mask: top-left corner, the rope points, the foot under the weight, bottom-left corner.
        const pairs = [...el.style.getPropertyValue("--pl-cl").matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => Number(m[1]));
        return {
            foot: pairs.length >= 4 ? (pairs[pairs.length - 2] - 0.5) / el.clientWidth : NaN,
            rot: el.style.getPropertyValue("--pl-rot"),
            active: el.dataset.active ?? null,
        };
    });
}

async function sample(section: Locator, page: Page, ms: number, every = 90) {
    const samples: Awaited<ReturnType<typeof readDivider>>[] = [];
    for (let t = 0; t < ms; t += every) {
        samples.push(await readDivider(section));
        await page.waitForTimeout(every);
    }
    return samples;
}

async function openSection(page: Page, path: string) {
    await page.goto(path);
    const section = page.locator("section.pdl");
    await expect(section).toHaveCount(1);
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
    // JS has taken over from the server-rendered 50/50 split.
    await expect.poll(async () => (await readDivider(section)).foot).not.toBeNaN();
    return section;
}

const shot = (page: Page, name: string) =>
    page.screenshot({ path: `test-results/pendulum-${name}-${test.info().project.name}.png` });

test("campaign: full-screen section swings both ways and existing sections still render", async ({ page }) => {
    const errors = collectErrors(page);
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);

    await expect(page.getByText("E2E existing hero")).toBeVisible();
    await expect(page.getByText("E2E existing FAQ")).toBeAttached();

    const viewport = page.viewportSize()!;
    const box = (await section.boundingBox())!;
    expect(Math.abs(box.width - viewport.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(box.height - viewport.height)).toBeLessThanOrEqual(2);

    await expect(section.locator("h2", { hasText: "E2E left heading" })).toBeAttached();
    await expect(section.locator("h2", { hasText: "E2E right heading" })).toBeAttached();
    await expect(section.locator('img[alt="E2E left product"]')).toHaveCSS("object-fit", "contain");
    await expect(section.locator(".pdl-bgimg").first()).toHaveCSS("object-fit", "cover");

    await shot(page, "campaign-a");
    const samples = await sample(section, page, 3200);
    await shot(page, "campaign-b");
    const feet = samples.map((s) => s.foot);
    // The divider's foot crosses the centre both ways: each side takes over in turn.
    expect(Math.min(...feet)).toBeLessThan(0.42);
    expect(Math.max(...feet)).toBeGreaterThan(0.58);
    // The big first swing after the drop may sweep a little past the edge on narrow screens.
    expect(Math.min(...feet)).toBeGreaterThan(-0.3);
    expect(Math.max(...feet)).toBeLessThan(1.3);

    await page.waitForTimeout(700);
    await shot(page, "campaign-c");
    expect(errors).toEqual([]);
});

test("campaign: no pause button and no cap on the rope; no page strip under the section", async ({ page }) => {
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    await expect(section.getByRole("button")).toHaveCount(0);
    await expect(section.locator(".pdl-pivot")).toHaveCount(0);
    // Saved section spacing is ignored: the next section starts right at the bottom edge.
    const wrapper = section.locator("xpath=ancestor::section[1]");
    await expect(wrapper).toHaveCSS("padding-bottom", "0px");
    await expect(wrapper).toHaveCSS("padding-top", "0px");
    const a = (await readDivider(section)).rot;
    await page.waitForTimeout(300);
    expect((await readDivider(section)).rot).not.toBe(a);
});

test("campaign: CTA navigates client-side and the section re-mounts cleanly on back", async ({ page }) => {
    test.skip(test.info().project.name === "mobile", "Desktop/tablet layout shows both CTAs");
    const errors = collectErrors(page);
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    const cta = section.getByRole("link", { name: /E2E left button/ });
    await expect(cta).toHaveAttribute("href", "/policies/privacy");
    await cta.click();
    await expect(page).toHaveURL(/\/policies\/privacy$/);
    await expect(page.locator("section.pdl")).toHaveCount(0);
    await page.goBack();
    const again = page.locator("section.pdl");
    await expect(again).toHaveCount(1);
    await expect.poll(async () => (await readDivider(again)).foot).not.toBeNaN();
    const before = (await readDivider(again)).rot;
    await page.waitForTimeout(300);
    expect((await readDivider(again)).rot).not.toBe(before);
    expect(errors).toEqual([]);
});

test("mobile: text cross-fades to the larger side", async ({ page }) => {
    test.skip(test.info().project.name !== "mobile", "Narrow layout only");
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    await expect(section).toHaveAttribute("data-compact", "true");
    const samples = await sample(section, page, 3200);
    const actives = new Set(samples.map((s) => s.active));
    expect(actives.has("left")).toBe(true);
    expect(actives.has("right")).toBe(true);

    // Keyboard focus on a side's button holds that side's text in view.
    await section.getByRole("link", { name: /E2E left button/ }).focus();
    await expect(section.getByRole("link", { name: /E2E left button/ })).toBeVisible();
    await expect(section.getByRole("link", { name: /E2E right button/ })).toBeHidden();
    await shot(page, "mobile-left");
});

test("blog: block is full-bleed and swings; existing blocks still render", async ({ page }) => {
    const errors = collectErrors(page);
    const section = await openSection(page, `/blog/${BLOG_SLUG}`);
    // Both switches are off for this block: no drop, weight can't be grabbed.
    await expect(section).not.toHaveAttribute("data-drop", /.*/);
    await expect(section).not.toHaveAttribute("data-grab", /.*/);
    await expect(section.locator(".pdl-bob")).toHaveCSS("pointer-events", "none");
    await expect(page.getByText("E2E existing blog hero").first()).toBeVisible();
    await expect(page.getByText("E2E existing note")).toBeAttached();
    const box = (await section.boundingBox())!;
    expect(Math.abs(box.width - page.viewportSize()!.width)).toBeLessThanOrEqual(2);
    const feet = (await sample(section, page, 3000)).map((s) => s.foot);
    expect(Math.max(...feet) - Math.min(...feet)).toBeGreaterThan(0.15);
    // Article ends with the pendulum: "Keep reading" starts right at its bottom edge (no strip).
    const related = page.locator("section", { hasText: "More from the journal" });
    const relatedTop = (await related.boundingBox())!.y;
    expect(Math.abs(relatedTop - (box.y + box.height))).toBeLessThanOrEqual(1);
    // No drop: the set swing alone keeps the divider on screen.
    expect(Math.min(...feet)).toBeGreaterThan(0.03);
    expect(Math.max(...feet)).toBeLessThan(0.97);
    await shot(page, "blog");
    expect(errors).toEqual([]);
});

/**
 * The rope as drawn: its points (from the left mask, which traces the rope), its
 * bow away from a straight line (share of its length), the weight's distance
 * from the pivot (share of the rope length) and the swing angle.
 */
const readRope = (section: Locator) =>
    section.evaluate((el: HTMLElement) => {
        const pairs = [...el.style.getPropertyValue("--pl-cl").matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => [Number(m[1]) - 0.5, Number(m[2])]);
        const points = pairs.slice(1, -2);
        let length = 0;
        for (let i = 1; i < points.length; i++) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        const [ax, ay] = points[0];
        const [bx, by] = points[points.length - 1];
        const chord = Math.hypot(bx - ax, by - ay) || 1;
        let bow = 0;
        for (const [x, y] of points) bow = Math.max(bow, Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / chord);
        return { bob: { x: bx, y: by }, pivot: { x: ax, y: ay }, bow: bow / (length || 1), reach: chord / (length || 1), theta: -parseFloat(el.style.getPropertyValue("--pl-rot") || "0") };
    });

test("campaign: drops in on a slack, curving rope that snaps taut, then swings slower and slower", async ({ page }) => {
    const errors = collectErrors(page);
    // Record the rope every frame from the moment the drop starts (it takes under a second).
    await page.addInitScript(() => {
        const log: { t: number; bow: number; reach: number }[] = [];
        (window as unknown as { __rope: typeof log }).__rope = log;
        let t0 = 0;
        const watch = (now: number) => {
            const el = document.querySelector<HTMLElement>("section.pdl");
            if (el && !el.dataset.drop && el.style.getPropertyValue("--pl-cl")) {
                const pts = [...el.style.getPropertyValue("--pl-cl").matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map((m) => [Number(m[1]), Number(m[2])]).slice(1, -2);
                let length = 0;
                for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
                const [ax, ay] = pts[0];
                const [bx, by] = pts[pts.length - 1];
                const chord = Math.hypot(bx - ax, by - ay) || 1;
                let bow = 0;
                for (const [x, y] of pts) bow = Math.max(bow, Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / chord);
                if (!t0) t0 = now;
                // Rope length: full length once taut (the longest it has been).
                log.push({ t: now - t0, bow: bow / (length || 1), reach: chord });
            }
            requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
    });
    await page.goto(`/campaign/${CAMPAIGN_SLUG}`);
    const section = page.locator("section.pdl");
    await page.evaluate(() => window.scrollTo(0, 0));
    const belowFold = await section.evaluate((el) => el.getBoundingClientRect().top > window.innerHeight * 0.6);
    if (belowFold) {
        // Waits until it is on screen; rope and weight hidden at the pivot.
        await page.waitForTimeout(600);
        await expect(section).toHaveAttribute("data-drop", "pending");
        await expect(section.locator(".pdl-bob")).toHaveCSS("opacity", "0");
    }
    await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await expect(section).not.toHaveAttribute("data-drop", /.*/);
    await page.waitForTimeout(2500);
    const log = await page.evaluate(() => (window as unknown as { __rope: { t: number; bow: number; reach: number }[] }).__rope);
    const full = Math.max(...log.map((l) => l.reach));
    const falling = log.filter((l) => l.t < 900);
    const swinging = log.filter((l) => l.t > 1600);
    // Starts at the pivot, rope bunched up...
    expect(Math.min(...falling.map((l) => l.reach))).toBeLessThan(full * 0.25);
    // ...bends and curves while the weight falls...
    expect(Math.max(...falling.map((l) => l.bow))).toBeGreaterThan(0.04);
    // ...then pulls taut and stays nearly straight (a little flex) while swinging.
    expect(Math.min(...swinging.map((l) => l.reach))).toBeGreaterThan(full * 0.97);
    expect(Math.max(...swinging.map((l) => l.bow))).toBeLessThan(0.05);
    await expect(section.locator(".pdl-bob")).toHaveCSS("opacity", "1");
    await shot(page, "drop-taut");

    // Air resistance: each swing smaller than the one before.
    const swing = async (ms: number) => Math.max(...(await sample(section, page, ms, 60)).map((s) => Math.abs(s.foot - 0.5)));
    const early = await swing(2000);
    await page.waitForTimeout(5000);
    const later = await swing(2000);
    expect(later).toBeLessThan(early * 0.8);
    expect(later).toBeGreaterThan(0.005); // still moving
    expect(errors).toEqual([]);
});

test("campaign: comes to rest, then a pull and release starts it swinging again", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop", "Long wait: one project is enough");
    test.setTimeout(120_000);
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    // Friction brings it to a complete stop (and the animation loop stops with it).
    await expect(section).toHaveAttribute("data-settled", "true", { timeout: 80_000 });
    const rest = await readRope(section);
    expect(Math.abs(rest.bob.x - rest.pivot.x)).toBeLessThan(1.5);
    // Hangs low: the ball's bottom edge is 5% of the section height above the bottom.
    const ball = (await section.locator(".pdl-ball").boundingBox())!;
    const area = (await section.boundingBox())!;
    expect(Math.abs(area.y + area.height - (ball.y + ball.height) - area.height * 0.05)).toBeLessThan(3);
    // No cap drawn at the rope's top end.
    await expect(section.locator(".pdl-pivot")).toHaveCount(0);
    await page.waitForTimeout(400);
    expect((await readRope(section)).bob).toEqual(rest.bob);
    await shot(page, "rested");

    const bob = (await section.locator(".pdl-bob").boundingBox())!;
    const box = (await section.boundingBox())!;
    await page.mouse.move(bob.x + bob.width / 2, bob.y + bob.height / 2);
    await page.mouse.down();
    await expect(section).not.toHaveAttribute("data-settled", /.*/);
    await page.mouse.move(bob.x + bob.width / 2 - box.width * 0.2, bob.y, { steps: 10 });
    await page.waitForTimeout(300);
    await page.mouse.up();
    const feet = (await sample(section, page, 2500, 60)).map((s) => s.foot);
    expect(Math.max(...feet)).toBeGreaterThan(0.6);
});

test("campaign: the weight can be grabbed, pulled either way, released and thrown", async ({ page }) => {
    test.skip(test.info().project.name === "mobile", "Touch drag is covered on tablet");
    const errors = collectErrors(page);
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    await expect(section).toHaveAttribute("data-grab", "true");
    await page.waitForTimeout(1500); // drop done, rope taut
    const box = (await section.boundingBox())!;
    const bob = section.locator(".pdl-bob");
    const pivotX = box.x + box.width / 2;
    const ropeLength = async () => {
        const r = await readRope(section);
        return Math.hypot(r.bob.x - r.pivot.x, r.bob.y - r.pivot.y);
    };
    const length = await ropeLength();

    const grab = async () => {
        // The weight is moving: aim at where it is now, retry if it slipped away.
        for (let attempt = 0; attempt < 8; attempt++) {
            const at = (await bob.boundingBox())!;
            await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
            await page.mouse.down();
            if ((await section.getAttribute("data-dragging")) === "true") return;
            await page.mouse.up();
        }
        throw new Error("Could not grab the weight");
    };

    // 1. Held closer to the pivot than the rope is long: the weight sits under the
    //    pointer and the rope hangs slack and curved.
    await grab();
    const nearX = pivotX - box.width * 0.12;
    const nearY = box.y + length * 0.6;
    await page.mouse.move(nearX, nearY, { steps: 12 });
    await page.waitForTimeout(600);
    let rope = await readRope(section);
    expect(Math.abs(box.x + rope.bob.x - nearX)).toBeLessThan(6);
    expect(Math.abs(box.y + rope.bob.y - nearY)).toBeLessThan(6);
    expect(rope.bow).toBeGreaterThan(0.03);
    await shot(page, "grab-slack");

    // 2. Pulled further than the rope reaches: the rope goes taut towards the pointer.
    await page.mouse.move(box.x + box.width * 0.04, box.y + box.height * 0.97, { steps: 12 });
    await page.waitForTimeout(500);
    rope = await readRope(section);
    expect(rope.bow).toBeLessThan(0.02);
    expect(Math.abs(Math.hypot(rope.bob.x - rope.pivot.x, rope.bob.y - rope.pivot.y) - length)).toBeLessThan(length * 0.02);
    expect(rope.theta).toBeLessThan(-0.2);
    await shot(page, "grab-taut");

    // 3. Held still, then let go: it swings from where it was released, through
    //    the middle and out the other side.
    const pulledBy = Math.abs(rope.bob.x - rope.pivot.x) / box.width;
    await page.waitForTimeout(250);
    await page.mouse.up();
    await expect(section).not.toHaveAttribute("data-dragging", /.*/);
    const gentle = (await sample(section, page, 2200, 50)).map((s) => s.foot - 0.5);
    expect(Math.max(...gentle)).toBeGreaterThan(pulledBy * 0.5);

    // 4. Same spot, but thrown: faster and wider than letting go from rest.
    const fromRest = Math.max(...gentle.map(Math.abs));
    await grab();
    const throwY = box.y + length * 0.9;
    await page.mouse.move(pivotX - box.width * 0.12, throwY, { steps: 12 });
    await page.waitForTimeout(400);
    await page.mouse.move(pivotX + box.width * 0.02, throwY, { steps: 3 });
    await page.mouse.up();
    const thrown = (await sample(section, page, 2200, 50)).map((s) => Math.abs(s.foot - 0.5));
    // Released 2% right of the middle: let go from rest it would swing only ~0.02
    // either way; thrown, the momentum carries it much further.
    expect(Math.max(...thrown)).toBeGreaterThan(0.1);
    // Hard throws stay inside the section.
    expect(Math.max(...thrown)).toBeLessThan(0.5);
    expect(fromRest).toBeGreaterThan(0);
    expect(errors).toEqual([]);
});

test("tablet: the weight can be dragged by touch", async ({ page }) => {
    test.skip(test.info().project.name !== "tablet", "Touch device project only");
    const section = await openSection(page, `/campaign/${CAMPAIGN_SLUG}`);
    await page.waitForTimeout(1500);
    const box = (await section.boundingBox())!;
    // Real touch events through CDP: start on the weight, move right, hold, release.
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", x: number, y: number) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    // The weight is moving: touch where it is now, retry if it slipped away.
    let x0 = 0;
    let y0 = 0;
    for (let attempt = 0; attempt < 8; attempt++) {
        const bob = (await section.locator(".pdl-bob").boundingBox())!;
        x0 = bob.x + bob.width / 2;
        y0 = bob.y + bob.height / 2;
        await touch("touchStart", x0, y0);
        if ((await section.getAttribute("data-dragging")) === "true") break;
        await touch("touchEnd", x0, y0);
    }
    await expect(section).toHaveAttribute("data-dragging", "true");
    const x1 = box.x + box.width * 0.85;
    for (let i = 1; i <= 10; i++) await touch("touchMove", x0 + ((x1 - x0) * i) / 10, y0);
    await page.waitForTimeout(500);
    expect((await readRope(section)).theta).toBeGreaterThan(0.15);
    await touch("touchEnd", x1, y0);
    await expect(section).not.toHaveAttribute("data-dragging", /.*/);
});

test("unsafe data from the API is not rendered", async ({ page }) => {
    const section = await openSection(page, `/campaign/${INVALID_CAMPAIGN_SLUG}`);
    await expect(section.locator('a[href^="javascript"]')).toHaveCount(0);
    await expect(section.locator('a[href^="//"]')).toHaveCount(0);
    await expect(section.locator('img[src^="javascript"]')).toHaveCount(0);
    await expect(section.locator(".pdl-left .pdl-copy")).toHaveCSS("color", "rgb(254, 254, 254)");
    // Angle 500 is clamped: the divider foot stays on screen.
    const feet = (await sample(section, page, 1500)).map((s) => s.foot);
    expect(Math.min(...feet)).toBeGreaterThan(0.05);
    expect(Math.max(...feet)).toBeLessThan(0.95);
});

test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("no swing; phones get stacked sides", async ({ page }) => {
        const errors = collectErrors(page);
        await page.goto(`/campaign/${CAMPAIGN_SLUG}`);
        const section = page.locator("section.pdl");
        await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
        await page.waitForTimeout(300);
        const a = await readDivider(section);
        await page.waitForTimeout(600);
        expect((await readDivider(section)).rot).toBe(a.rot);
        await expect(section.getByRole("button")).toHaveCount(0);
        if (test.info().project.name === "mobile") {
            const box = (await section.boundingBox())!;
            expect(box.height).toBeGreaterThan(page.viewportSize()!.height);
            await expect(section.getByRole("link", { name: /E2E left button/ })).toBeVisible();
            await expect(section.getByRole("link", { name: /E2E right button/ })).toBeAttached();
        } else {
            await expect(section.getByRole("link", { name: /E2E left button/ })).toBeVisible();
        }
        await shot(page, "reduced");
        expect(errors).toEqual([]);
    });
});
