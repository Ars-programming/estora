"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Result } from "@/components/admin/ui";
import { fieldErrors, imageListSchema, propertySchema } from "@/lib/property-form";
import { asAdmin, asOwner } from "@/server/access";
import { createListing, deleteListing, ListingError, PUBLICATIONS, saveImages, setPublication, updateListing } from "@/server/listings";
import { LISTINGS_TAG } from "@/server/properties";

const GONE: Result = { ok: false, message: "This property no longer exists." };
const isId = (id: unknown): id is string => z.uuid().safeParse(id).success;

/** Runs a change, then refreshes every page that shows listings. */
async function change(task: () => Promise<unknown>, message: string): Promise<Result> {
  try {
    await task();
  } catch (error) {
    if (!(error instanceof ListingError)) throw error;
    return { ok: false, message: error.message, errors: error.field ? { [error.field]: error.message } : undefined };
  }
  updateTag(LISTINGS_TAG);
  return { ok: true, message };
}

/** `id` and `version` are null for a new property. */
export async function saveProperty(id: string | null, version: number | null, data: FormData): Promise<Result> {
  return asAdmin(async (actor) => {
    const parsed = propertySchema.safeParse(Object.fromEntries(data));
    if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };

    if (id === null) {
      let created = "";
      const result = await change(async () => (created = await createListing(actor, parsed.data)), "");
      return result.ok ? { ...result, href: `/admin/properties/${created}` } : result;
    }
    if (!isId(id)) return GONE;
    return change(() => updateListing(actor, id, Number(version), parsed.data), "Saved.");
  });
}

export async function publishProperty(id: string, publication: string): Promise<Result> {
  return asAdmin(async (actor) => {
    const target = PUBLICATIONS.find((option) => option === publication);
    if (!isId(id) || !target) return GONE;
    return change(() => setPublication(actor, id, target), { draft: "Moved to drafts.", published: "Published: it is on the site now.", archived: "Archived: it is no longer on the site." }[target]);
  });
}

export async function savePhotos(id: string, removed: string[], images: Array<{ id: string; alt: string }>, opened: Array<{ id: string; alt: string }>): Promise<Result> {
  return asAdmin(async (actor) => {
    const gone = z.array(z.uuid()).max(100).safeParse(removed);
    const kept = imageListSchema.safeParse(images);
    const before = imageListSchema.safeParse(opened);
    if (!isId(id) || !gone.success || !before.success) return GONE;
    if (!kept.success) return { ok: false, message: kept.error.issues[0].message };
    return change(() => saveImages(actor, id, gone.data, kept.data, before.data), "Photos saved.");
  });
}

export async function deleteProperty(id: string): Promise<Result> {
  return asOwner(async (actor) => {
    if (!isId(id)) return GONE;
    const result = await change(() => deleteListing(actor, id), "");
    return result.ok ? redirect("/admin/properties?show=archived") : result;
  });
}
