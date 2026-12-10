import "server-only";
import { and, asc, count, desc, eq, inArray, max, ne, sql, type SQL } from "drizzle-orm";
import { db, type Db } from "@/db";
import { properties, propertyImages, propertySlugs } from "@/db/schema";
import type { PropertyInput } from "@/lib/property-form";
import { slugify } from "@/lib/slug";
import type { Availability, ListingStatus, PropertyType } from "@/lib/types";
import type { Actor } from "./access";
import { record } from "./audit";
import { clampPage, matches } from "./search";
import { removeImage } from "./storage";

/** A problem to show the person, with the form field it belongs to if there is one. */
export class ListingError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

export const PUBLICATIONS = ["draft", "published", "archived"] as const;
export type Publication = (typeof PUBLICATIONS)[number];

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const MAX_IMAGES = 40;
export const PAGE_SIZE = 25;

export const LISTING_SORTS = ["name", "price-low", "price-high", "newest"] as const;
const ORDER: Record<(typeof LISTING_SORTS)[number], SQL> = {
  name: asc(sql`lower(${properties.name})`),
  "price-low": asc(properties.price),
  "price-high": desc(properties.price),
  newest: desc(properties.createdAt),
};

interface ListingQuery {
  q: string;
  page: number;
  publication?: Publication;
  type?: PropertyType;
  status?: ListingStatus;
  availability?: Availability;
  min?: number | null;
  max?: number | null;
  /** Last edited first, if not given. */
  sort?: (typeof LISTING_SORTS)[number];
}

export async function listListings({ q, page: wanted, publication, type, status, availability, min, max: most, sort }: ListingQuery) {
  const p = properties;
  const where = and(
    publication && eq(p.publication, publication),
    type && eq(p.type, type),
    status && eq(p.status, status),
    availability && eq(p.availability, availability),
    min != null ? sql`${p.price} >= ${min}::bigint` : undefined,
    most != null ? sql`${p.price} <= ${most}::bigint` : undefined,
    matches(q, [sql`${p.name}`, sql`${p.city}`, sql`${p.country}`, sql`${p.address}`, sql`${p.reference}`, sql`${p.type}`, sql`'for ' || ${p.status}::text`, sql`replace(${p.availability}::text, '_', ' ')`, sql`${p.price}`]),
  );
  const total = await db.$count(p, where);
  const page = clampPage(wanted, total, PAGE_SIZE);
  const rows = await db
    .select({
      id: p.id,
      reference: p.reference,
      name: p.name,
      city: p.city,
      price: p.price,
      status: p.status,
      availability: p.availability,
      publication: p.publication,
      // Written out in full: Drizzle leaves out table names here, and both tables have an "id".
      cover: sql<string | null>`(select image.src from property_images image where image.property_id = properties.id order by image.position limit 1)`,
    })
    .from(p)
    .where(where)
    .orderBy(sort ? ORDER[sort] : desc(p.updatedAt), asc(p.reference))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { rows, total, page };
}

export async function getListing(id: string) {
  const [row] = await db.select().from(properties).where(eq(properties.id, id));
  if (!row) return null;
  const images = await db.select({ id: propertyImages.id, src: propertyImages.src, alt: propertyImages.alt }).from(propertyImages).where(eq(propertyImages.propertyId, id)).orderBy(asc(propertyImages.position));
  return { ...row, images };
}

export async function countListings() {
  const rows = await db.select({ publication: properties.publication, total: count() }).from(properties).groupBy(properties.publication);
  const totals: Record<Publication, number> = { draft: 0, published: 0, archived: 0 };
  for (const row of rows) totals[row.publication] = row.total;
  return totals;
}

/** Whether another listing uses this web address, or used to. */
async function isTaken(tx: Tx, slug: string, ownId?: string): Promise<boolean> {
  const [current] = await tx.select({ id: properties.id }).from(properties).where(and(eq(properties.slug, slug), ownId ? ne(properties.id, ownId) : undefined));
  if (current) return true;
  const [former] = await tx.select({ slug: propertySlugs.slug }).from(propertySlugs).where(and(eq(propertySlugs.slug, slug), ownId ? ne(propertySlugs.propertyId, ownId) : undefined));
  return former !== undefined;
}

async function chooseSlug(tx: Tx, input: PropertyInput, ownId?: string): Promise<string> {
  if (input.slug) {
    if (await isTaken(tx, input.slug, ownId)) throw new ListingError("Another property uses this web address.", "slug");
    return input.slug;
  }
  const base = slugify(`${input.name} ${input.city}`).slice(0, 110).replace(/-+$/, "") || "residence";
  for (let n = 1; n <= 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await isTaken(tx, slug, ownId))) return slug;
  }
  throw new ListingError("Please type a web address for this property.", "slug");
}

export async function createListing(actor: Actor, input: PropertyInput): Promise<string> {
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(properties).values({ ...input, slug: await chooseSlug(tx, input) }).returning({ id: properties.id, reference: properties.reference });
    await record(actor, `Created ${input.name} (${row.reference})`, tx);
    return row.id;
  });
}

