import "server-only";
import { createOTP } from "@better-auth/utils/otp";
import { generateRandomString, symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { twoFactor, verification } from "@/db/schema";
import type { Actor } from "./access";
import { AdminError } from "./admins";
import { record } from "./audit";
import { auth } from "./auth";
import { withinLimit } from "./limit";
import { isPassword } from "./password";

const MINUTES = 10;
const slot = (actor: Actor) => `new-authenticator:${actor.id}`;

async function limited(actor: Actor) {
  if (!(await withinLimit(`authenticator:${actor.id}`, 10, 15))) throw new AdminError("Too many attempts. Please wait a few minutes.");
}

/**
 * Begins moving two-step login to another phone. Needs the password and a current
 * code (or a backup code, which is used up). The old phone keeps working until
 * finishNewPhone succeeds, so two-step login is never off.
 */
export async function startNewPhone(actor: Actor, password: string, code: string): Promise<string> {
  await limited(actor);
  const { secretConfig } = await auth().$context;
  const passwordOk = await isPassword(actor, password);

  const secret = generateRandomString(32);
  const encrypted = await symmetricEncrypt({ key: secretConfig, data: secret });
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(twoFactor).where(eq(twoFactor.userId, actor.id)).for("update");
    const currentSecret = current && (await symmetricDecrypt({ key: secretConfig, data: current.secret }));
    const codes: string[] = current ? JSON.parse(await symmetricDecrypt({ key: secretConfig, data: current.backupCodes })) : [];
    const typed = code.trim();
    const isBackup = codes.includes(typed);
    const codeOk = Boolean(currentSecret) && (isBackup || (await createOTP(currentSecret).verify(typed.replace(/\s/g, ""))));
    if (!passwordOk || !codeOk) throw new AdminError("That password or code is not right.");

    if (isBackup) await tx.update(twoFactor).set({ backupCodes: await symmetricEncrypt({ key: secretConfig, data: JSON.stringify(codes.filter((one) => one !== typed)) }) }).where(eq(twoFactor.id, current.id));
    await tx.delete(verification).where(eq(verification.identifier, slot(actor)));
    await tx.insert(verification).values({ id: crypto.randomUUID(), identifier: slot(actor), value: encrypted, expiresAt: new Date(Date.now() + MINUTES * 60_000) });
  });
  return createOTP(secret, { digits: 6, period: 30 }).url("ESTORA", actor.email);
}

/** Switches over once the new phone has proved that it works. */
export async function finishNewPhone(actor: Actor, code: string): Promise<void> {
  await limited(actor);
  const { secretConfig } = await auth().$context;
  await db.transaction(async (tx) => {
    const [pending] = await tx.select().from(verification).where(and(eq(verification.identifier, slot(actor)), gt(verification.expiresAt, new Date()))).for("update");
    if (!pending) throw new AdminError("That took too long. Please start again.");
    const secret = await symmetricDecrypt({ key: secretConfig, data: pending.value });
    if (!(await createOTP(secret).verify(code.replace(/\s/g, "")))) throw new AdminError("That code did not work. Check that your phone's clock is correct.");
    await tx.update(twoFactor).set({ secret: pending.value, verified: true, failedVerificationCount: 0, lockedUntil: null }).where(eq(twoFactor.userId, actor.id));
    await tx.delete(verification).where(eq(verification.id, pending.id));
    await record(actor, "Moved two-step login to a new phone", tx);
  });
}
