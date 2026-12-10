import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { properties, propertyImages, propertySlugs } from "@/db/schema";
import { getPropertyBySlug, getSimilarProperties } from "@/lib/properties";
import type { Property } from "@/lib/types";

/** Every public page carries this tag, so saving a listing refreshes them all at once. */
export const LISTINGS_TAG = "listings";

/** Published listings only. */
export async function loadPublished(): Promise<Property[]> {
  const rows = await db.select().from(properties).where(eq(properties.publication, "published")).orderBy(asc(properties.reference));
  if (rows.length === 0) return [];
  const photos = await db
    .select()
    .from(propertyImages)
    .where(inArray(propertyImages.propertyId, rows.map((row) => row.id)))
    .orderBy(asc(propertyImages.position));

  return rows.map((row) => toProperty(row, photos.filter((photo) => photo.propertyId === row.id)));
}

function toProperty(row: typeof properties.$inferSelect, photos: Array<{ src: string; alt: string }>): Property {
  return {
    id: row.reference,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    city: row.city,
    country: row.country,
    address: row.address,
    price: row.price,
    status: row.status,
    availability: row.availability,
    type: row.type,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    area: row.area,
    ...(row.plotArea ? { plotArea: row.plotArea } : {}),
    yearBuilt: row.yearBuilt,
    parking: row.parking,
    waterfront: row.waterfront,
    featured: row.featured,
    images: photos.map(({ src, alt }) => ({ src, alt })),
    description: row.description,
    features: row.features,
    amenities: row.amenities,
    createdAt: row.listedOn,
  };
}

/** Whether an uploaded photograph belongs to a home that is on the site. */
export async function isPublicPhoto(src: string): Promise<boolean> {
  const [found] = await db
    .select({ id: propertyImages.id })
    .from(propertyImages)
    .innerJoin(properties, eq(properties.id, propertyImages.propertyId))
    .where(and(eq(propertyImages.src, src), eq(properties.publication, "published")))
    .limit(1);
  return found !== undefined;
}

/** One home whatever its state, for the team only: callers must check who is asking. */
export async function loadForPreview(id: string): Promise<Property | null> {
  const [row] = await db.select().from(properties).where(eq(properties.id, id));
  if (!row) return null;
  return toProperty(row, await db.select().from(propertyImages).where(eq(propertyImages.propertyId, id)).orderBy(asc(propertyImages.position)));
}

export async function getProperties(): Promise<Property[]> {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");
  return loadPublished();
}

/**
 * Everything one listing page needs, or where the listing has moved to.
 *
 * Cached by slug, and deliberately not through getProperties(): Next.js builds one
 * shared shell for listings it has not rendered yet and replays the caches that
 * shell already read, so the first visit to a new address would see an old list
 * and answer "not found".
 */
export async function getListingPage(slug: string) {
  "use cache";
  cacheTag(LISTINGS_TAG);
  cacheLife("hours");
  const published = await loadPublished();
  const property = getPropertyBySlug(published, slug);
  if (!property) return { property: null, movedTo: await resolveSlug(slug) };
  return {
    property,
    similar: getSimilarProperties(published, property, 3),
    inquiryOptions: published.map(({ slug: value, name, city }) => ({ slug: value, name, city })),
  };
}

/** Where a listing address leads: itself, a newer address, or nowhere. */
export async function resolveSlug(slug: string): Promise<string | null> {
  const published = eq(properties.publication, "published");
  const [current] = await db.select({ slug: properties.slug }).from(properties).where(and(eq(properties.slug, slug), published));
  if (current) return current.slug;
  const [moved] = await db
    .select({ slug: properties.slug })
    .from(propertySlugs)
    .innerJoin(properties, eq(properties.id, propertySlugs.propertyId))
    .where(and(eq(propertySlugs.slug, slug), published));
  return moved?.slug ?? null;
}
