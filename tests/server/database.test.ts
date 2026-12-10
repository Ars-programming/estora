// @vitest-environment node
import { asc, eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { PROPERTIES } from "@/data/properties";
import type { Db } from "@/db";
import { inquiries, properties, propertyImages } from "@/db/schema";
import { seedProperties } from "@/db/seed";
import { parseEnv } from "@/server/env";
import { createTestDb } from "./test-db";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
  await seedProperties(db);
});

const draft = { slug: "test-home", name: "Test", summary: "s", city: "c", country: "c", address: "a", price: 1, status: "sale", type: "villa", bedrooms: 1, bathrooms: 1, area: 1, yearBuilt: 2000, description: [], features: [], amenities: [] } satisfies typeof properties.$inferInsert;

describe("seed", () => {
  it("stores all 26 listings with every fact unchanged", async () => {
    for (const { id, images, createdAt, plotArea, ...facts } of PROPERTIES) {
      const [row] = await db.select().from(properties).where(eq(properties.reference, id));
      expect(row).toMatchObject({ ...facts, plotArea: plotArea ?? null, listedOn: createdAt, publication: "published", availability: "available" });
      const stored = await db.select({ src: propertyImages.src, alt: propertyImages.alt }).from(propertyImages).where(eq(propertyImages.propertyId, row.id)).orderBy(asc(propertyImages.position));
      expect(stored).toEqual(images);
    }
    expect(await db.$count(properties)).toBe(26);
  });

  it("adds nothing and undoes no edits when run again", async () => {
    await db.update(properties).set({ name: "Edited" }).where(eq(properties.reference, "EST-1001"));
    expect(await seedProperties(db)).toBe(0);
    const [row] = await db.select().from(properties).where(eq(properties.reference, "EST-1001"));
    expect(row.name).toBe("Edited");
    expect(await db.$count(propertyImages)).toBe(PROPERTIES.reduce((sum, p) => sum + p.images.length, 0));
  });
});

describe("rules enforced by the database", () => {
  it.each([
    ["a price of zero", { price: 0 }],
    ["negative bedrooms", { bedrooms: -1 }],
    ["an empty area", { area: 0 }],
    ["a malformed address", { slug: "Not A Slug" }],
    ["a rented home for sale", { availability: "rented" as const }],
    ["a duplicate address", { slug: PROPERTIES[0].slug }],
  ])("rejects %s", async (_, change) => {
    await expect(db.insert(properties).values({ ...draft, ...change })).rejects.toThrow();
  });

  it("numbers new listings after the samples and starts them as drafts", async () => {
    const [row] = await db.insert(properties).values(draft).returning();
    expect(row.reference).toMatch(/^EST-10(2[7-9]|[3-9]\d)$/);
    expect(row.publication).toBe("draft");
  });

  it("keeps inquiries when their property is deleted, and removes its images", async () => {
    const [home] = await db.select().from(properties).where(eq(properties.reference, "EST-1002"));
    await db.insert(inquiries).values({ submissionId: crypto.randomUUID(), kind: "property", propertyId: home.id, propertyLabel: home.name, name: "n", email: "e", subject: "s", message: "m" });
    await db.delete(properties).where(eq(properties.id, home.id));
    const [kept] = await db.select().from(inquiries);
    expect(kept).toMatchObject({ propertyId: null, propertyLabel: home.name });
    expect(await db.$count(propertyImages, sql`${propertyImages.propertyId} = ${home.id}`)).toBe(0);
  });
});

describe("settings", () => {
  const good = { DATABASE_URL: "postgresql://u:secret-pw@localhost/db", BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_URL: "http://localhost:3000" };
  it("accepts a complete local setup", () => expect(parseEnv(good).STORAGE_DRIVER).toBe("local"));
  it.each([
    [{ DATABASE_URL: "" }, "DATABASE_URL"],
    [{ BETTER_AUTH_SECRET: "short" }, "BETTER_AUTH_SECRET"],
    [{ BETTER_AUTH_URL: "http://estora.example" }, "https://"],
    [{ VERCEL: "1" }, "must be blob on Vercel"],
    [{ STORAGE_DRIVER: "blob" }, "BLOB_READ_WRITE_TOKEN"],
  ])("explains %o", (change, message) => expect(() => parseEnv({ ...good, ...change })).toThrow(message));
  it("never prints secret values", () => {
    expect(() => parseEnv({ ...good, BETTER_AUTH_SECRET: "hunter2" })).toThrow(expect.not.objectContaining({ message: expect.stringContaining("hunter2") }));
  });
});
