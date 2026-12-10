"use client";

import { imageUrl } from "./image-url";

/** Custom next/image loader; see image-url.ts. */
export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  return imageUrl(src, width, quality);
}
