import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { isUpload, UPLOAD_WIDTHS } from "@/lib/image-url";
import { env } from "./env";

type Sizes = ReadonlyArray<{ width: number; data: Buffer }>;

const FILE_NAME = /^[0-9a-f-]{36}-(640|1280|2400)\.webp$/;

const folder = () => path.resolve(/* turbopackIgnore: true */ process.cwd(), env().UPLOAD_DIR);

/** Where a file is kept in online storage. The store is private: only this site can read it. */
const key = (name: string) => `media/${name}`;

/** Stores every size of one photograph and returns its base address (see image-url.ts). */
export async function saveImage(id: string, sizes: Sizes): Promise<string> {
  const { STORAGE_DRIVER, BLOB_READ_WRITE_TOKEN: token } = env();
  if (STORAGE_DRIVER === "blob") {
    await Promise.all(sizes.map(({ width, data }) => put(key(`${id}-${width}.webp`), data, { access: "private", addRandomSuffix: false, contentType: "image/webp", token })));
  } else {
    await mkdir(folder(), { recursive: true });
    await Promise.all(sizes.map(({ width, data }) => writeFile(path.join(folder(), `${id}-${width}.webp`), data)));
  }
  return `/media/${id}`;
}

/**
 * Deletes an uploaded photograph's files. Photographs hosted elsewhere are left
 * alone. A failure is only logged: the listing has already been saved, and a
 * leftover file harms nobody.
 */
export async function removeImage(src: string): Promise<void> {
  if (!isUpload(src)) return;
  const names = UPLOAD_WIDTHS.map((width) => path.basename(`${src}-${width}.webp`));
  try {
    if (env().STORAGE_DRIVER === "blob") await del(names.map(key), { token: env().BLOB_READ_WRITE_TOKEN });
    else await Promise.all(names.map((name) => rm(path.join(folder(), name), { force: true })));
  } catch (error) {
    console.error("Could not delete a stored photograph:", error instanceof Error ? error.message : error);
  }
}

/** Reads one stored file. The strict name makes path tricks impossible. */
export async function readImage(name: string): Promise<BodyInit | null> {
  if (!FILE_NAME.test(name)) return null;
  if (env().STORAGE_DRIVER === "blob") {
    const found = await get(key(name), { access: "private", token: env().BLOB_READ_WRITE_TOKEN });
    return found?.stream ?? null;
  }
  const file = await readFile(path.join(folder(), name)).catch(() => null);
  return file && new Uint8Array(file);
}
