// @vitest-environment node
import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import { auditLog, formLimits, rateLimit, session, twoFactor, user } from "@/db/schema";

const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/db", () => ({
  get db() {
    return holder.db;
  },
}));

const PASSWORD = "correct horse battery";
let db: Db;
let auth: (typeof import("@/server/auth"))["auth"];
let admins: typeof import("@/server/admins");

beforeAll(async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://localhost/unused");
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-that-is-long-enough-for-tests");
  const { createTestDb } = await import("./test-db");
  holder.db = db = await createTestDb();
  ({ auth } = await import("@/server/auth"));
  admins = await import("@/server/admins");
  await admins.createAdmin({ name: "Olive Owner", email: "Owner@Example.com", role: "owner", password: PASSWORD });
});

beforeEach(async () => {
  await db.delete(rateLimit);
  await db.delete(formLimits);
});

const ORIGIN = "http://localhost:3000";

async function post(path: string, body: unknown, cookie = "", origin = ORIGIN, ip = "203.0.113.7") {
  const response = await auth().handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(body),
    }),
  );
  const cookies = response.headers.getSetCookie();
  return { status: response.status, cookies, cookie: cookies.map((c) => c.split(";")[0]).join("; "), data: await response.json().catch(() => null) };
}

const signIn = (password = PASSWORD, email = "owner@example.com") => post("/sign-in/email", { email, password });
const code = (uri: string) => createOTP(new TextDecoder().decode(base32.decode(new URL(uri).searchParams.get("secret")!))).totp();

describe("signing in", () => {
  it("accepts the right password and sets a protected cookie", async () => {
    const { status, cookies } = await signIn();
    expect(status).toBe(200);
    const token = cookies.find((c) => c.includes("session_token"))!;
    expect(token).toContain("HttpOnly");
    expect(token).toContain("SameSite=Lax");
  });

  it("gives the same answer for a wrong password and an unknown account", async () => {
    const [wrong, unknown] = [await signIn("not the password!"), await signIn(PASSWORD, "nobody@example.com")];
    expect(wrong.status).toBe(401);
    expect(unknown).toMatchObject({ status: wrong.status, data: wrong.data });
  });

  it("blocks repeated guesses", async () => {
    for (let i = 0; i < 10; i += 1) expect((await signIn("not the password!")).status).toBe(401);
    expect((await signIn()).status).toBe(429);
  });

  it("never stores the password itself", async () => {
    const { account } = await import("@/db/schema");
    const [row] = await db.select().from(account);
    expect(row.password).not.toContain(PASSWORD);
    expect(row.password!.length).toBeGreaterThan(60);
  });
});

describe("closed doors", () => {
  it.each(["/sign-up/email", "/update-user", "/change-email", "/delete-user", "/request-password-reset", "/two-factor/disable"])("%s is unavailable", async (path) => {
    const { cookie } = await signIn();
    const result = await post(path, { name: "x", email: "x@example.com", password: PASSWORD, role: "owner" }, cookie);
    expect(result.status).toBeGreaterThanOrEqual(400);
    expect(await db.$count(user)).toBe(1);
  });

  it("refuses requests from other websites", async () => {
    const { cookie } = await signIn();
    expect((await post("/sign-out", {}, cookie, "https://evil.example")).status).toBe(403);
  });
});

describe("two-step login", () => {
  it("is set up once, then asked for at every sign-in", async () => {
    const first = await signIn();
    const setup = await post("/two-factor/enable", { password: PASSWORD }, first.cookie);
    expect(setup.data.backupCodes.length).toBeGreaterThanOrEqual(8);
    expect((await post("/two-factor/verify-totp", { code: await code(setup.data.totpURI) }, first.cookie)).status).toBe(200);

    const second = await signIn();
    expect(second.data).toMatchObject({ twoFactorRedirect: true });
    // The password alone must not give a working session.
    const halfway = await auth().api.getSession({ headers: new Headers({ cookie: second.cookie }) });
    expect(halfway).toBeNull();
    expect((await post("/two-factor/verify-totp", { code: "000000" }, second.cookie)).status).toBeGreaterThanOrEqual(400);

    const done = await post("/two-factor/verify-totp", { code: await code(setup.data.totpURI) }, second.cookie);
    expect(done.status).toBe(200);
    expect(await auth().api.getSession({ headers: new Headers({ cookie: done.cookie }) })).toMatchObject({ user: { role: "owner", twoFactorEnabled: true } });
  });
});

