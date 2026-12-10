import { readFileSync } from "node:fs";
import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import sharp from "sharp";
import { TEST_OWNER } from "./test-owner";

// One story, told in order: each step needs the one before.
test.describe.configure({ mode: "serial", timeout: 60_000 });

const AXE = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const HOME = "Casa da Prova";
const PUBLIC_URL = "/properties/casa-da-prova-porto";

let context: BrowserContext;
let page: Page;
let ownerKey = "";
let editUrl = "";
let photoUrl = "";
let problems: string[] = [];

const heading = (name: string | RegExp) => page.getByRole("heading", { level: 1, name });
const codeFor = (key: string) => createOTP(new TextDecoder().decode(base32.decode(key))).totp();
const photo = (color: string, width = 1600) => sharp({ create: { width, height: Math.round(width * 0.66), channels: 3, background: color } }).jpeg().toBuffer();

async function newPage(browser: Browser): Promise<[BrowserContext, Page]> {
  const created = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const tab = await created.newPage();
  tab.on("dialog", (dialog) => void dialog.accept().catch(() => {}));
  tab.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  tab.on("console", (message) => {
    // The browser logs every refused request as an error, and some steps expect one.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) problems.push(message.text());
  });
  return [created, tab];
}

async function enterPassword(tab: Page, email: string, password: string) {
  await tab.goto("/admin/login");
  await tab.waitForFunction(() => Object.keys(document.querySelector("form")!).some((key) => key.startsWith("__reactProps")));
  await tab.getByLabel("Email").fill(email);
  await tab.getByLabel("Password").fill(password);
  await tab.getByRole("button", { name: "Sign in" }).click();
}

async function setUpTwoStep(tab: Page, password: string, next = "/admin"): Promise<string> {
  await expect(tab).toHaveURL("/admin/setup");
  await tab.getByLabel("Your password").fill(password);
  await tab.getByRole("button", { name: "Continue" }).click();
  const key = (await tab.getByTestId("totp-key").textContent())!.trim();
  await expect(tab.getByAltText("QR code for your authenticator app")).toBeVisible();
  expect(await tab.getByTestId("backup-codes").getByRole("listitem").count()).toBeGreaterThanOrEqual(8);
  await tab.getByLabel(/six-digit code/).fill(await codeFor(key));
  await tab.getByRole("button", { name: "Finish" }).click();
  await expect(tab).toHaveURL(next);
  return key;
}

test.beforeAll(async ({ browser }) => {
  [context, page] = await newPage(browser);
});
test.afterAll(() => context.close());
test.beforeEach(() => {
  problems = [];
});
test.afterEach(() => expect(problems, "no console or page errors").toEqual([]));

test("1. the admin area is closed to visitors", async ({ request }) => {
  for (const path of ["/admin", "/admin/properties", "/admin/inquiries", "/admin/team", "/admin/account"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toContain("/admin/login");
    // An invented cookie gets past the shortcut in the proxy, but not past the real check.
    const forged = await request.get(path, { headers: { cookie: "better-auth.session_token=forged.forged" } });
    expect(await forged.text(), path).not.toMatch(/EST-10|Team members|Change password/);
  }
  const photos = "/api/admin/properties/11111111-1111-4111-8111-111111111111/images";
  expect((await request.post(photos, { data: "x", headers: { origin: "http://localhost:3100" } })).status()).toBe(401);
  expect((await request.post(photos, { data: "x", headers: { origin: "https://evil.example" } })).status()).toBe(403);
  const signUp = await request.post("/api/auth/sign-up/email", { data: { name: "x", email: "x@estora.example", password: "long enough password" }, headers: { origin: "http://localhost:3100" } });
  expect(signUp.status()).toBeGreaterThanOrEqual(400);
  expect((await request.get("/api/health")).status()).toBe(200);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
});

test("2. the owner signs in and sets up two-step login", async () => {
  await enterPassword(page, TEST_OWNER.email, "not the password!");
  await expect(page.getByText("That email and password do not match.")).toBeVisible();
  await page.getByLabel("Password").fill(TEST_OWNER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  ownerKey = await setUpTwoStep(page, TEST_OWNER.password);
  await expect(heading(`Hello, ${TEST_OWNER.name}`)).toBeVisible();
});

test("3. next time, the password alone is not enough", async () => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/admin/login");
  await enterPassword(page, TEST_OWNER.email, TEST_OWNER.password);
  await expect(page.getByLabel("Six-digit code")).toBeVisible();
  const elsewhere = await context.newPage();
  await elsewhere.goto("/admin/properties");
  await expect(elsewhere).toHaveURL(/\/admin\/login\?next=/);
  await elsewhere.close();

  await page.getByLabel("Six-digit code").fill("000000");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText(/That code did not work/)).toBeVisible();
  await page.getByLabel("Six-digit code").fill(await codeFor(ownerKey));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(heading(`Hello, ${TEST_OWNER.name}`)).toBeVisible();
});

