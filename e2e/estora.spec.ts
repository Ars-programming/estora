import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

const LISTING = "/properties/villa-almendra-marbella";
const FAVORITES_KEY = "estora:favorites:v1";

// Cache Components keeps visited routes mounted but hidden, so match visible nodes only.
const visible = (locator: Locator) => locator.filter({ visible: true });
const cards = (page: Page) => visible(page.getByTestId("property-card"));
const count = (page: Page) => visible(page.getByTestId("result-count"));
const cardNames = (page: Page) => cards(page).getByRole("heading").allTextContents();

/** Waits until React has hydrated, so early clicks and typing are not lost. */
async function open(page: Page, url: string) {
  const response = await page.goto(url);
  await page.waitForFunction(() => {
    const button = document.querySelector("header button");
    return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
  return response;
}

/** Waits until React controls this field, so typing into it is not lost on a slow computer. */
async function hydrated(locator: Locator) {
  await expect.poll(() => locator.evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactProps")))).toBe(true);
  return locator;
}

let problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems = [];
  // Only Firefox logs every blocked script by itself.
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", (event) => console.error(`blocked by the security policy: ${event.violatedDirective} ${event.blockedURI}`)));
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()} (${message.location().url})`);
  });
});

test.afterEach(() => {
  // When a page is left, Safari (WebKit) reports each background page fetch it cancels
  // as "due to access control checks". Visitors see nothing, so these are not problems.
  problems = problems.filter((problem) => !/_rsc=\S+ due to access control checks/.test(problem));
  expect(problems, "no console, page or hydration errors").toEqual([]);
});

test("1. homepage loads", async ({ page }) => {
  expect((await open(page, "/"))?.status()).toBe(200);
  await expect(page).toHaveTitle(/ESTORA/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Homes of rare");
  await expect(page.getByRole("search", { name: "Search properties" })).toBeVisible();
  for (const name of [/form of home/i, /experience we design for/i, /private conversation/i]) {
    await expect(page.getByRole("heading", { name })).toBeAttached();
  }
  expect(await page.getByTestId("property-card").count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByText("These are not reviews from real or verified clients.")).toBeAttached();
});

test("2. navigation works", async ({ page }) => {
  await open(page, "/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  for (const [label, path, heading] of [
    ["Properties", "/properties", /Residences for sale/],
    ["About", "/about", /exceptional homes/],
    ["Contact", "/contact", /Begin a conversation/],
    ["Home", "/", /Homes of rare/],
  ] as const) {
    await nav.getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(nav.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
  }
  await page.getByTestId("favorites-indicator").click();
  await expect(page).toHaveURL("/favorites");
});

test("3. properties page loads, paginates and opens directly on a page", async ({ page }) => {
  expect((await open(page, "/properties"))?.status()).toBe(200);
  await expect(count(page)).toHaveText("Showing 1–12 of 26 residences");
  await expect(cards(page)).toHaveCount(12);
  await page.getByRole("link", { name: "Page 3" }).click();
  await expect(page).toHaveURL("/properties?page=3");
  await expect(count(page)).toHaveText("Showing 25–26 of 26 residences");
  await page.reload();
  await expect(count(page)).toHaveText("Showing 25–26 of 26 residences");
});

test("4. search works", async ({ page }) => {
  await open(page, "/properties");
  await expect(cards(page)).toHaveCount(12);
  const search = page.getByRole("searchbox", { name: /search by residence/i });
  await search.fill("banus");
  await expect(page).toHaveURL("/properties?q=banus");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Puerto Banús Marina Apartment");

  await search.fill("pool");
  await expect(count(page)).toHaveText("Showing 1–12 of 18 residences");

  await search.fill("zzzz");
  await expect(page.getByTestId("empty-state")).toBeVisible();
  await page.getByTestId("empty-state").getByRole("button", { name: "Clear all filters" }).click();
  await expect(count(page)).toContainText("of 26");
  await expect(search).toHaveValue("");
});

test("4e. every filter can be reached in a short window", async ({ page, browserName }) => {
  for (const height of [500, 600, 768, 900, 1080]) {
    await page.setViewportSize({ width: 1366, height });
    await open(page, "/properties");
    const refine = page.getByRole("complementary", { name: "Refine" });
    await refine.getByLabel("Waterfront only").scrollIntoViewIfNeeded();
    await refine.getByLabel("Waterfront only").click();
    await expect(page).toHaveURL("/properties?waterfront=1");
    const panel = refine.locator("> div");
    const [visible, all] = await panel.evaluate((element) => [element.clientHeight, element.scrollHeight]);
    // Playwright's Firefox hides every scrollbar, so there is none to see there.
    if (all > visible && browserName === "chromium") await expect(panel, "shows a scrollbar").toHaveCSS("scrollbar-width", "thin");
    else expect(all).toBeGreaterThanOrEqual(visible);
  }
});

test("4b. the homepage search opens a filtered catalog", async ({ page }) => {
  await open(page, "/");
  await page.getByLabel("Location or residence").fill("Lisbon");
  await page.getByLabel("Buy or rent").selectOption("sale");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL("/properties?q=Lisbon&status=sale");
  await expect(count(page)).toContainText("Showing 1–");
  for (const text of await cards(page).allTextContents()) expect(text).toMatch(/For sale.*Lisbon/);
});

test("5. multiple filters work together, in the URL and through browser history", async ({ page }) => {
  await open(page, "/properties");
  const refine = page.getByRole("complementary", { name: "Refine" });
  await refine.getByText("Buy", { exact: true }).click();
  await expect(page).toHaveURL("/properties?status=sale");
  await refine.getByText("Villa", { exact: true }).click();
  await refine.getByLabel("Max price").selectOption("10000000");
  await refine.getByRole("group", { name: "Bedrooms" }).getByText("5+").click();
  await expect(page).toHaveURL("/properties?status=sale&type=villa&maxPrice=10000000&beds=5");
  await expect(count(page)).toHaveText("Showing 1–3 of 3 residences");
  expect((await cardNames(page)).sort()).toEqual(["Clifton Ocean Villa", "Villa Almendra", "Villa Mistral"]);

  await page.reload();
  await expect(count(page)).toHaveText("Showing 1–3 of 3 residences");

  await page.getByRole("button", { name: "Remove filter: Up to $10M" }).click();
  await expect(page).toHaveURL("/properties?status=sale&type=villa&beds=5");
  await expect(count(page)).toHaveText("Showing 1–5 of 5 residences");
  await page.goBack();
  await expect(count(page)).toHaveText("Showing 1–3 of 3 residences");
  await page.goForward();
  await expect(count(page)).toHaveText("Showing 1–5 of 5 residences");

  await refine.getByRole("button", { name: "Clear all" }).click();
  await expect(page).toHaveURL("/properties");
  await expect(count(page)).toContainText("of 26");
});

test("5b. choices made faster than the page redraws are all kept", async ({ page }) => {
  // Clicks everything at once, like quick taps on a slow phone.
  const clickAll = (selector: string, names: string[]) =>
    page.waitForFunction(([selector, names]) => {
      const found = [...document.querySelectorAll<HTMLElement>(selector)];
      const wanted = names.map((name) => found.find((element) => (element.getAttribute("aria-label") ?? element.textContent) === name));
      // The catalog can hydrate after the header does.
      if (!wanted.every((element) => element && Object.keys(element).some((key) => key.startsWith("__reactProps")))) return false;
      wanted.forEach((element) => element!.click());
      return true;
    }, [selector, names] as const);

  await open(page, "/properties");
  await clickAll("aside label", ["Buy", "Villa", "5+"]);
  await expect(page).toHaveURL("/properties?status=sale&type=villa&beds=5");
  await expect(count(page)).toHaveText("Showing 1–5 of 5 residences");

  // Until a choice is drawn, the router can put the search before it back in the address.
  await open(page, "/properties");
  await clickAll("aside label", ["Buy"]);
  await expect(page).toHaveURL("/properties?status=sale");
  await page.evaluate(() => {
    const click = (name: string) => [...document.querySelectorAll<HTMLElement>("aside label")].find((label) => label.textContent === name)!.click();
    const before = window.location.href;
    click("Villa");
    window.history.replaceState({ ...window.history.state, __NA: true }, "", before);
    click("5+");
  });
  await expect(page).toHaveURL("/properties?status=sale&type=villa&beds=5");
  await expect(count(page)).toHaveText("Showing 1–5 of 5 residences");

  await clickAll("[aria-label='Active filters'] button", ["Remove filter: For sale", "Remove filter: Villa"]);
  await expect(page).toHaveURL("/properties?beds=5");

  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/properties");
  await page.getByRole("button", { name: "Filters" }).click();
  await clickAll("#filters-drawer label", ["Rent", "Penthouse"]);
  await expect(page).toHaveURL("/properties?status=rent&type=penthouse");
});

test("6. sorting works", async ({ page }) => {
  await open(page, "/properties?status=sale");
  const prices = async () =>
    (await cards(page).allTextContents()).map((text) => Number(/\$(\d{1,3}(?:,\d{3})+)/.exec(text)?.[1].replaceAll(",", "")));
  const sort = page.getByLabel("Sort properties");
  await sort.selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect.poll(async () => (await prices())[0]).toBe(1_980_000);
  let list = await prices();
  expect(list).toEqual([...list].sort((a, b) => a - b));
  await sort.selectOption("price-desc");
  await expect.poll(async () => (await prices())[0]).toBe(14_800_000);
  list = await prices();
  expect(list).toEqual([...list].sort((a, b) => b - a));
  await sort.selectOption("newest");
  await expect(page).toHaveURL("/properties?status=sale");
  await expect(cards(page).first()).toContainText("Bayfront Modern Residence");
});

test("7. every property detail page loads", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>[^<]*?(\/properties\/[^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(paths).toHaveLength(26);
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(200);

  await open(page, LISTING);
  await expect(page).toHaveTitle("Villa Almendra, Marbella — ESTORA");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Villa Almendra");
  await expect(page.getByTestId("property-price")).toHaveText("$6,900,000");
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Villa Almendra");
  for (const name of ["Features", "Amenities", "Specifications", "Similar residences", "Request details"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeAttached();
  }
  await cards(page).first().getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Villa Almendra");
});

test("7b. visiting a second listing keeps its form labels correct", async ({ page }) => {
  await open(page, LISTING);
  await page.getByRole("textbox", { name: "Full name" }).fill("First listing");
  await cards(page).first().getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Villa Almendra");
  const duplicates = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("main [id]")].map((element) => element.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(duplicates).toEqual([]);
  await page.getByText("Full name", { exact: true }).filter({ visible: true }).click();
  await expect(page.getByRole("textbox", { name: "Full name" })).toBeFocused();
  await page.getByRole("link", { name: "Request details" }).click();
  await expect(page.getByRole("heading", { name: "Request details" })).toBeInViewport();
});

test("8. gallery works with mouse and keyboard", async ({ page }) => {
  await open(page, LISTING);
  const trigger = page.getByRole("button", { name: "Open photo 2 of 6 in full screen" });
  await trigger.click();
  const lightbox = page.getByRole("dialog", { name: "Villa Almendra photo gallery" });
  const counter = page.getByTestId("lightbox-counter");
  await expect(lightbox).toBeVisible();
  await expect(counter).toHaveText("2 / 6");
  await lightbox.getByRole("button", { name: "Next photo", exact: true }).click();
  await expect(counter).toHaveText("3 / 6");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(counter).toHaveText("6 / 6");
  await lightbox.getByRole("button", { name: "Show photo 4" }).click();
  await expect(counter).toHaveText("4 / 6");
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("9. favorites persist after refresh", async ({ page }) => {
  await open(page, "/properties");
  const card = cards(page).first();
  const name = (await card.getByRole("heading").textContent()) ?? "";
  await card.getByRole("button", { name: `Save ${name} to favorites` }).click();
  await expect(page).toHaveURL("/properties");
  await expect(page.getByTestId("favorites-count")).toHaveText("1");

  await page.reload();
  await expect(page.getByTestId("favorites-count")).toHaveText("1");
  await expect(cards(page).first().getByRole("button", { pressed: true })).toBeVisible();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]").length, FAVORITES_KEY)).toBe(1);

  await page.getByTestId("favorites-indicator").click();
  await expect(visible(page.getByTestId("favorites-total"))).toHaveText("1 saved residence");
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole("link", { name: "View details" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await page.goBack();
  await page.locator("main").getByRole("button", { name: `Remove ${name} from favorites` }).last().click();
  await expect(page.getByTestId("favorites-empty")).toBeVisible();
});

test("10. contact validation works, and a valid message is saved once", async ({ page }) => {
  await open(page, "/contact");
  const form = page.getByTestId("contact-form");
  await form.getByRole("button", { name: /send message/i }).click();
  await expect(form.getByRole("alert")).toHaveText(/4 highlighted fields/);
  await expect(form.getByLabel("Full name")).toBeFocused();
  await form.getByLabel("Full name").fill("Ada Example");
  await form.getByLabel("Email").fill("not-an-email");
  await form.getByLabel("Subject").fill("A viewing");
  await form.getByLabel("Message").fill("I would like to learn more, please.");
  await form.getByRole("button", { name: /send message/i }).click();
  await expect(form.getByText("Please enter a valid email address.")).toBeVisible();

  const posts: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET") posts.push(request.url()); });
  await form.getByLabel("Email").fill("ada@estora.example");
  await form.getByRole("button", { name: /send message/i }).click();
  await expect(page.getByTestId("form-status")).toContainText("nothing has been reserved");
  expect(posts).toHaveLength(1);
  expect(page.url()).not.toContain("ada");
});

test("11. inquiry validation works", async ({ page }) => {
  await open(page, LISTING);
  const form = page.getByTestId("inquiry-form");
  await expect(form.getByLabel("Property")).toHaveValue("villa-almendra-marbella");
  await form.getByLabel("Phone").fill("abc");
  await form.getByLabel("Property").selectOption("");
  await form.getByLabel("Message").fill("Hi");
  await form.getByRole("button", { name: /send inquiry/i }).click();
  await expect(form.getByRole("alert")).toHaveText(/5 highlighted fields/);
  await form.getByLabel("Full name").fill("Ada Example");
  await form.getByLabel("Email").fill("ada@estora.example");
  await form.getByLabel("Phone").fill("");
  await form.getByLabel("Property").selectOption("villa-almendra-marbella");
  await form.getByLabel("Message").fill("I would like to learn more, please.");
  await form.getByRole("button", { name: /send inquiry/i }).click();
  await expect(page.getByTestId("form-status")).toContainText("nothing has been reserved");
});

test.describe("mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("12. mobile navigation works", async ({ page }) => {
    await open(page, "/");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.tap();
    const menu = page.getByRole("dialog", { name: "Site menu" });
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.tap();
    await menu.getByRole("link", { name: /Properties/ }).tap();
    await expect(page).toHaveURL("/properties");
    await expect(menu).toBeHidden();
  });

  test("12b. mobile filter drawer works", async ({ page }) => {
    await open(page, "/properties");
    await page.getByRole("button", { name: "Filters" }).tap();
    const drawer = page.getByRole("dialog", { name: "Refine" });
    await drawer.getByText("Rent", { exact: true }).tap();
    await drawer.getByText("Penthouse", { exact: true }).tap();
    await drawer.getByRole("button", { name: "Show 2" }).tap();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL("/properties?status=rent&type=penthouse");
    await expect(cards(page)).toHaveCount(2);
  });

  test("12c. mobile gallery swipes between photos", async ({ page }) => {
    await open(page, LISTING);
    const gallery = page.getByTestId("property-gallery");
    await gallery.getByRole("button", { name: "Next photo" }).tap();
    await expect(gallery.getByText("2 / 6")).toBeVisible();
    await gallery.getByRole("button", { name: "Open photo 2 of 6 in full screen" }).tap();
    await expect(page.getByTestId("lightbox-counter")).toHaveText("2 / 6");
  });
});

test("4c. a shared search link arrives already filtered", async ({ request }) => {
  // The server's own HTML, before any JavaScript runs: no other homes may appear.
  const html = await (await request.get("/properties?type=penthouse&status=rent")).text();
  const body = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  const links = new Set([...body.matchAll(/href="\/properties\/([a-z0-9-]+)"/g)].map((match) => match[1]));
  expect([...links].sort()).toEqual(["la-croisette-penthouse-cannes", "thames-wharf-penthouse-london"]);
});

test("4d. one search is one step back", async ({ page }) => {
  await open(page, "/properties");
  const before = await page.evaluate(() => history.length);
  const search = await hydrated(page.getByRole("searchbox", { name: /search by residence/i }));
  await search.fill("villa");
  await expect(page).toHaveURL("/properties?q=villa");
  await search.press("Enter");
  await search.press("Enter");
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  await page.goBack();
  await expect(page).toHaveURL("/properties");
  await expect(search).toHaveValue("");
});

test("6b. rents are never ranked against sale prices", async ({ page }) => {
  await open(page, "/properties?sort=price-asc");
  await expect(cards(page).first()).toContainText("$1,980,000");
  await expect(page.getByText("Homes for sale first, then monthly rentals.")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Refine" }).getByLabel("Max price")).toBeDisabled();
});

test("7c. share copies the listing link", async ({ page, context, browserName }) => {
  // Only Chromium lets a test read the clipboard. Elsewhere, note what the page copies.
  const isReadable = browserName === "chromium";
  if (isReadable) await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  else await page.addInitScript(() => {
    navigator.clipboard.writeText = async (text) => void (document.documentElement.dataset.copied = text);
  });
  await open(page, LISTING);
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
  const copied = await page.evaluate((read) => (read ? navigator.clipboard.readText() : document.documentElement.dataset.copied), isReadable);
  expect(copied).toBe(`http://localhost:3100${LISTING}`);
});

