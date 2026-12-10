/** Applies the saved migrations in src/db/migrations. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

async function main() {
  const connectionString = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set MIGRATION_DATABASE_URL in .env.local (see .env.example).");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    // One migration run at a time, even if two deployments overlap.
    await client.query("select pg_advisory_lock(727401)");
    await migrate(drizzle(client), { migrationsFolder: "src/db/migrations" });
    const role = process.env.APP_DATABASE_ROLE;
    if (role) {
      if (!/^[a-z_][a-z0-9_]*$/.test(role)) throw new Error("APP_DATABASE_ROLE has an invalid name.");
      // The running site can read and change rows, but not tables.
      await client.query(`grant usage on schema public to ${role};
        grant select, insert, update, delete on all tables in schema public to ${role};
        grant usage, select on all sequences in schema public to ${role};`);
    }
    console.log("Database is up to date.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
