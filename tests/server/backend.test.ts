// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";
import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import { auditLog, formLimits, inquiries, inquiryNotes, properties, propertyImages, user } from "@/db/schema";
import { seedProperties } from "@/db/seed";
import { propertySchema, type PropertyInput } from "@/lib/property-form";
import type { Actor } from "@/server/access";

const holder = vi.hoisted(() => ({ db: null as unknown, ip: "203.0.113.1", after: vi.fn() }));
vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));
vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": holder.ip }) }));
vi.mock("next/server", () => ({ after: holder.after, connection: async () => {} }));

const owner: Actor = { id: "owner", name: "Olive", email: "o@example.com", role: "owner", twoFactorEnabled: true, mustChangePassword: false };
const editor: Actor = { ...owner, id: "editor", name: "Eve", email: "e@example.com", role: "editor" };

const FORM = {
  name: "Casa Nova", slug: "", summary: "A quiet house by the sea.", city: "Porto", country: "Portugal", address: "Rua Um 1 (fictional)",
  price: "1200000", status: "sale", type: "house", availability: "available", bedrooms: "3", bathrooms: "2", area: "180", plotArea: "", yearBuilt: "2020", parking: "1",
  description: "First paragraph.\r\n\r\nSecond\nparagraph.", features: "Pool\n\n Garden ", amenities: "Lift",
};
const input = (change: Partial<Record<keyof typeof FORM | "featured", string>> = {}): PropertyInput => propertySchema.parse({ ...FORM, ...change });

let db: Db;
let listings: typeof import("@/server/listings");
let site: typeof import("@/server/properties");
let inbox: typeof import("@/server/inquiries");
let forms: typeof import("@/server/public-forms");

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/unused");
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-that-is-long-enough-for-tests");
  vi.stubEnv("CLIENT_IP_HEADER", "X-Real-IP");
  const { createTestDb } = await import("./test-db");
  holder.db = db = await createTestDb();
  await seedProperties(db);
  for (const { id, name, email, role } of [owner, editor]) await db.insert(user).values({ id, name, email, role });
  listings = await import("@/server/listings");
  site = await import("@/server/properties");
  inbox = await import("@/server/inquiries");
  forms = await import("@/server/public-forms");
});

const findBySlug = async (slug: string) => (await db.select().from(properties).where(eq(properties.slug, slug)))[0];

