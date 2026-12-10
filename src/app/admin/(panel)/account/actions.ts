"use server";

import { headers } from "next/headers";
import type { Result } from "@/components/admin/ui";
import { asAdmin } from "@/server/access";
import { AdminError } from "@/server/admins";
import { auth } from "@/server/auth";
import { finishNewPhone, startNewPhone } from "@/server/authenticator";

const explain = (error: unknown): Result => {
  if (error instanceof AdminError) return { ok: false, message: error.message };
  throw error;
};

/** `href` is the address inside the QR code. */
export async function beginNewPhone(data: FormData): Promise<Result> {
  return asAdmin(async (actor) => {
    try {
      return { ok: true, href: await startNewPhone(actor, String(data.get("password") ?? ""), String(data.get("code") ?? "")) };
    } catch (error) {
      return explain(error);
    }
  });
}

export async function confirmNewPhone(data: FormData): Promise<Result> {
  return asAdmin(async (actor) => {
    try {
      await finishNewPhone(actor, String(data.get("code") ?? ""));
    } catch (error) {
      return explain(error);
    }
    await auth().api.revokeOtherSessions({ headers: await headers() });
    return { ok: true, message: "Your new phone is set up. Codes from the old one no longer work, and other devices were signed out. Your backup codes are unchanged." };
  });
}
