import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Result } from "@/components/admin/ui";
import type { Role } from "@/lib/admin-rules";
import { auth } from "./auth";

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
  twoFactorEnabled: boolean;
  /** Still using a password an owner made for them. */
  mustChangePassword: boolean;
}

/** Finished setting up, so may use the admin area. */
export const isReady = (actor: Actor | null): actor is Actor => actor !== null && actor.twoFactorEnabled && !actor.mustChangePassword;

/** Whoever is signed in, read from the database at most once per request. */
export const getActor = cache(async (): Promise<Actor | null> => {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role, twoFactorEnabled, temporaryUntil } = session.user;
  return { id, name, email, role: role === "owner" ? "owner" : "editor", twoFactorEnabled: twoFactorEnabled === true, mustChangePassword: Boolean(temporaryUntil) };
});

/** Call this first in every admin page. The proxy and layouts are not a security boundary. */
export async function requireAdmin(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/admin/login");
  if (!actor.twoFactorEnabled) redirect("/admin/setup");
  if (actor.mustChangePassword) redirect("/admin/password");
  return actor;
}

export async function requireOwner(): Promise<Actor> {
  const actor = await requireAdmin();
  if (actor.role !== "owner") redirect("/admin");
  return actor;
}

const EXPIRED: Result = { ok: false, expired: true, message: "Your login has ended, so nothing was saved. Sign in again in a new tab, then come back and save." };

/**
 * Wrap every admin action in one of these. An ended login is reported rather than
 * redirected, because leaving the page would lose what was typed.
 */
export async function asAdmin(task: (actor: Actor) => Promise<Result>): Promise<Result> {
  const actor = await getActor();
  return isReady(actor) ? task(actor) : EXPIRED;
}

export const asOwner = (task: (owner: Actor) => Promise<Result>): Promise<Result> =>
  asAdmin(async (actor) => (actor.role === "owner" ? task(actor) : { ok: false, message: "Only an owner can do that." }));