describe("every admin page and action checks who is asking", () => {
  const files = (readdirSync("src/app/admin/(panel)", { recursive: true }) as string[]).map((file) => `src/app/admin/(panel)/${file.replaceAll("\\", "/")}`);

  it.each(files.filter((file) => file.endsWith("page.tsx")))("%s", (file) => {
    expect(readFileSync(file, "utf8")).toMatch(/export default async function \w+\([^)]*\) \{\s+(const [^=]+ = )?await require(Admin|Owner)\(\);/);
  });

  it.each(files.filter((file) => file.endsWith("actions.ts")))("%s", (file) => {
    const source = readFileSync(file, "utf8");
    const actions = source.match(/export async function/g) ?? [];
    const guarded = source.match(/export async function \w+\([^]*?\): Promise<Result> \{\r?\n  return as(Admin|Owner)\(/g) ?? [];
    expect(actions.length).toBeGreaterThan(0);
    expect(guarded).toHaveLength(actions.length);
  });
});

describe("property form", () => {
  it("turns text into facts", () => {
    expect(input()).toMatchObject({ price: 1_200_000, plotArea: null, waterfront: false, description: ["First paragraph.", "Second\nparagraph."], features: ["Pool", "Garden"] });
  });
  it.each(["$1,200,000", "1 200 000", "1200000"])("understands the price %s", (price) => expect(input({ price }).price).toBe(1_200_000));
  it.each([
    ["price", { price: "1.5" }],
    ["price", { price: "1,5" }],
    ["price", { price: "12,34,567" }],
    ["price", { price: "0" }],
    ["price", { price: "99999999999" }],
    ["slug", { slug: "Has Spaces" }],
    ["availability", { availability: "rented" }],
    ["availability", { status: "rent", availability: "sold" }],
    ["type", { type: "castle" }],
    ["features", { features: " \n " }],
    ["name", { name: " " }],
  ])("rejects a bad %s: %o", (field, change) => {
    const result = propertySchema.safeParse({ ...FORM, ...change });
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain(field);
  });
});

describe("properties", () => {
  it("shows the public exactly the 26 seeded listings", async () => {
    const { PROPERTIES } = await import("@/data/properties");
    expect(await site.loadPublished()).toEqual([...PROPERTIES].sort((a, b) => a.id.localeCompare(b.id)));
  });

  it("keeps drafts private until they have a photo and are published", async () => {
    const id = await listings.createListing(editor, input());
    const isPublic = async () => (await site.loadPublished()).some((p) => p.name === "Casa Nova");
    expect(await isPublic()).toBe(false);
    expect(await site.resolveSlug("casa-nova-porto")).toBeNull();
    await expect(listings.setPublication(editor, id, "published")).rejects.toThrow("at least one photo");
    await listings.addImage(editor, id, "/media/11111111-1111-4111-8111-111111111111");
    await listings.setPublication(editor, id, "published");
    expect(await isPublic()).toBe(true);
    await listings.setPublication(editor, id, "archived");
    expect(await isPublic()).toBe(false);
  });

  it("shows uploaded photos of published homes only", async () => {
    const src = "/media/22222222-2222-4222-8222-222222222222";
    const id = await listings.createListing(editor, input({ name: "Casa Secreta" }));
    await listings.addImage(editor, id, src);
    expect(await site.isPublicPhoto(src)).toBe(false);
    await listings.setPublication(editor, id, "published");
    expect(await site.isPublicPhoto(src)).toBe(true);
    await listings.setPublication(editor, id, "archived");
    expect(await site.isPublicPhoto(src)).toBe(false);
  });

  it("gives a second home with the same name its own address", async () => {
    const id = await listings.createListing(editor, input());
    expect((await listings.getListing(id))?.slug).toBe("casa-nova-porto-2");
    await expect(listings.createListing(editor, input({ slug: "casa-nova-porto" }))).rejects.toThrow("Another property");
  });

  it("redirects old addresses, and takes one back if it is restored", async () => {
    const home = await findBySlug("villa-almendra-marbella");
    const facts = (slug: string) => ({ ...input({ slug }), name: home.name });
    await listings.updateListing(editor, home.id, 1, facts("villa-new"));
    expect(await site.resolveSlug("villa-almendra-marbella")).toBe("villa-new");
    expect(await site.getListingPage("villa-almendra-marbella")).toEqual({ property: null, movedTo: "villa-new" });
    expect((await site.getListingPage("villa-new")).property?.slug).toBe("villa-new");
    await expect(listings.createListing(editor, input({ slug: "villa-almendra-marbella" }))).rejects.toThrow("Another property");
    await listings.updateListing(editor, home.id, 2, facts("villa-almendra-marbella"));
    expect(await site.resolveSlug("villa-new")).toBe("villa-almendra-marbella");
    expect(await site.resolveSlug("villa-almendra-marbella")).toBe("villa-almendra-marbella");
  });

  it("refuses a save based on an old copy", async () => {
    const home = await findBySlug("villa-mistral-cannes");
    await listings.updateListing(owner, home.id, 1, input({ name: "Olive's edit" }));
    await expect(listings.updateListing(editor, home.id, 1, input({ name: "Eve's edit" }))).rejects.toThrow("Someone else saved");
    expect((await listings.getListing(home.id))?.name).toBe("Olive's edit");
  });

  it("undoes everything when a save fails halfway", async () => {
    const home = await findBySlug("villa-aspro-mykonos");
    const before = await db.$count(auditLog);
    await expect(listings.updateListing(owner, home.id, 1, { ...input({ slug: "villa-aspro-two" }), price: -5 })).rejects.toThrow();
    expect(await site.resolveSlug("villa-aspro-two")).toBeNull();
    expect(await db.$count(auditLog)).toBe(before);
  });

  it("reorders photos, keeps one on a published home, and ignores other homes' photos", async () => {
    const home = await findBySlug("villa-lucerna-como");
    const other = (await listings.getListing((await findBySlug("villa-aspro-mykonos")).id))!;
    const { images } = (await listings.getListing(home.id))!;
    await listings.saveImages(editor, home.id, [images[1].id, other.images[0].id], [images[2], images[0], ...images.slice(3), { id: other.images[1].id, alt: "hijacked" }].map(({ id, alt }) => ({ id, alt })));
    const after = (await listings.getListing(home.id))!.images.map((image) => image.id);
    expect(after).toEqual([images[2], images[0], ...images.slice(3)].map((image) => image.id));
    expect((await listings.getListing(other.id))!.images).toEqual(other.images);
    await expect(listings.saveImages(editor, home.id, after, [])).rejects.toThrow("at least one photo");

    // Two people editing the photos: the second is told, and a photo added meanwhile is kept.
    const opened = (await listings.getListing(home.id))!.images.map(({ id, alt }) => ({ id, alt }));
    const added = await listings.addImage(editor, home.id, "/media/33333333-3333-4333-8333-333333333333");
    await listings.saveImages(editor, home.id, [], [...opened].reverse(), opened);
    expect((await listings.getListing(home.id))!.images.map((image) => image.id)).toContain(added.id);
    await expect(listings.saveImages(owner, home.id, [], opened.map((image) => ({ ...image, alt: "Mine" })), opened)).rejects.toThrow("Someone else changed");
    await listings.saveImages(editor, home.id, [added.id], opened);
    expect((await listings.getListing(home.id))!.images).toHaveLength(after.length);
  });

  it("lets only an owner delete, and only what is archived", async () => {
    const { id } = await findBySlug("belgravia-mews-house-london");
    await expect(listings.deleteListing(owner, id)).rejects.toThrow("Archive this property");
    await listings.setPublication(editor, id, "archived");
    await expect(listings.deleteListing(editor, id)).rejects.toThrow("Only an owner");
    await listings.deleteListing(owner, id);
    expect(await listings.getListing(id)).toBeNull();
    expect(await db.$count(propertyImages, eq(propertyImages.propertyId, id))).toBe(0);
  });

  it("shows each listing's own cover in the admin list", async () => {
    const { rows } = await listings.listListings({ q: "villa lucerna", page: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0].cover).toBe((await listings.getListing(rows[0].id))!.images[0].src);
  });

  it("finds homes by any words, in any order", async () => {
    const all = await db.select().from(properties);
    const find = async (q: string) => (await listings.listListings({ q, page: 1 })).total;
    const count = (test: (row: (typeof all)[number]) => boolean) => all.filter(test).length;
    expect(await find("villa dubai")).toBe(await find("DUBAI villa"));
    expect(await find("villa dubai")).toBeGreaterThan(0);
    expect(await find("for rent")).toBe(count((row) => row.status === "rent"));
    const [{ price, name }] = all;
    expect((await listings.listListings({ q: `$${price.toLocaleString("en-US")}`, page: 1 })).rows.map((row) => row.name)).toContain(name);
  });

  it("filters and sorts, and never shows a page that does not exist", async () => {
    const all = await db.select().from(properties);
    const rent = await listings.listListings({ q: "", page: 1, status: "rent", type: "apartment", sort: "price-low" });
    expect(rent.total).toBe(all.filter((row) => row.status === "rent" && row.type === "apartment").length);
    const { rows } = await listings.listListings({ q: "", page: 1, min: 1_000_000, max: 5_000_000, sort: "price-high" });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.price >= 1_000_000 && row.price <= 5_000_000)).toBe(true);
    expect(rows.map((row) => row.price)).toEqual(rows.map((row) => row.price).sort((a, b) => b - a));
    expect(await listings.listListings({ q: "", page: 1, min: 99_999_999_999 })).toMatchObject({ total: 0, page: 1, rows: [] });
    const far = await listings.listListings({ q: "", page: 99 });
    expect(far.page).toBe(Math.ceil(far.total / listings.PAGE_SIZE));
    expect(far.rows.length).toBeGreaterThan(0);
  });

  it("previews a draft without publishing it", async () => {
    const id = await listings.createListing(editor, input({ name: "Casa Oculta" }));
    expect(await site.loadForPreview(id)).toMatchObject({ name: "Casa Oculta", images: [] });
    expect((await site.loadPublished()).some((home) => home.name === "Casa Oculta")).toBe(false);
    expect(readFileSync("src/app/admin/preview/[id]/page.tsx", "utf8")).toMatch(/await requireAdmin\(\);\s+const \{ id \}/);
  });

  it("searches safely", async () => {
    const find = async (q: string) => (await listings.listListings({ q, page: 1 })).total;
    expect(await find("LISBON")).toBe(3);
    expect(await find("%")).toBe(0);
    expect(await find("'; drop table properties; --")).toBe(0);
  });
});

