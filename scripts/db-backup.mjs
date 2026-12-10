/**
 * Saves the whole database to .data/backups, or restores one into an EMPTY database.
 *   npm run db:backup
 *   npm run db:restore -- .data/backups/<file>.sql
 * Uses pg_dump and psql; if they are not on PATH, set PG_BIN to their folder.
 * A backup holds customers' messages: keep it private.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

const [command, file] = process.argv.slice(2);
const address = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!address) fail("Set DATABASE_URL in .env.local (see .env.example).");
const url = new URL(address);

// Passed as environment variables, because a command line is visible to other programs.
const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: url.pathname.slice(1),
  ...(url.searchParams.get("sslmode") ? { PGSSLMODE: url.searchParams.get("sslmode") } : {}),
};

function run(program, args, capture = false) {
  const result = spawnSync(process.env.PG_BIN ? path.join(process.env.PG_BIN, program) : program, args, { env, encoding: "utf8", stdio: ["ignore", capture ? "pipe" : "ignore", "inherit"] });
  if (result.error?.code === "ENOENT") fail(`${program} was not found. Install the PostgreSQL tools, or set PG_BIN to the folder that has it.`);
  return result;
}

if (command === "backup") {
  mkdirSync(".data/backups", { recursive: true });
  const target = `.data/backups/estora-${new Date().toISOString().replace(/[:.]/g, "-")}.sql`;
  // Written under another name first, so an interrupted backup never looks like a good one.
  const unfinished = `${target}.unfinished`;
  if (run("pg_dump", ["--no-owner", "--no-privileges", `--file=${unfinished}`]).status !== 0) {
    rmSync(unfinished, { force: true });
    fail("The backup failed.");
  }
  renameSync(unfinished, target);
  console.log(`Saved ${target}`);
} else if (command === "restore") {
  if (!file || !existsSync(file)) fail("Name a backup file: npm run db:restore -- .data/backups/<file>.sql");
  const check = run("psql", ["-XAtc", "select count(*) from pg_tables where schemaname not in ('pg_catalog', 'information_schema')"], true);
  if (check.status !== 0) fail("Could not reach the database.");
  if (check.stdout.trim() !== "0") fail("That database is not empty. Restore into a new, empty one so nothing is overwritten.");
  if (run("psql", ["-X", "--single-transaction", "--set=ON_ERROR_STOP=1", `--file=${file}`]).status !== 0) fail("The restore failed, and nothing was changed.");
  console.log("Restored.");
} else {
  fail("Use: backup, or restore <file>.");
}