describe("managing admins", () => {
  it.each([
    [{ name: "E", email: "e@example.com", role: "editor" as const, password: PASSWORD }, "name"],
    [{ name: "Eve", email: "nope", role: "editor" as const, password: PASSWORD }, "email"],
    [{ name: "Eve", email: "eve@example.com", role: "editor" as const, password: "short" }, "14"],
    [{ name: "Eve", email: "eve@example.com", role: "root" as never, password: PASSWORD }, "role"],
    [{ name: "Eve", email: "OWNER@example.com", role: "editor" as const, password: PASSWORD }, "already"],
  ])("refuses %o", async (input, message) => {
    await expect(admins.createAdmin(input)).rejects.toThrow(message);
  });

  it("always keeps one owner", async () => {
    const id = (await admins.findAdminId("owner@example.com"))!;
    await expect(admins.removeAdmin(id)).rejects.toThrow("at least one owner");
  });

  it("signs a removed person out immediately", async () => {
    const id = await admins.createAdmin({ name: "Eve Editor", email: "eve@example.com", role: "editor", password: PASSWORD });
    const { cookie } = await signIn(PASSWORD, "eve@example.com");
    expect(await auth().api.getSession({ headers: new Headers({ cookie }) })).not.toBeNull();
    expect(await admins.removeAdmin(id)).toBe("Eve Editor");
    expect(await auth().api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
  });

  it("a reset changes the password, clears two-step login and ends every session", async () => {
    const id = (await admins.findAdminId("owner@example.com"))!;
    const password = admins.temporaryPassword();
    await admins.resetAdmin(id, password);
    expect(await db.$count(session, eq(session.userId, id))).toBe(0);
    expect((await signIn()).status).toBe(401);
    expect((await signIn(password)).data).not.toHaveProperty("twoFactorRedirect", true);
  });
});

describe("limits that cannot be dodged", () => {
  it("ignores a faked address", async () => {
    const guess = (n: number) => post("/sign-in/email", { email: "owner@example.com", password: "not the password!" }, "", ORIGIN, `198.51.100.${n}`);
    for (let n = 1; n <= 10; n += 1) expect((await guess(n)).status).toBe(401);
    expect((await guess(11)).status).toBe(429);
  });

  it("protects one account even when every limit by address is dodged", async () => {
    for (let n = 1; n <= 30; n += 1) {
      await db.delete(rateLimit);
      expect((await signIn("not the password!")).status).toBe(401);
    }
    await db.delete(rateLimit);
    expect((await signIn()).status).toBe(429);
  });
});

describe("temporary passwords", () => {
  const email = "temp@example.com";
  const TEMPORARY = "temporary password 1";
  const until = async () => (await db.select({ until: user.temporaryUntil }).from(user).where(eq(user.email, email)))[0].until;

  it("must be replaced, with a different one, before they run out", async () => {
    const id = await admins.createAdmin({ name: "Tem Porary", email, role: "editor", password: TEMPORARY, temporary: true });
    expect((await until())!.getTime()).toBeGreaterThan(Date.now() + 71 * 3600_000);
    const { cookie } = await signIn(TEMPORARY, email);
    const { isReady } = await import("@/server/access");
    const who = await auth().api.getSession({ headers: new Headers({ cookie }) });
    expect(Boolean(who?.user.temporaryUntil)).toBe(true);
    expect(isReady({ id, name: "", email, role: "editor", twoFactorEnabled: true, mustChangePassword: true })).toBe(false);

    const change = (newPassword: string) => post("/change-password", { currentPassword: TEMPORARY, newPassword, revokeOtherSessions: true }, cookie);
    expect((await change(TEMPORARY)).status).toBe(400);
    expect(await until()).not.toBeNull();
    expect((await post("/change-password", { currentPassword: "wrong password 12", newPassword: "my own password 1" }, cookie)).status).toBe(400);
    expect(await until()).not.toBeNull();
    expect((await change("my own password 1")).status).toBe(200);
    expect(await until()).toBeNull();
  });

  it("stop working once they have run out", async () => {
    await admins.resetAdmin((await admins.findAdminId(email))!, TEMPORARY, true);
    expect((await signIn(TEMPORARY, email)).status).toBe(200);
    await db.update(user).set({ temporaryUntil: new Date(Date.now() - 1000) }).where(eq(user.email, email));
    const [late, wrong] = [await signIn(TEMPORARY, email), await signIn("not the password!", email)];
    expect(late).toMatchObject({ status: 401, data: wrong.data });
  });

  it("are not used for owners made on the command line", async () => {
    expect((await db.select({ until: user.temporaryUntil }).from(user).where(eq(user.email, "owner@example.com")))[0].until).toBeNull();
  });
});

describe("moving two-step login to a new phone", () => {
  const email = "phone@example.com";
  const key = (uri: string) => new URL(uri).searchParams.get("secret")!;

  it("needs the password and a current code, and keeps the old phone until the new one works", async () => {
    const { startNewPhone, finishNewPhone } = await import("@/server/authenticator");
    const id = await admins.createAdmin({ name: "Pho Ner", email, role: "owner", password: PASSWORD });
    const actor = { id, name: "Pho Ner", email, role: "owner" as const, twoFactorEnabled: true, mustChangePassword: false };
    const { cookie } = await signIn(PASSWORD, email);
    const enabled = await post("/two-factor/enable", { password: PASSWORD }, cookie);
    const oldUri: string = enabled.data.totpURI;
    expect((await post("/two-factor/verify-totp", { code: await code(oldUri) }, cookie)).status).toBe(200);

    await expect(startNewPhone(actor, "not the password!", await code(oldUri))).rejects.toThrow("not right");
    await expect(startNewPhone(actor, PASSWORD, "000000")).rejects.toThrow("not right");
    const before = (await db.select().from(twoFactor).where(eq(twoFactor.userId, id)))[0];

    const newUri = await startNewPhone(actor, PASSWORD, await code(oldUri));
    expect(key(newUri)).not.toBe(key(oldUri));
    await expect(finishNewPhone(actor, await code(oldUri))).rejects.toThrow("did not work");
    expect((await db.select().from(twoFactor).where(eq(twoFactor.userId, id)))[0].secret).toBe(before.secret);

    await finishNewPhone(actor, await code(newUri));
    const after = (await db.select().from(twoFactor).where(eq(twoFactor.userId, id)))[0];
    expect(after.backupCodes).toBe(before.backupCodes);
    expect(after.secret).not.toContain(key(newUri));
    await expect(finishNewPhone(actor, await code(newUri))).rejects.toThrow("start again");

    const signCode = async (uri: string) => {
      const first = await signIn(PASSWORD, email);
      return (await post("/two-factor/verify-totp", { code: await code(uri) }, first.cookie)).status;
    };
    expect(await signCode(oldUri)).toBe(401);
    expect(await signCode(newUri)).toBe(200);
  });

  it("accepts a backup code in place of a lost phone, once, and limits guesses", async () => {
    const { startNewPhone } = await import("@/server/authenticator");
    const id = await admins.createAdmin({ name: "Bac Kup", email: "backup@example.com", role: "editor", password: PASSWORD });
    const actor = { id, name: "Bac Kup", email: "backup@example.com", role: "editor" as const, twoFactorEnabled: true, mustChangePassword: false };
    const { cookie } = await signIn(PASSWORD, actor.email);
    const { data } = await post("/two-factor/enable", { password: PASSWORD }, cookie);
    const [spare, unspent]: string[] = data.backupCodes;
    await expect(startNewPhone(actor, "not the password!", spare)).rejects.toThrow("not right");
    await startNewPhone(actor, PASSWORD, spare);
    await expect(startNewPhone(actor, PASSWORD, spare)).rejects.toThrow("not right");
    for (let i = 0; i < 7; i += 1) await expect(startNewPhone(actor, PASSWORD, "000000")).rejects.toThrow("not right");
    await expect(startNewPhone(actor, PASSWORD, unspent)).rejects.toThrow("Too many");
  });
});

describe("the activity log", () => {
  it("records sign-ins and account changes, but not a password on its own", async () => {
    const email = "log@example.com";
    const id = await admins.createAdmin({ name: "Lo Gger", email, role: "editor", password: PASSWORD });
    const log = async () => (await db.select().from(auditLog).where(eq(auditLog.actorId, id)).orderBy(auditLog.id)).map((row) => row.action);
    await signIn("not the password!", email);
    expect(await log()).toEqual([]);
    const { cookie } = await signIn(PASSWORD, email);
    expect(await log()).toEqual(["Signed in"]);
    const { data } = await post("/two-factor/enable", { password: PASSWORD }, cookie);
    const set = await post("/two-factor/verify-totp", { code: await code(data.totpURI) }, cookie);
    expect(await log()).toEqual(["Signed in", "Turned on two-step login"]);

    const halfway = await signIn(PASSWORD, email);
    await post("/two-factor/verify-totp", { code: "000000" }, halfway.cookie);
    expect(await log()).toHaveLength(2);
    expect((await post("/two-factor/verify-totp", { code: await code(data.totpURI) }, halfway.cookie)).status).toBe(200);
    await post("/change-password", { currentPassword: "wrong password 12", newPassword: "a brand new password" }, set.cookie);
    expect((await post("/change-password", { currentPassword: PASSWORD, newPassword: "a brand new password" }, set.cookie)).status).toBe(200);
    expect((await log()).slice(2)).toEqual(["Signed in with a code", "Changed their password"]);
    expect(JSON.stringify(await db.select().from(auditLog))).not.toMatch(/password 12|brand new|otpauth/);
  });
});

describe("acting against another owner", () => {
  it("needs your own password, and limits guesses", async () => {
    const { confirmPassword } = await import("@/server/password");
    const id = await admins.createAdmin({ name: "Second Owner", email: "second@example.com", role: "owner", password: PASSWORD });
    const actor = { id, name: "Second Owner", email: "second@example.com", role: "owner" as const, twoFactorEnabled: true, mustChangePassword: false };
    await confirmPassword(actor, PASSWORD);
    for (let i = 0; i < 9; i += 1) await expect(confirmPassword(actor, i ? "not the password!" : "")).rejects.toThrow("not right");
    await expect(confirmPassword(actor, PASSWORD)).rejects.toThrow("Too many");
  });
});