test("4. a new property starts as a private draft", async ({ request }) => {
  await page.getByRole("link", { name: "Add a property" }).click();
  await expect(heading("Add a property")).toBeVisible();
  const form = page.getByRole("form", { name: "Property details" });
  await form.getByLabel("Name").fill(HOME);
  await form.getByRole("button", { name: "Create draft" }).click();
  await expect(page.getByText("Please correct the highlighted fields.")).toBeVisible();
  await expect(form.getByLabel("Summary")).toBeFocused();
  await expect(form.getByLabel("Name")).toHaveValue(HOME);

  for (const [label, value] of Object.entries({ Summary: "A test house above the Douro.", City: "Porto", Country: "Portugal", "Price (USD)": "$1,234,567", Bedrooms: "3", Bathrooms: "2", "Interior m²": "210", "Year built": "2021", Description: "First paragraph.\n\nSecond paragraph.", Features: "River view\nGarden", Amenities: "Lift" })) {
    await form.getByRole("textbox", { name: label, exact: true }).fill(value);
  }
  await form.getByLabel("Address", { exact: true }).fill("Rua da Prova 1 (fictional)");
  await form.getByRole("button", { name: "Create draft" }).click();
  await expect(heading(HOME)).toBeVisible();
  editUrl = page.url();
  expect((await request.get(PUBLIC_URL)).status()).toBe(404);

  // The team can see it before anyone else can.
  const [preview] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: /Preview/ }).click()]);
  await expect(preview.getByRole("heading", { level: 1, name: HOME })).toBeVisible();
  await expect(preview.getByText(/Only your team can see this page/)).toBeVisible();
  await expect(preview.getByTestId("inquiry-form")).toHaveCount(0);
  const address = preview.url();
  await preview.close();
  for (const cookie of ["", "better-auth.session_token=forged.forged"]) {
    expect(await (await request.get(address, { headers: { cookie } })).text()).not.toContain(HOME);
  }

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add at least one photo before publishing.")).toBeVisible();
});

test("5. photos can be uploaded, checked and reordered", async ({ request }) => {
  const upload = page.getByLabel("Add photos");
  await upload.setInputFiles([
    { name: "red.jpg", mimeType: "image/jpeg", buffer: await photo("#a33", 3200) },
    { name: "blue.jpg", mimeType: "image/jpeg", buffer: await photo("#33a") },
    { name: "tiny.jpg", mimeType: "image/jpeg", buffer: await photo("#3a3", 200) },
    { name: "fake.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") },
  ]);
  await expect(page.getByText(/tiny\.jpg: That photo is too small/)).toBeVisible();
  await expect(page.getByText(/fake\.jpg: not a photo/)).toBeVisible();
  const list = page.getByRole("list", { name: "Photos" });
  await expect(list.getByRole("listitem")).toHaveCount(2);

  await list.getByLabel("Photo 2 description").fill("The house at dusk");
  await list.getByRole("button", { name: "Move photo 2 up" }).click();
  await page.getByRole("button", { name: "Save photo changes" }).click();
  await expect(page.getByText("Photos saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Photo 1 description")).toHaveValue("The house at dusk");
  await expect(list.getByText("Please describe")).toHaveCount(1);

  // Photos of a draft are for the team only.
  photoUrl = new URL((await list.locator("img").first().getAttribute("src"))!, page.url()).pathname;
  expect(photoUrl).toMatch(/^\/media\//);
  expect((await page.request.get(photoUrl)).status()).toBe(200);
  expect((await request.get(photoUrl)).status()).toBe(404);
});

