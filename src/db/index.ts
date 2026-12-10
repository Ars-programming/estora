import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import { env } from "@/server/env";
import * as schema from "./schema";

/** The app uses PostgreSQL; automated tests pass PGlite, which has the same shape. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

// Kept on globalThis so hot reloads in development reuse one pool.
const store = globalThis as typeof globalThis & { __estoraDb?: Db };

function connect(): Db {
  const pool = new Pool({ connectionString: env().DATABASE_URL, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => console.error("Database connection lost:", error.message));
  return drizzle(pool, { schema }) as unknown as Db;
}

/** Connects on first use, so importing this file never needs a database. */
export const db = new Proxy({} as Db, {
  get(_, key) {
    const instance = (store.__estoraDb ??= connect());
    const value = Reflect.get(instance, key, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
