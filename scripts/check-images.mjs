// Verifies that every Unsplash photograph referenced in src/data loads.
// Usage: npm run check:images   (needs an internet connection)
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const DATA_DIR = fileURLToPath(new URL("../src/data/", import.meta.url));
const ID_PATTERN = /["'](?:https:\/\/images\.unsplash\.com\/photo-)?(\d{10,}-[0-9a-f]{12})["']/g;
const CONCURRENCY = 6;
const ATTEMPTS = 3;

/** @returns {Promise<Map<string, string[]>>} image id -> files using it */
async function collectIds() {
  const usage = new Map();
  const files = (await readdir(DATA_DIR)).filter((file) => file.endsWith(".ts"));
  for (const file of files) {
    const lines = (await readFile(path.join(DATA_DIR, file), "utf8")).split("\n");
    lines.forEach((line, i) => {
      for (const [, id] of line.matchAll(ID_PATTERN)) {
        usage.set(id, [...(usage.get(id) ?? []), `${file}:${i + 1}`]);
      }
    });
  }
  return usage;
}

async function check(id) {
  const url = `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=200&q=40`;
  let reason = "unknown";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      const type = response.headers.get("content-type") ?? "";
      const bytes = (await response.arrayBuffer()).byteLength;
      if (response.ok && type.startsWith("image/") && bytes > 500) return { id, ok: true };
      reason = `HTTP ${response.status} ${type} ${bytes} bytes`;
      if (response.status === 404) break;
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 800));
  }
  return { id, ok: false, reason };
}

const usage = await collectIds();
if (usage.size === 0) {
  console.error("No image ids found — the extraction pattern no longer matches src/data.");
  process.exit(1);
}

const queue = [...usage.keys()];
const results = [];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) results.push(await check(id));
  }),
);

const failures = results.filter((result) => !result.ok);
for (const { id, reason } of failures) console.error(`FAIL ${id} (${reason}) — ${usage.get(id).join(", ")}`);
for (const [id, where] of usage) if (where.length > 1) console.warn(`NOTE ${id} is used ${where.length} times — ${where.join(", ")}`);
console.log(`Checked ${results.length} images: ${results.length - failures.length} OK, ${failures.length} failed.`);
process.exitCode = failures.length > 0 ? 1 : 0;
