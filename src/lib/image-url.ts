const UNSPLASH_HOST = "https://images.unsplash.com/";

/** Each uploaded photograph is stored at these widths, as `<src>-<width>.webp`. */
export const UPLOAD_WIDTHS = [640, 1280, 2400] as const;

/** Uploaded photographs have the address /media/<uuid>, whichever storage holds them. */
export const isUpload = (src: string) => /^\/media\/[0-9a-f-]{36}$/.test(src);

/**
 * The address of a photograph at a given width. Unsplash resizes on request,
 * uploads use the nearest stored size, and anything else is returned untouched.
 */
export function imageUrl(src: string, width: number, quality = 72): string {
  if (src.startsWith(UNSPLASH_HOST)) return `${src}?auto=format&fit=crop&w=${width}&q=${quality}`;
  if (isUpload(src)) return `${src}-${UPLOAD_WIDTHS.find((size) => size >= width) ?? UPLOAD_WIDTHS.at(-1)}.webp`;
  return src;
}
