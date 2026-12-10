import { PROPERTIES } from "@/data/properties";
import type { Db } from "./index";
import { properties, propertyImages } from "./schema";

/**
 * Adds the sample listings. A listing that already exists is left exactly as it
 * is, so running this again never duplicates anything or undoes an edit.
 */
export async function seedProperties(db: Db): Promise<number> {
  return db.transaction(async (tx) => {
    let added = 0;
    for (const { id, images, createdAt, ...listing } of PROPERTIES) {
      const [row] = await tx
        .insert(properties)
        .values({ ...listing, reference: id, listedOn: createdAt, publication: "published" })
        .onConflictDoNothing()
        .returning({ id: properties.id });
      if (!row) continue;
      await tx.insert(propertyImages).values(images.map((image, position) => ({ ...image, propertyId: row.id, position })));
      added += 1;
    }
    return added;
  });
}
