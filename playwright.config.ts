import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests for rendered pages (animations, dynamic API content, route changes).
 * See .claude/creative/browser-testing.md for the checklist.
 *
 * Starts `npm run dev` on :3000 (or reuses one already running). Pages that load
 * product/campaign data also need the backend at NEXT_PUBLIC_API_URL.
 * Only Chromium is installed (`npx playwright install chromium`), so every
 * project runs on Chromium, including the iPad viewport.
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT || 3000);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
    testDir: "./e2e",
    outputDir: "./test-results",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL: BASE_URL,
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
    },
    projects: [
        { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
        { name: "tablet", use: { ...devices["iPad (gen 7)"], browserName: "chromium" } },
        { name: "mobile", use: { ...devices["Pixel 7"] } },
    ],
    webServer: process.env.PLAYWRIGHT_BASE_URL
        ? undefined
        : {
            command: "npm run dev",
            url: BASE_URL,
            reuseExistingServer: true,
            timeout: 180_000,
        },
});