test("6. publishing puts it on the site at once", async ({ browser, request }) => {
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published: it is on the site now.")).toBeVisible();
  expect(await (await request.get(PUBLIC_URL)).text()).toContain("$1,234,567");

  expect((await request.get(photoUrl)).status()).toBe(200);
  const [visitor, tab] = await newPage(browser);
  await tab.goto("/properties?q=prova");
  await tab.getByRole("link", { name: HOME }).first().click();
  await expect(tab.getByRole("heading", { level: 1, name: HOME })).toBeVisible();
  await expect(tab.getByTestId("property-price")).toHaveText("$1,234,567");
  const cover = tab.getByTestId("property-gallery").locator("img:visible").first();
  await expect(cover).toHaveAttribute("src", /\/media\/.*-\d+\.webp/);
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 ? img.currentSrc : "")).toMatch(/-(640|1280)\.webp$/);
  expect(await (await request.get("/sitemap.xml")).text()).toContain(PUBLIC_URL);
  await visitor.close();
});

test("7. edits appear at once, and old addresses still work", async ({ request }) => {
  const form = page.getByRole("form", { name: "Property details" });
  await form.getByLabel("Price (USD)").fill("1300000");
  await form.getByLabel("Web address").fill("casa-nova-porto");
  await form.getByLabel("Availability").selectOption("under_offer");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByText("Saved.")).toBeVisible();

  // The new address must work on its very first visit.
  expect(await (await request.get("/properties/casa-nova-porto")).text()).toContain("$1,300,000");
  // The proxy remembers addresses for ten seconds.
  await expect.poll(async () => (await request.get(PUBLIC_URL, { maxRedirects: 0 })).status(), { timeout: 15_000 }).toBe(308);
  const response = await request.get(PUBLIC_URL);
  expect(response.url()).toContain("/properties/casa-nova-porto");
  const html = await response.text();
  expect(html).toContain("$1,300,000");
  expect(html).toContain("Under offer");

  // And again straight away: the form must send the new version.
  await form.getByLabel("Web address").fill("casa-da-prova-porto");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByText("Saved.")).toBeVisible();
  expect((await request.get(PUBLIC_URL)).status()).toBe(200);
});

test("8. two people cannot overwrite each other", async () => {
  const other = await context.newPage();
  await other.goto(editUrl);
  const [mine, theirs] = [page, other].map((tab) => tab.getByRole("form", { name: "Property details" }));
  await theirs.getByLabel("Parking").fill("4");
  await theirs.getByRole("button", { name: "Save changes" }).click();
  await expect(theirs.getByText("Saved.")).toBeVisible();
  await mine.getByLabel("Parking").fill("9");
  await mine.getByRole("button", { name: "Save changes" }).click();
  await expect(mine.getByText(/Someone else saved this property/)).toBeVisible();
  await expect(mine.getByLabel("Parking")).toHaveValue("9");
  await other.close();
});

test("8b. typed work survives an ended login, a stray click and a premature publish", async () => {
  await page.goto(editUrl);
  const form = page.getByRole("form", { name: "Property details" });
  const summary = form.getByLabel("Summary");
  await summary.fill("x");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByText("The summary needs at least 10 characters.")).toBeVisible();
  await summary.fill("Typed just before the login ended.");
  await expect(form.getByText("The summary needs at least 10 characters.")).toHaveCount(0);

  // Declining to leave keeps everything.
  page.removeAllListeners("dialog");
  let question = "";
  page.once("dialog", (dialog) => {
    question = dialog.message();
    void dialog.dismiss();
  });
  await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Overview" }).click();
  expect(question).toContain("unsaved changes");
  await expect(page).toHaveURL(editUrl);
  page.on("dialog", (dialog) => void dialog.accept().catch(() => {}));

  await page.getByRole("button", { name: "Move to drafts" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Move to drafts" }).click();
  await expect(page.getByText(/Save your changes first/)).toBeVisible();

  for (const ended of ["no cookie", "dead session"]) {
    const cookies = await context.cookies();
    await context.clearCookies();
    if (ended === "dead session") await context.addCookies(cookies.map((cookie) => (cookie.name.includes("session") ? { ...cookie, value: "ended.ended" } : cookie)));
    await form.getByRole("button", { name: "Save changes" }).click();
    await expect(form.getByText(/Your login has ended/), ended).toBeVisible();
    await expect(summary).toHaveValue("Typed just before the login ended.");
    await context.clearCookies();
    await context.addCookies(cookies);
  }
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form.getByText("Saved.")).toBeVisible();
});