describe("inquiries", () => {
  const contact = { name: "Ada Example", email: "ada@estora.example", subject: "A viewing", message: "I would like to learn more, please." };
  const inquiry = { name: contact.name, email: contact.email, phone: "+1 202 555 0100", property: "palm-crescent-villa-dubai", message: contact.message };
  const submission = () => ({ submissionId: crypto.randomUUID(), website: "" });

  beforeEach(async () => {
    await db.delete(inquiries);
    await db.delete(formLimits);
    holder.after.mockClear();
    holder.ip = "203.0.113.1";
  });

  it("saves a message once, however often it is retried", async () => {
    const once = submission();
    expect(await forms.sendContact(contact, once)).toEqual({ ok: true });
    expect(await forms.sendContact(contact, once)).toEqual({ ok: true });
    const rows = await db.select().from(inquiries);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ...contact, kind: "contact", status: "new", propertyId: null });
    expect(holder.after).toHaveBeenCalledTimes(1);
  });

  it("links an inquiry to its listing, and refuses listings that are not public", async () => {
    expect(await forms.sendInquiry(inquiry, submission())).toEqual({ ok: true });
    const [row] = await db.select().from(inquiries);
    expect(row).toMatchObject({ kind: "property", propertyLabel: expect.stringContaining("Palm Crescent Villa (EST-"), phone: inquiry.phone });
    expect(await forms.sendInquiry({ ...inquiry, property: "casa-nova-porto" }, submission())).toMatchObject({ ok: false });
  });

  it("checks everything again on the server", async () => {
    for (const bad of [{ ...contact, email: "nope" }, { ...contact, message: "short" }, { ...contact, message: "x".repeat(2001) }, null, "text", { ...contact, name: { $ne: "" } }]) {
      expect(await forms.sendContact(bad as never, submission())).toMatchObject({ ok: false });
    }
    expect(await forms.sendContact(contact, { submissionId: "1", website: "" })).toMatchObject({ ok: false });
    expect(await forms.sendContact(contact, undefined as never)).toMatchObject({ ok: false });
    expect(await db.$count(inquiries)).toBe(0);
  });

  it("quietly ignores robots", async () => {
    expect(await forms.sendContact(contact, { ...submission(), website: "http://spam.example" })).toEqual({ ok: true });
    expect(await db.$count(inquiries)).toBe(0);
  });

  it("limits each visitor without storing their address", async () => {
    for (let i = 0; i < 8; i += 1) expect((await forms.sendContact(contact, submission())).ok).toBe(true);
    expect(await forms.sendContact(contact, submission())).toMatchObject({ ok: false, message: expect.stringContaining("hour") });
    expect(JSON.stringify(await db.select().from(formLimits))).not.toContain("203.0.113.1");
    holder.ip = "203.0.113.2";
    expect((await forms.sendContact(contact, submission())).ok).toBe(true);
    await db.update(formLimits).set({ resetAt: new Date(Date.now() - 1000) });
    holder.ip = "203.0.113.1";
    expect((await forms.sendContact(contact, submission())).ok).toBe(true);
  });

  it("can be assigned, noted and deleted, without naming the customer in the log", async () => {
    await forms.sendContact(contact, submission());
    const [{ id }] = await db.select().from(inquiries);
    await inbox.updateInquiry(editor, id, { status: "in_progress", assignedTo: editor.id });
    await inbox.addNote(editor, id, "Called back.");
    expect(await inbox.getInquiry(id)).toMatchObject({ status: "in_progress", assignedTo: editor.id, notes: [{ authorName: "Eve", body: "Called back." }] });
    expect((await inbox.listInquiries({ q: "more ada", status: "in_progress", page: 1 })).rows).toMatchObject([{ id, assignee: "Eve" }]);
    expect(await inbox.deleteInquiry(owner, id)).toBe(true);
    expect(await db.$count(inquiryNotes)).toBe(0);
    expect(await inbox.addNote(editor, id, "Too late")).toBe(false);
    expect(JSON.stringify(await db.select().from(auditLog))).not.toMatch(/ada/i);
  });

  it("deletes old ones only if asked to", async () => {
    await forms.sendContact(contact, submission());
    await forms.sendContact(contact, submission());
    const [old] = await db.select().from(inquiries);
    await db.update(inquiries).set({ createdAt: new Date(Date.now() - 31 * 24 * 3600_000) }).where(eq(inquiries.id, old.id));
    expect(await inbox.deleteOldInquiries()).toBe(0);
    const { GET } = await import("@/app/api/cleanup/route");
    const call = (authorization?: string) => GET(new Request("http://localhost/api/cleanup", { headers: authorization ? { authorization } : {} }));
    const { env } = await import("@/server/env");
    env().INQUIRY_KEEP_DAYS = "30";
    // Off without a secret, and closed to anyone who does not know it.
    expect((await call("Bearer undefined")).status).toBe(401);
    env().CRON_SECRET = "c".repeat(32);
    for (const wrong of [undefined, "Bearer wrong", "c".repeat(32)]) expect((await call(wrong)).status).toBe(401);
    expect(await (await call(`Bearer ${"c".repeat(32)}`)).json()).toEqual({ deleted: 1 });
    env().CRON_SECRET = undefined;
    env().INQUIRY_KEEP_DAYS = undefined;
    const left = await db.select().from(inquiries);
    expect(left).toHaveLength(1);
    expect(left[0].id).not.toBe(old.id);
  });

  it("survives the person it was assigned to leaving", async () => {
    await db.insert(user).values({ id: "temp", name: "Tom", email: "t@example.com" });
    await forms.sendContact(contact, submission());
    const [{ id }] = await db.select().from(inquiries);
    await inbox.updateInquiry(owner, id, { status: "new", assignedTo: "temp" });
    await inbox.addNote({ ...editor, id: "temp", name: "Tom" }, id, "Mine.");
    await db.delete(user).where(and(eq(user.id, "temp")));
    expect(await inbox.getInquiry(id)).toMatchObject({ assignedTo: null, notes: [{ authorName: "Tom", authorId: null }] });
  });
});

