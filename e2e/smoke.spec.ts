import { expect, test } from "@playwright/test";

/**
 * Baseline browser check: a static page renders on desktop, tablet and mobile
 * without uncaught errors, and survives a scroll. Uses a policy page because
 * it doesn't depend on the product backend.
 */
test("policy page renders and scrolls without page errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/policies/privacy");
    await expect(page.locator("h1").first()).toBeVisible();

    for (let i = 0; i < 4; i++) {
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(120);
    }

    await page.screenshot({ path: `test-results/smoke-${test.info().project.name}.png` });
    expect(errors).toEqual([]);
});