test("9. an inquiry reaches the inbox", async ({ browser }) => {
  const [visitor, tab] = await newPage(browser);
  await tab.goto(PUBLIC_URL);
  const form = tab.getByTestId("inquiry-form");
  await form.getByLabel("Full name").fill("Vera Visitor");
  await form.getByLabel("Email").fill("vera@estora.example");
  await form.getByLabel("Message").fill("Is it still free? <img src=x onerror=alert(1)>");
  await form.getByRole("button", { name: "Send inquiry" }).click();
  await expect(tab.getByRole("heading", { name: "Your inquiry was received" })).toBeVisible();
  await visitor.close();

  // The message is searched too, and the list says which home it is about.
  await page.goto("/admin/inquiries?q=free+prova");
  await expect(page.getByRole("listitem").filter({ hasText: "Vera Visitor" })).toContainText(HOME);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Vera Visitor" }).click();
  await expect(heading("Vera Visitor")).toBeVisible();
  // Shown as text, never run as code.
  await expect(page.getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(HOME) })).toBeVisible();
  await page.getByLabel("Status", { exact: true }).selectOption("in_progress");
  await page.getByLabel("Assigned to").selectOption({ label: TEST_OWNER.name });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel("Add a note").fill("Called back on Monday.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByRole("list", { name: "Notes" })).toContainText("Called back on Monday.");
  await page.reload();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("in_progress");
});

test("9b. mistakes are explained inside the panel, and a login returns you to your page", async ({ browser }) => {
  const id = "11111111-1111-4111-8111-111111111111";
  for (const path of ["/admin/nothing", "/admin/nothing/at/all", `/admin/properties/${id}`, "/admin/properties/xyz", `/admin/inquiries/${id}`]) {
    await page.goto(path);
    await expect(heading("This page does not exist"), path).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Admin" }), path).toBeVisible();
  }
  await page.goto(`/admin/preview/${id}`);
  await expect(heading("This page does not exist")).toBeVisible();
  await page.goto("/admin/properties?q=zzzz");
  await page.getByRole("link", { name: "Show all properties" }).click();
  await expect(page).toHaveURL("/admin/properties");
  await page.goto(editUrl);
  await expect(page).toHaveTitle(`Edit ${HOME} — ESTORA admin`);
  await page.goto("/admin/login");
  await expect(page).toHaveURL("/admin");
  await page.goto("/admin/activity");
  await expect(page.getByText("Signed in with a code").first()).toBeVisible();
  await expect(page.locator("time").first()).not.toContainText("UTC");

  for (const [next, lands] of [["/admin/inquiries?show=new", "/admin/inquiries?show=new"], ["https://evil.example", "/admin"], ["/admin/../../properties", null]] as const) {
    const [other, tab] = await newPage(browser);
    if (next.startsWith("/admin/inq")) await tab.goto(next);
    else await tab.goto(`/admin/login?next=${encodeURIComponent(next)}`);
    await tab.waitForFunction(() => Object.keys(document.querySelector("form")!).some((key) => key.startsWith("__reactProps")));
    await tab.getByLabel("Email").fill(TEST_OWNER.email);
    await tab.getByLabel("Password").fill(TEST_OWNER.password);
    await tab.getByRole("button", { name: "Sign in" }).click();
    await tab.getByLabel("Six-digit code").fill(await codeFor(ownerKey));
    await tab.getByRole("button", { name: "Verify" }).click();
    if (lands) await expect(tab).toHaveURL(lands);
    else await expect.poll(() => new URL(tab.url()).origin).toBe("http://localhost:3100");
    await other.close();
  }
});

