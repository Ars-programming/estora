/**
 * Creates the first owner, or resets a forgotten password.
 *   npm run admin:create      npm run admin:reset
 * Asks for the details, or reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createAdmin, findAdminId, resetAdmin } from "@/server/admins";

async function ask(question: string, variable: string, hidden = false): Promise<string> {
  const preset = process.env[variable];
  if (preset) return preset;
  if (!process.stdin.isTTY) throw new Error(`Set ${variable}, or run this in a terminal.`);
  process.stdout.write(question);
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  const answer = await reader.question("");
  reader.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}

async function main() {
  const command = process.argv[2];
  if (command === "create") {
    const name = await ask("Your name: ", "ADMIN_NAME");
    const email = await ask("Email: ", "ADMIN_EMAIL");
    const password = await ask("Password, at least 14 characters (it stays hidden): ", "ADMIN_PASSWORD", true);
    await createAdmin({ name, email, password, role: "owner" });
    console.log("Owner account created. Sign in at /admin.");
  } else if (command === "reset") {
    const id = await findAdminId(await ask("Email: ", "ADMIN_EMAIL"));
    if (!id) throw new Error("No account has that email.");
    await resetAdmin(id, await ask("New password, at least 14 characters (it stays hidden): ", "ADMIN_PASSWORD", true));
    console.log("Password changed and every session signed out.");
  } else {
    throw new Error("Use: create, or reset.");
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
