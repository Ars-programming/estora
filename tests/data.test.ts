import { describe, expect, it } from "vitest";
import { PROPERTIES } from "@/data/properties";
import { formatArea, formatCompactPrice, formatDate, formatPrice, pluralize, squareFeet } from "@/lib/format";
import { slugify } from "@/lib/slug";
import imageLoader from "@/lib/image-loader";
import { countByType, countWaterfront, getDestinations, getFeaturedProperties, getPropertiesBySlugs, getPropertyBySlug, getPropertySummaries, getSimilarProperties } from "@/lib/properties";
import { LISTING_STATUSES, PROPERTY_TYPES } from "@/lib/types";

describe("listing data", () => {
  it("has the 26 sample listings, above the required 24", () => {
    expect(PROPERTIES).toHaveLength(26);
  });

  it("has unique ids, slugs, names and lead photographs", () => {
    for (const pick of [(p: (typeof PROPERTIES)[number]) => p.id, (p: (typeof PROPERTIES)[number]) => p.slug, (p: (typeof PROPERTIES)[number]) => p.name, (p: (typeof PROPERTIES)[number]) => p.images[0].src]) {
      expect(new Set(PROPERTIES.map(pick)).size).toBe(PROPERTIES.length);
    }
  });

  it.each(PROPERTIES.map((p) => [p.slug, p] as const))("%s is complete", (_, p) => {
    for (const text of [p.id, p.name, p.summary, p.city, p.country, p.address]) expect(text.trim()).not.toBe("");
    expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const n of [p.price, p.bedrooms, p.bathrooms, p.area]) expect(n).toBeGreaterThan(0);
    expect(p.parking).toBeGreaterThanOrEqual(0);
    if (p.status === "rent") expect(p.price).toBeLessThan(100_000);
    else expect(p.price).toBeGreaterThan(100_000);
    expect(LISTING_STATUSES).toContain(p.status);
    expect(PROPERTY_TYPES).toContain(p.type);
    expect(p.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(p.createdAt))).toBe(false);
    expect(p.address.toLowerCase()).toContain("fictional");
    for (const list of [p.description, p.features, p.amenities]) expect(list.length).toBeGreaterThan(0);
    expect(p.images.length).toBeGreaterThanOrEqual(4);
    expect(new Set(p.images.map((i) => i.src)).size).toBe(p.images.length);
    for (const image of p.images) {
      expect(image.src).toMatch(/^https:\/\/images\.unsplash\.com\/photo-\d+-[0-9a-f]{12}$/);
      expect(image.alt.trim().length).toBeGreaterThan(5);
    }
  });
});

it("never shows the same photograph in two listings", () => {
  const all = PROPERTIES.flatMap((p) => p.images.map((i) => i.src));
  expect(new Set(all).size).toBe(all.length);
});

describe("data utilities", () => {
  it("looks up listings by slug", () => {
    const [first, second] = PROPERTIES;
    expect(getPropertyBySlug(PROPERTIES, first.slug)).toBe(first);
    expect(getPropertyBySlug(PROPERTIES, "missing")).toBeUndefined();
    expect(getPropertiesBySlugs(PROPERTIES, [second.slug, "missing", first.slug])).toEqual([second, first]);
  });

  it("returns featured listings, newest first", () => {
    const featured = getFeaturedProperties(PROPERTIES, 4);
    expect(featured.length).toBeGreaterThan(0);
    expect(featured.length).toBeLessThanOrEqual(4);
    expect(featured.every((p) => p.featured)).toBe(true);
    const dates = featured.map((p) => p.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("counts by type, waterfront and destination consistently", () => {
    expect(Object.values(countByType(PROPERTIES)).reduce((a, b) => a + b)).toBe(PROPERTIES.length);
    expect(countWaterfront(PROPERTIES)).toBe(PROPERTIES.filter((p) => p.waterfront).length);
    expect(getDestinations(PROPERTIES).reduce((sum, d) => sum + d.count, 0)).toBe(PROPERTIES.length);
  });

  it("produces light summaries with the lead photograph", () => {
    const [summary] = getPropertySummaries(PROPERTIES);
    expect(summary.image).toEqual(PROPERTIES[0].images[0]);
    expect(summary).not.toHaveProperty("description");
  });
});

describe("similar properties", () => {
  it("never includes the listing itself and respects the limit", () => {
    for (const p of PROPERTIES) {
      const similar = getSimilarProperties(PROPERTIES, p, 3);
      expect(similar).toHaveLength(3);
      expect(similar).not.toContain(p);
      expect(new Set(similar).size).toBe(3);
    }
  });

  it("prefers the same type and status", () => {
    const villa = getPropertyBySlug(PROPERTIES, "villa-almendra-marbella")!;
    expect(getSimilarProperties(PROPERTIES, villa, 3).every((p) => p.type === "villa" && p.status === "sale")).toBe(true);
  });
});

describe("formatting", () => {
  it("formats prices, areas, dates and plurals", () => {
    expect(formatPrice(3_850_000, "sale")).toBe("$3,850,000");
    expect(formatPrice(14_500, "rent")).toBe("$14,500 / month");
    expect(formatCompactPrice(7_500_000)).toBe("$7.5M");
    expect(formatArea(1250)).toBe("1,250 m²");
    expect(squareFeet(100)).toBe(1076);
    expect(formatDate("2026-12-02")).toBe("December 2, 2026");
    expect(pluralize(1, "residence")).toBe("1 residence");
    expect(pluralize(0, "residence")).toBe("0 residences");
    expect(slugify("Puerto Banús — Marina!")).toBe("puerto-banus-marina");
  });

  it("sizes Unsplash images and leaves local ones alone", () => {
    const url = new URL(imageLoader({ src: "https://images.unsplash.com/photo-1", width: 640 }));
    expect(url.searchParams.get("w")).toBe("640");
    const upload = "/media/0b7c1c9e-1111-4222-8333-444455556666";
    expect(imageLoader({ src: upload, width: 750 })).toBe(`${upload}-1280.webp`);
    expect(imageLoader({ src: upload, width: 3840 })).toBe(`${upload}-2400.webp`);
    expect(imageLoader({ src: "/local.jpg", width: 640 })).toBe("/local.jpg");
  });
});