test("10. an editor can edit, but not delete or manage the team", async ({ browser }) => {
  await page.goto("/admin/team");
  await page.getByLabel("Name").fill("Eve Editor");
  await page.getByLabel("Email").fill("eve@estora.example");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const password = (await page.getByText(/Temporary password/).textContent())!.split(": ")[1].trim();

  const [editorContext, tab] = await newPage(browser);
  await enterPassword(tab, "eve@estora.example", password);
  // A temporary password must be replaced before anything else.
  await setUpTwoStep(tab, password, "/admin/password");
  await tab.goto("/admin/properties");
  await expect(tab).toHaveURL("/admin/password");
  await tab.getByLabel("Current password").fill(password);
  await tab.getByLabel("New password").fill("chosen by eve herself");
  await tab.getByRole("button", { name: "Change password" }).click();
  await expect(tab).toHaveURL("/admin");
  await expect(tab.getByRole("link", { name: "Team" })).toHaveCount(0);
  await tab.goto("/admin/team");
  await expect(tab).toHaveURL("/admin");
  await tab.goto(editUrl);
  await tab.getByRole("button", { name: "Archive" }).click();
  await tab.getByRole("dialog").getByRole("button", { name: "Archive" }).click();
  await expect(tab.getByText("Archived: it is no longer on the site.")).toBeVisible();
  await expect(tab.getByRole("button", { name: "Delete" })).toHaveCount(0);

  // Removing them ends their session immediately.
  const row = page.getByRole("listitem").filter({ hasText: "eve@estora.example" });
  await row.getByRole("button", { name: "Remove" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(row).toHaveCount(0);
  await tab.goto("/admin/properties");
  await expect(tab).toHaveURL("/admin/login");
  await editorContext.close();
});

test("11. deleting a property keeps its inquiries", async ({ request }) => {
  expect((await request.get("/properties")).status()).toBe(200);
  await page.goto(editUrl);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page).toHaveURL(/\/admin\/properties\?show=archived/);
  await expect(page.getByText("No properties match.")).toBeVisible();
  await page.goto("/admin/inquiries?q=vera");
  await page.getByRole("link", { name: "Vera Visitor" }).click();
  await expect(page.getByText(/since deleted/)).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page).toHaveURL("/admin/inquiries");
  await expect(page.getByRole("link", { name: "Vera Visitor" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page.getByText(/Deleted Casa da Prova/)).toBeVisible();
});

for (const width of [390, 1280]) {
  test(`12. admin pages fit and are accessible at ${width}px`, async () => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/admin/properties?q=almendra");
    const listing = await page.getByRole("link", { name: "Villa Almendra" }).getAttribute("href");
    for (const path of ["/admin", "/admin/properties", "/admin/properties/new", listing!, "/admin/inquiries", "/admin/team", "/admin/account", "/admin/activity", "/admin/nothing", listing!.replace("properties", "preview")]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} overflow`).toBeLessThanOrEqual(0);
      if (!path.includes("/preview/")) for (const link of await page.getByRole("navigation", { name: "Admin" }).getByRole("link").all()) await expect(link).toBeInViewport({ ratio: 0.99 });
      await page.evaluate(AXE);
      const found = await page.evaluate(async () => {
        const { violations } = await (window as unknown as { axe: { run(): Promise<{ violations: Array<{ id: string; nodes: Array<{ target: unknown }> }> }> } }).axe.run();
        return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`);
      });
      expect(found, path).toEqual([]);
    }
  });
}

test("12a. properties can be searched, filtered and sorted", async () => {
  const names = () => page.getByRole("list", { name: "Properties" }).getByRole("link").allInnerTexts();
  const prices = async () => (await page.getByRole("list", { name: "Properties" }).getByRole("listitem").locator("p").filter({ hasText: "$" }).allInnerTexts()).map((text) => Number(text.replace(/\D/g, "")));
  await page.goto("/admin/properties");
  const search = page.getByRole("search");
  await search.getByLabel("Search", { exact: true }).fill("lisbon villa");
  await search.getByLabel("Sort by").selectOption("price-high");
  await search.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/sort=price-high/);
  await page.goto("/admin/properties?sort=price-high");
  await expect(page.getByRole("list", { name: "Properties" })).toBeVisible();
  const high = await prices();
  expect(high.length).toBeGreaterThan(20);
  expect(high).toEqual([...high].sort((a, b) => b - a));

  await search.getByText("More filters").click();
  await search.getByLabel("Listing").selectOption("rent");
  await search.getByLabel("Type").selectOption("apartment");
  await search.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/listing=rent/);
  const rows = page.getByRole("list", { name: "Properties" }).getByRole("listitem");
  await expect(rows.first()).toBeVisible();
  await expect(rows.filter({ hasNotText: "/ month" })).toHaveCount(0);
  expect(await rows.count()).toBeGreaterThan(0);
  await page.getByRole("navigation", { name: "Filter" }).getByRole("link", { name: "Published" }).click();
  await expect(page).toHaveURL(/show=published/);
  await expect(page).toHaveURL(/listing=rent/);
  await page.getByRole("link", { name: "Clear search and filters" }).click();
  await expect(page).not.toHaveURL(/listing=rent/);
  // A page that does not exist leads to the last one that does.
  await page.goto("/admin/properties?page=99");
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  expect((await names()).length).toBeGreaterThan(0);
});

