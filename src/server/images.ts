import "server-only";
import sharp from "sharp";
import { UPLOAD_WIDTHS } from "@/lib/image-url";

export class ImageError extends Error {}

/** Vercel refuses larger requests, so the browser shrinks photographs before sending them. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_PIXELS = 50_000_000;
const MIN_WIDTH = 600;
const FORMATS = new Set(["jpeg", "png", "webp"]);

/**
 * Checks that the bytes really are a photograph (names and types can lie) and
 * re-encodes them at each size, which also drops hidden data such as the GPS
 * position where a photo was taken.
 */
export async function prepareImage(bytes: Buffer): Promise<Array<{ width: number; data: Buffer }>> {
  if (bytes.length === 0) throw new ImageError("That file is empty.");
  if (bytes.length > MAX_UPLOAD_BYTES) throw new ImageError("That photo is too large. The limit is 4 MB.");
  const open = () => sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "error" });
  try {
    const { format, width = 0, height = 0, orientation = 1 } = await open().metadata();
    if (!FORMATS.has(format)) throw new ImageError("Use a JPEG, PNG or WebP photo.");
    // Orientations 5 to 8 are stored sideways.
    if ((orientation >= 5 ? height : width) < MIN_WIDTH) throw new ImageError(`That photo is too small. It must be at least ${MIN_WIDTH} pixels wide.`);
    return await Promise.all(
      UPLOAD_WIDTHS.map(async (size) => ({
        width: size,
        data: await open().rotate().resize({ width: size, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(),
      })),
    );
  } catch (error) {
    if (error instanceof ImageError) throw error;
    throw new ImageError("That file is not a photo this site can read.");
  }
}
