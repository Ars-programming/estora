// Captures full-page screenshots of every route at nine widths into docs/screenshots/.
// Usage: npm run build && npm run start -- -p 3100   (then, in a second terminal)
//        node scripts/screenshots.mjs [width ...]
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const OUT = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
const WIDTHS = process.argv.slice(2).map(Number);
const widths = WIDTHS.length > 0 ? WIDTHS : [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const routes = {
  home: "/",
  properties: "/properties",
  detail: "/properties/villa-almendra-marbella",
  about: "/about",
  contact: "/contact",
  favorites: "/favorites",
  "404": "/properties/unknown",
};

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "msedge" });
let problems = 0;
const report = (text) => {
  problems += 1;
  console.error(text);
};

for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: "reduce" });
  let label = "";
  page.on("pageerror", (error) => report(`${label}: page error: ${error.message}`));
  page.on("console", (message) => {
    const expected404 = label.startsWith("404") && message.text().includes("status of 404");
    if (message.type() === "error" && !expected404) report(`${label}: console error: ${message.text()}`);
  });

  for (const [name, path] of Object.entries(routes)) {
    label = `${name} @ ${width}`;
    await page.goto(BASE + path, { waitUntil: "load" });
    // Scroll through the page so lazy images load and reveal animations run.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 250) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 140));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle", { timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(900);

    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      broken: [...document.images].filter((img) => img.checkVisibility() && img.complete && img.naturalWidth === 0).length,
      // Cards further along a swipe carousel reveal when swiped to, so skip them.
      hidden: [...document.querySelectorAll("[data-reveal]")].filter(
        (el) => Number(getComputedStyle(el).opacity) < 0.99 && el.getBoundingClientRect().left < window.innerWidth,
      ).length,
    }));
    if (state.overflow > 0) report(`${label}: ${state.overflow}px horizontal overflow`);
    if (state.broken > 0) report(`${label}: ${state.broken} broken images`);
    if (state.hidden > 0) report(`${label}: ${state.hidden} sections never revealed`);
    await page.screenshot({ path: `${OUT}${name}-${width}.jpg`, fullPage: true, type: "jpeg", quality: 72, timeout: 90_000 });
  }
  await page.close();
  console.log(`${width}px done`);
}

await browser.close();
console.log(problems === 0 ? "No problems found." : `${problems} problem(s) found.`);
process.exitCode = problems > 0 ? 1 : 0;
