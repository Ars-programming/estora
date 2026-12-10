/**
 * Runs ESTORA without Docker, on PGlite (a small PostgreSQL that lives inside Node).
 * For previews and automated tests only: it accepts connections from this computer
 * alone, has no password, and is not meant for real data.
 *
 *   npm run preview              your changes are kept in .data/preview
 *   npm run preview:admin        makes your login (while the preview is running)
 *   npm run preview -- --test    a throwaway database, used by the browser tests
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { connect } from "node:net";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { TEST_OWNER } from "../e2e/test-owner";
import { seedProperties } from "@/db/seed";

const testing = process.argv.includes("--test");
const port = testing ? 3100 : 3000;
const databasePort = testing ? 54331 : 54330;
const home = ".data/preview";

function previewSecret(): string {
  const file = `${home}/secret`;
  if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString("hex"));
  return readFileSync(file, "utf8");
}

function run(command: string, env: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(command, { shell: true, stdio: "inherit", env });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

/** Two programs must never open the same preview database. */
const isRunning = () =>
  new Promise<boolean>((resolve) => {
    const socket = connect(databasePort, "127.0.0.1");
    const finish = (answer: boolean) => {
      socket.destroy();
      resolve(answer);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });

async function main() {
  if (process.env.VERCEL) throw new Error("The preview database must never be used on a server.");
  if (!testing) mkdirSync(home, { recursive: true });

  const url = `http://localhost:${port}`;
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    DATABASE_URL: `postgresql://preview:preview@127.0.0.1:${databasePort}/postgres`,
    BETTER_AUTH_URL: url,
    BETTER_AUTH_SECRET: testing ? randomBytes(32).toString("hex") : previewSecret(),
    STORAGE_DRIVER: "local",
    UPLOAD_DIR: testing ? ".data/test-uploads" : `${home}/uploads`,
    RESEND_API_KEY: "",
  };

  const adminCommand = process.argv.indexOf("--admin");
  if (adminCommand > -1) {
    if (!(await isRunning())) throw new Error("Start the preview first, with: npm run preview");
    process.exitCode = await run(`npx tsx --conditions=react-server scripts/admin.ts ${process.argv[adminCommand + 1]}`, env);
    return;
  }
  if (await isRunning()) throw new Error("The preview is already running.");

  // Ctrl+C stops the site first; stay alive long enough to close the database properly.
  process.on("SIGINT", () => {});

  // Sample listings are added once, so one you delete stays deleted.
  const isNew = testing || !existsSync(`${home}/database`);
  const pglite = await PGlite.create(testing ? undefined : `${home}/database`);
  const db = drizzle(pglite, { schema });
  await migrate(db, { migrationsFolder: "src/db/migrations" });
  if (isNew) await seedProperties(db as unknown as Db);
  const server = new PGLiteSocketServer({ db: pglite, host: "127.0.0.1", port: databasePort, maxConnections: 100 });
  await server.start();

  const commands = ["npx next build", `npx next start -H localhost -p ${port}`];
  if (testing) commands.unshift("npx tsx --conditions=react-server scripts/admin.ts create");
  for (const command of commands) {
    process.exitCode = await run(command, testing ? { ...env, ADMIN_NAME: TEST_OWNER.name, ADMIN_EMAIL: TEST_OWNER.email, ADMIN_PASSWORD: TEST_OWNER.password } : env);
    if (process.exitCode !== 0) break;
  }
  await server.stop();
  await pglite.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
