/** Adds the 26 sample listings. Safe to run again. */
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { seedProperties } from "@/db/seed";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL in .env.local (see .env.example).");
  const host = new URL(connectionString).hostname;
  if (!["localhost", "127.0.0.1"].includes(host) && !process.argv.includes("--allow-remote")) {
    throw new Error(`Refusing to add sample listings to ${host}. Add --allow-remote if you are sure.`);
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const added = await seedProperties(drizzle(client, { schema }) as unknown as Db);
    console.log(`Added ${added} listing${added === 1 ? "" : "s"}.`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
