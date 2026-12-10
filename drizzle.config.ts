import { defineConfig } from "drizzle-kit";

// Generating migrations needs no database. They are applied by scripts/db-migrate.ts.
export default defineConfig({ dialect: "postgresql", schema: "./src/db/schema.ts", out: "./src/db/migrations" });
