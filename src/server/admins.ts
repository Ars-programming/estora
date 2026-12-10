import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { account, session, twoFactor, user } from "@/db/schema";
import { MIN_PASSWORD_LENGTH, ROLES, type Role } from "@/lib/admin-rules";
import { auth } from "./auth";

export class AdminError extends Error {}

const newAdmin = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(80, "The name is too long."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  role: z.enum(ROLES, "Choose a role."),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(128, "The password is too long."),
});

/** About 108 random bits, in characters that are easy to copy. */
export const temporaryPassword = () => randomBytes(14).toString("base64url").slice(0, 18);

/** Someone given a temporary password has this long to sign in and choose their own. */
const TEMPORARY_HOURS = 72;
const deadline = (temporary: boolean) => (temporary ? new Date(Date.now() + TEMPORARY_HOURS * 60 * 60 * 1000) : null);

export async function createAdmin(input: { name: string; email: string; role: Role; password: string; temporary?: boolean }): Promise<string> {
  const parsed = newAdmin.safeParse(input);
  if (!parsed.success) throw new AdminError(parsed.error.issues[0].message);
  const { name, email, role, password } = parsed.data;
  const { password: hasher } = await auth().$context;
  const hash = await hasher.hash(password);
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    const [row] = await tx.insert(user).values({ id, name, email, role, temporaryUntil: deadline(input.temporary === true) }).onConflictDoNothing().returning({ id: user.id });
    if (!row) throw new AdminError("That email already has an account.");
    await tx.insert(account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash });
  });
  return id;
}

/** New password, signed out everywhere, and two-step login set up again at the next sign-in. */
export async function resetAdmin(userId: string, password: string, temporary = false): Promise<void> {
  if (password.length < MIN_PASSWORD_LENGTH) throw new AdminError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  const { password: hasher } = await auth().$context;
  const hash = await hasher.hash(password);
  await db.transaction(async (tx) => {
    const changed = await tx.update(account).set({ password: hash }).where(and(eq(account.userId, userId), eq(account.providerId, "credential"))).returning({ id: account.id });
    if (changed.length === 0) throw new AdminError("That account no longer exists.");
    await tx.delete(twoFactor).where(eq(twoFactor.userId, userId));
    await tx.update(user).set({ twoFactorEnabled: false, temporaryUntil: deadline(temporary) }).where(eq(user.id, userId));
    await tx.delete(session).where(eq(session.userId, userId));
  });
}

/** Signs the person out at once. There is always at least one owner left. */
export async function removeAdmin(userId: string): Promise<string> {
  return db.transaction(async (tx) => {
    // Locking every owner stops two owners removing each other at the same moment.
    const owners = await tx.select({ id: user.id }).from(user).where(eq(user.role, "owner")).orderBy(asc(user.id)).for("update");
    if (!owners.some((owner) => owner.id !== userId)) throw new AdminError("There must be at least one owner.");
    const [removed] = await tx.delete(user).where(eq(user.id, userId)).returning({ name: user.name });
    if (!removed) throw new AdminError("That account no longer exists.");
    return removed.name;
  });
}

export async function findAdminId(email: string): Promise<string | null> {
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email.trim().toLowerCase()));
  return row?.id ?? null;
}

export async function listAdmins() {
  return db.select({ id: user.id, name: user.name, email: user.email, role: user.role, twoFactorEnabled: user.twoFactorEnabled }).from(user).orderBy(asc(user.createdAt));
}
