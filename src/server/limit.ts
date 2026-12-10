import "server-only";
import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { formLimits } from "@/db/schema";
import { env } from "./env";

/** Counts an attempt, and is false once there are too many. What is counted is stored only as a keyed hash. */
export async function withinLimit(subject: string, limit: number, minutes: number): Promise<boolean> {
  const key = createHmac("sha256", env().BETTER_AUTH_SECRET).update(subject).digest("hex");
  const expired = sql`${formLimits.resetAt} < now()`;
  const reset = sql`now() + make_interval(mins => ${minutes}::int)`;
  const [row] = await db
    .insert(formLimits)
    .values({ key, count: 1, resetAt: reset })
    .onConflictDoUpdate({
      target: formLimits.key,
      set: { count: sql`case when ${expired} then 1 else ${formLimits.count} + 1 end`, resetAt: sql`case when ${expired} then ${reset} else ${formLimits.resetAt} end` },
    })
    .returning({ count: formLimits.count });
  if (row.count === 1) await db.delete(formLimits).where(lt(formLimits.resetAt, sql`now()`));
  return row.count <= limit;
}