test("9b. clearing favorites can be undone", async ({ page }) => {
  await open(page, "/properties");
  for (const i of [0, 1]) await cards(page).nth(i).getByRole("button").click();
  await page.getByTestId("favorites-indicator").click();
  await page.getByRole("button", { name: "Clear all favorites" }).click();
  await expect(page.getByTestId("favorites-empty")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(visible(page.getByTestId("favorites-total"))).toHaveText("2 saved residences");
});

test("10b. an old confirmation is gone when you come back", async ({ page }) => {
  await open(page, "/contact");
  await page.getByLabel("Full name").fill("Ada Example");
  await page.getByTestId("contact-form").getByLabel("Email").fill("ada@estora.example");
  await page.getByLabel("Subject").fill("A viewing");
  await page.getByRole("textbox", { name: "Message" }).fill("I would like to learn more, please.");
  await page.getByRole("button", { name: /send message/i }).click();
  await expect(page.getByTestId("form-status")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Primary" });
  await nav.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL("/about");
  await nav.getByRole("link", { name: "Contact" }).click();
  await expect(page.getByTestId("contact-form")).toBeVisible();
});

test("16. keyboard focus is visible in the search fields", async ({ page }) => {
  await open(page, "/");
  for (const id of ["hero-q", "hero-status", "hero-type"]) {
    await page.locator(`#${id}`).focus();
    const ring = await page.locator(`#${id}`).evaluate((el) => getComputedStyle(el.parentElement!).outlineStyle);
    expect(ring, id).toBe("solid");
  }
});

const AXE = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
for (const width of [390, 1280]) {
  test(`17. no accessibility violations at ${width}px`, async ({ page }) => {
    // Eight whole pages, scrolled slowly: more than the usual 30 seconds on a slow computer.
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/properties", LISTING, "/about", "/contact", "/favorites", "/privacy", "/project"]) {
      await page.goto(path);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 60));
        }
      });
      await page.waitForTimeout(1200);
      await page.evaluate(AXE);
      const found = await page.evaluate(async () => {
        const { violations } = await (window as unknown as { axe: { run(): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run();
        return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`);
      });
      expect(found, path).toEqual([]);
    }
  });
}

test.describe("404", () => {
  test.afterEach(() => {
    // Chromium logs the expected 404 document itself as a console error.
    problems = problems.filter((problem) => !problem.includes("status of 404"));
  });

  for (const path of ["/properties/unknown", "/properties/%E0%A4%A", "/does-not-exist"]) {
    test(`13. unknown address ${path} shows the 404 page`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("not in the collection");
      await page.getByRole("link", { name: "Browse properties" }).click();
      await expect(page).toHaveURL("/properties");
    });
  }
});

test("14. sitemap, robots and social metadata are served", async ({ page, request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect((await request.get("/opengraph-image")).headers()["content-type"]).toBe("image/png");
  for (const path of ["/", "/properties", "/about", "/contact", LISTING]) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute("href", new RegExp(`${path === "/" ? "" : path}/?$`));
    for (const property of ["og:title", "og:description", "og:image"]) {
      await expect(page.locator(`meta[property="${property}"]`).first(), `${path} ${property}`).toHaveAttribute("content", /.+/);
    }
    expect(await page.locator("h1").count(), `${path} h1 count`).toBe(1);
  }
});

for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  test(`15. no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/properties", LISTING, "/about", "/contact", "/favorites", "/privacy", "/project"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}
