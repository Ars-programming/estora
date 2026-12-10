import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { account } from "@/db/schema";
import type { Actor } from "./access";
import { AdminError } from "./admins";
import { auth } from "./auth";
import { withinLimit } from "./limit";

export async function isPassword(actor: Actor, password: string): Promise<boolean> {
  const { password: hasher } = await auth().$context;
  const [login] = await db.select({ hash: account.password }).from(account).where(and(eq(account.userId, actor.id), eq(account.providerId, "credential")));
  return Boolean(login?.hash) && hasher.verify({ hash: login.hash!, password });
}

/** For steps serious enough to ask for the password again. */
export async function confirmPassword(actor: Actor, password: string): Promise<void> {
  if (!(await withinLimit(`confirm-password:${actor.id}`, 10, 15))) throw new AdminError("Too many attempts. Please wait a few minutes.");
  if (!(await isPassword(actor, password))) throw new AdminError("Your password is not right.");
}
