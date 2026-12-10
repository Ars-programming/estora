import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getActor, isReady } from "@/server/access";
import { env } from "@/server/env";
import { ImageError, MAX_UPLOAD_BYTES, prepareImage } from "@/server/images";
import { addImage, ListingError } from "@/server/listings";
import { LISTINGS_TAG } from "@/server/properties";
import { removeImage, saveImage } from "@/server/storage";

const refuse = (status: number, message: string) => Response.json({ message }, { status });

/** One photograph, sent as the raw request body. */
export async function POST(request: Request, { params }: RouteContext<"/api/admin/properties/[id]/images">) {
  // Server actions check this themselves; a plain route must do it by hand.
  if (request.headers.get("origin") !== new URL(env().BETTER_AUTH_URL).origin) return refuse(403, "This request came from another site.");
  const actor = await getActor();
  if (!isReady(actor)) return refuse(401, "your login has ended. Sign in again in a new tab, then retry");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return refuse(404, "This property no longer exists.");
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_UPLOAD_BYTES) return refuse(413, "That photo is too large. The limit is 4 MB.");

  try {
    const sizes = await prepareImage(Buffer.from(await request.arrayBuffer()));
    const src = await saveImage(randomUUID(), sizes);
    try {
      const image = await addImage(actor, id, src);
      revalidateTag(LISTINGS_TAG, { expire: 0 });
      return Response.json(image, { status: 201 });
    } catch (error) {
      await removeImage(src);
      throw error;
    }
  } catch (error) {
    if (error instanceof ImageError || error instanceof ListingError) return refuse(422, error.message);
    console.error("Could not store a photograph:", error instanceof Error ? error.message : error);
    return refuse(500, "The photo could not be saved. Please try again.");
  }
}
