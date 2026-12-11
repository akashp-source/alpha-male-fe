# Browser testing for animated pages (shared reference)

Compiling is not success. Every creative page/component is checked in a real browser with
Playwright (`@playwright/test`, config in `playwright.config.ts`, specs in `e2e/`).

## Commands

- `npm run test:e2e` — runs `e2e/` against `npm run dev` (started automatically, or reused
  if already running on :3000) in three projects: `desktop` (1440×900), `tablet`
  (iPad gen 7), `mobile` (Pixel 7).
- `npx playwright test e2e/<file>.spec.ts --project=mobile` — one file, one device.
- `npx playwright show-report` — HTML report with screenshots/traces.
- Dynamic pages need the backend (`NEXT_PUBLIC_API_URL`, default `http://localhost:4001`).
  If it isn't running, say so; don't fake data in production code. For deterministic tests,
  intercept backend calls made **in the browser** with `page.route()`; server-component
  fetches can't be intercepted this way, so test them against a running backend or a
  local preview route the user approves.

## Checklist per page

1. **Render**: page loads at all three projects; no `pageerror`; no `console.error`
   (collect with `page.on("console")`); no failed requests for media/models.
2. **Scroll**: scroll in steps (`page.mouse.wheel(0, 400)` + short `waitForTimeout`) and
   screenshot key moments (`start`, `mid-pin`, `end`). Check pinned sections release, and that
   nothing overlaps or leaves blank gaps.
3. **Dynamic content**: verify headings/media come from the API response (compare text),
   sections follow backend `order`, disabled/unknown sections are absent, invalid config
   falls back safely.
4. **Route changes**: navigate away and back with client navigation (`page.click` on a link),
   then scroll — no duplicated triggers (pin spacers count stays constant), no errors,
   `ScrollTrigger.getAll().length` returns to baseline (expose only in dev if needed).
5. **Reduced motion**: `test.use({ reducedMotion: "reduce" })` — content fully visible and
   readable without animation, no pinned scroll-jacking.
6. **Performance smoke**: `page.evaluate` a short rAF loop to estimate FPS during scroll on
   desktop; check that 3D/physics canvases are not created on mobile when the fallback is set;
   check `document.querySelectorAll("canvas").length` after route change.
7. **Layout shift**: no visible jump when media loads (screenshot before/after
   `waitForLoadState("networkidle")`).
8. **Screenshots**: save to `test-results/` and look at them (Read the PNGs). Fix visual
   problems and re-run before reporting done.

## Example spec pattern

```ts
import { test, expect } from "@playwright/test";

test("campaign story scrolls without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto("/campaign/some-slug");
  await expect(page.locator("h1")).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(150);
  }
  await page.screenshot({ path: `test-results/story-${test.info().project.name}.png`, fullPage: false });
  expect(errors).toEqual([]);
});
```

Report results honestly: what was tested, on which projects, what failed, and what couldn't
be tested (e.g. backend not running).
