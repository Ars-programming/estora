import { defineConfig } from "@playwright/test";

const PORT = 3100;
const browser = (["firefox", "webkit"] as const).find((name) => name === process.env.PW_BROWSER);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses the Edge that ships with Windows, so no browser download is needed.
    // Elsewhere: PW_CHANNEL=chrome, or PW_CHANNEL=chromium after `npx playwright install chromium`.
    // PW_BROWSER=firefox or webkit (Safari) tests those, after `npx playwright install firefox webkit`.
    ...(browser ? { browserName: browser } : { channel: process.env.PW_CHANNEL ?? "msedge" }),
    viewport: { width: 1280, height: 900 },
    contextOptions: { reducedMotion: "reduce" },
    screenshot: "only-on-failure",
  },
  // The admin story adds and removes a listing, which would confuse the public tests.
  projects: [
    { name: "site", testMatch: "estora.spec.ts" },
    { name: "admin", testMatch: "admin.spec.ts", dependencies: ["site"] },
  ],
  webServer: {
    command: "npm run preview -- --test",
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    // E2E_REUSE=1 tests a site you started yourself, for example on a real PostgreSQL.
    reuseExistingServer: process.env.E2E_REUSE === "1",
  },
});
