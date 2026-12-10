"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import type { Result } from "@/components/admin/ui";
import { db } from "@/db";
import { user } from "@/db/schema";
import type { Role } from "@/lib/admin-rules";
import { asOwner, type Actor } from "@/server/access";
import { AdminError, createAdmin, removeAdmin, resetAdmin, temporaryPassword } from "@/server/admins";
import { record } from "@/server/audit";
import { confirmPassword } from "@/server/password";

async function attempt(task: () => Promise<string>): Promise<Result> {
  try {
    const message = await task();
    refresh();
    return { ok: true, message };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, message: error.message };
    throw error;
  }
}

/** Acting against another owner needs your password, in case you left yourself signed in somewhere. */
async function guard(owner: Actor, id: string, password: string): Promise<void> {
  const [target] = await db.select({ role: user.role }).from(user).where(eq(user.id, String(id)));
  if (target?.role === "owner") await confirmPassword(owner, String(password));
}

const handOver = (password: string) => `Temporary password, shown only now and valid for 72 hours: ${password}`;

export async function addMember(data: FormData): Promise<Result> {
  return asOwner(async (owner) => {
    return attempt(async () => {
      const name = String(data.get("name") ?? "");
      const password = temporaryPassword();
      await createAdmin({ name, email: String(data.get("email") ?? ""), role: data.get("role") as Role, password, temporary: true });
      await record(owner, `Added ${name.trim()} to the team`);
      return handOver(password);
    });
  });
}

export async function removeMember(id: string, password = ""): Promise<Result> {
  return asOwner(async (owner) => {
    if (id === owner.id) return { ok: false, message: "You cannot remove yourself." };
    return attempt(async () => {
      await guard(owner, id, password);
      const name = await removeAdmin(String(id));
      await record(owner, `Removed ${name} from the team`);
      return `${name} was removed and signed out.`;
    });
  });
}

export async function resetMember(id: string, password = ""): Promise<Result> {
  return asOwner(async (owner) => {
    if (id === owner.id) return { ok: false, message: "Change your own password on the Account page." };
    return attempt(async () => {
      const [member] = await db.select({ name: user.name }).from(user).where(eq(user.id, String(id)));
      await guard(owner, id, password);
      const temporary = temporaryPassword();
      await resetAdmin(String(id), temporary, true);
      await record(owner, `Reset the login of ${member?.name ?? "a team member"}`);
      return handOver(temporary);
    });
  });
}