/** `version` is the one the form was opened with. */
export async function updateListing(actor: Actor, id: string, version: number, input: PropertyInput): Promise<void> {
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(properties).where(eq(properties.id, id)).for("update");
    if (!before) throw new ListingError("This property no longer exists.");
    if (before.version !== version) throw new ListingError("Someone else saved this property while you were editing. Your changes were not saved: copy anything you need, then reload the page.");

    const slug = await chooseSlug(tx, input, id);
    if (slug !== before.slug) {
      await tx.delete(propertySlugs).where(eq(propertySlugs.slug, slug));
      await tx.insert(propertySlugs).values({ slug: before.slug, propertyId: id });
    }
    await tx
      .update(properties)
      .set({ ...input, slug, version: version + 1 })
      .where(eq(properties.id, id));
    await record(actor, `Edited ${input.name} (${before.reference})`, tx);
  });
}

export async function setPublication(actor: Actor, id: string, publication: Publication): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(properties).where(eq(properties.id, id)).for("update");
    if (!row) throw new ListingError("This property no longer exists.");
    if (publication === "published" && (await tx.$count(propertyImages, eq(propertyImages.propertyId, id))) === 0) throw new ListingError("Add at least one photo before publishing.");
    await tx.update(properties).set({ publication }).where(eq(properties.id, id));
    const verb = { draft: "Moved to drafts", published: "Published", archived: "Archived" }[publication];
    await record(actor, `${verb}: ${row.name} (${row.reference})`, tx);
  });
}

/** Permanent, so only an owner may do it, and only to an archived property. */
export async function deleteListing(actor: Actor, id: string): Promise<void> {
  if (actor.role !== "owner") throw new ListingError("Only an owner can delete a property.");
  const images = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(properties).where(eq(properties.id, id)).for("update");
    if (!row) throw new ListingError("This property no longer exists.");
    if (row.publication !== "archived") throw new ListingError("Archive this property before deleting it.");
    const removed = await tx.delete(propertyImages).where(eq(propertyImages.propertyId, id)).returning({ src: propertyImages.src });
    await tx.delete(properties).where(eq(properties.id, id));
    await record(actor, `Deleted ${row.name} (${row.reference})`, tx);
    return removed;
  });
  await Promise.all(images.map(({ src }) => removeImage(src)));
}

export async function addImage(actor: Actor, id: string, src: string): Promise<{ id: string; src: string; alt: string }> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(properties).where(eq(properties.id, id)).for("update");
    if (!row) throw new ListingError("This property no longer exists.");
    const [{ total, last }] = await tx.select({ total: count(), last: max(propertyImages.position) }).from(propertyImages).where(eq(propertyImages.propertyId, id));
    if (total >= MAX_IMAGES) throw new ListingError(`A property can have at most ${MAX_IMAGES} photos.`);
    const [image] = await tx
      .insert(propertyImages)
      .values({ propertyId: id, src, alt: `${row.name}, photo ${total + 1}`, position: (last ?? -1) + 1 })
      .returning({ id: propertyImages.id, src: propertyImages.src, alt: propertyImages.alt });
    await record(actor, `Added a photo to ${row.name} (${row.reference})`, tx);
    return image;
  });
}

/** Saves the photos in the given order, the first being the cover. Photos added meanwhile by someone else are kept. `opened` is how they were when editing began. */
export async function saveImages(actor: Actor, id: string, removed: readonly string[], images: ReadonlyArray<{ id: string; alt: string }>, opened?: ReadonlyArray<{ id: string; alt: string }>): Promise<void> {
  const gone = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(properties).where(eq(properties.id, id)).for("update");
    if (!row) throw new ListingError("This property no longer exists.");
    if (opened) {
      const now = await tx.select({ id: propertyImages.id, alt: propertyImages.alt }).from(propertyImages).where(eq(propertyImages.propertyId, id)).orderBy(asc(propertyImages.position));
      const known = now.filter((image) => opened.some((one) => one.id === image.id));
      if (known.length !== opened.length || known.some((image, at) => image.id !== opened[at].id || image.alt !== opened[at].alt)) throw new ListingError("Someone else changed these photos while you were editing. Your changes were not saved: copy any descriptions you need, then reload the page.");
    }
    const deleted =
      removed.length > 0
        ? await tx.delete(propertyImages).where(and(eq(propertyImages.propertyId, id), inArray(propertyImages.id, [...removed]))).returning({ src: propertyImages.src })
        : [];
    for (const [position, image] of images.entries()) {
      await tx.update(propertyImages).set({ position, alt: image.alt }).where(and(eq(propertyImages.id, image.id), eq(propertyImages.propertyId, id)));
    }
    if (row.publication === "published" && (await tx.$count(propertyImages, eq(propertyImages.propertyId, id))) === 0) throw new ListingError("A published property needs at least one photo.");
    await record(actor, `Updated the photos of ${row.name} (${row.reference})`, tx);
    return deleted;
  });
  await Promise.all(gone.map(({ src }) => removeImage(src)));
}