describe("photo uploads", () => {
  const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#888" } });

  it("makes three sizes and removes hidden data", async () => {
    const { prepareImage } = await import("@/server/images");
    const original = await picture(3000, 2000).withExif({ IFD0: { Copyright: "secret" }, IFD3: { GPSLatitude: "51/1 30/1 0/1" } }).jpeg().toBuffer();
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const sizes = await prepareImage(original);
    expect(sizes.map(({ width }) => width)).toEqual([640, 1280, 2400]);
    for (const { width, data } of sizes) {
      const meta = await sharp(data).metadata();
      expect(meta).toMatchObject({ format: "webp", width });
      expect(meta.exif).toBeUndefined();
    }
  });

  it("refuses anything that is not a suitable photo", async () => {
    const { prepareImage } = await import("@/server/images");
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><script>alert(1)</script></svg>');
    for (const [bytes, message] of [
      [Buffer.alloc(0), "empty"],
      [Buffer.from("<html>not a photo</html>"), "not a photo"],
      [svg, "JPEG, PNG or WebP"],
      [await picture(300, 300).png().toBuffer(), "too small"],
      [Buffer.alloc(5 * 1024 * 1024), "too large"],
      [(await picture(1200, 900).jpeg().toBuffer()).subarray(0, 900), "not a photo"],
    ] as const) {
      await expect(prepareImage(bytes)).rejects.toThrow(message);
    }
  });

  it("never reads outside its folder", async () => {
    const { readImage } = await import("@/server/storage");
    for (const name of ["../../package.json", "..%2f.env", "package.json", "11111111-1111-4111-8111-111111111111-640.webp/../x"]) expect(await readImage(name)).toBeNull();
  });
});
