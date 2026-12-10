/** Makes .env.local with strong random passwords. Never replaces an existing one. */
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const password = randomBytes(24).toString("hex");
const content = readFileSync(".env.example", "utf8")
  .replaceAll("CHANGE_ME", password)
  .replace(/^BETTER_AUTH_SECRET=$/m, `BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}`);
try {
  writeFileSync(".env.local", content, { flag: "wx", mode: 0o600 });
  console.log("Created .env.local. Next: npm run db:up");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(".env.local already exists, so it was left alone.");
}