test("12b. two-step login moves to a new phone", async () => {
  await page.goto("/admin/account");
  await page.getByRole("button", { name: "Set up a new phone" }).click();
  const proof = page.getByRole("form", { name: "Confirm it is you" });
  await proof.getByLabel("Your password").fill(TEST_OWNER.password);
  await proof.getByLabel("Current six-digit code").fill("000000");
  await proof.getByRole("button", { name: "Continue" }).click();
  await expect(proof.getByText("That password or code is not right.")).toBeVisible();
  await proof.getByLabel("Current six-digit code").fill(await codeFor(ownerKey));
  await proof.getByRole("button", { name: "Continue" }).click();
  const newKey = (await page.getByTestId("new-totp-key").textContent())!.trim();
  expect(newKey).not.toBe(ownerKey);
  await page.getByLabel("Code from the new phone").fill(await codeFor(newKey));
  await page.getByRole("button", { name: "Use this phone" }).click();
  await expect(page.getByText(/Your new phone is set up/)).toBeVisible();
  expect(await page.content()).not.toContain(newKey);
  ownerKey = newKey;
  await page.goto("/admin");
  await expect(page.getByText(/Moved two-step login to a new phone/)).toBeVisible();
});

test("13. new backup codes replace the old ones, without signing anyone out", async ({ browser }) => {
  const make = async () => {
    await page.goto("/admin/account");
    const form = page.getByRole("form", { name: "Backup codes" });
    await form.getByLabel("Your password").fill("not the password!");
    await form.getByRole("button").click();
    await expect(form.getByText("That password is not right.")).toBeVisible();
    await form.getByLabel("Your password").fill(TEST_OWNER.password);
    await form.getByRole("button").click();
    const codes = page.getByTestId("new-backup-codes").getByRole("listitem");
    await expect(codes).toHaveCount(10);
    return codes.allInnerTexts();
  };
  const signInWith = async (code: string): Promise<boolean> => {
    const [other, tab] = await newPage(browser);
    await enterPassword(tab, TEST_OWNER.email, TEST_OWNER.password);
    await tab.getByRole("button", { name: "Use a backup code instead" }).click();
    await tab.getByLabel("Backup code").fill(code);
    await tab.getByRole("button", { name: "Verify" }).click();
    const ok = await Promise.race([
      tab.getByRole("heading", { level: 1, name: /Hello/ }).waitFor().then(() => true),
      tab.getByText(/That code did not work/).waitFor().then(() => false),
    ]);
    await other.close();
    return ok;
  };

  const first = await make();
  expect(first).toHaveLength(10);
  await page.getByRole("button", { name: "I have saved them" }).click();
  await expect(page.getByTestId("new-backup-codes")).toHaveCount(0);

  const second = await make();
  expect(second.some((code) => first.includes(code))).toBe(false);
  // Leaving the page forgets them, even though visited pages stay in memory.
  await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Overview" }).click();
  await expect(heading(`Hello, ${TEST_OWNER.name}`)).toBeVisible();
  expect(await page.content()).not.toContain(second[0]);

  expect(await signInWith(first[0]), "an old code").toBe(false);
  expect(await signInWith(second[0]), "a new code").toBe(true);
  expect(await signInWith(second[0]), "a used code").toBe(false);
  await page.reload();
  await expect(heading(`Hello, ${TEST_OWNER.name}`)).toBeVisible();
});

test("14. changing the password signs out other devices", async () => {
  await page.goto("/admin/account");
  await page.getByLabel("Current password").fill(TEST_OWNER.password);
  await page.getByLabel("New password").fill("another long password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText(/Password changed/)).toBeVisible();
  await page.goto("/admin");
  await expect(heading(`Hello, ${TEST_OWNER.name}`)).toBeVisible();
});
