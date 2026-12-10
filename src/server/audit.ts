import "server-only";
import { desc } from "drizzle-orm";
import { db, type Db } from "@/db";
import { auditLog } from "@/db/schema";
import { clampPage } from "./search";

/** Records who did what. Pass a transaction, so the change and its record are saved together. */
export async function record(actor: { id: string | null; name: string }, action: string, executor: Pick<Db, "insert"> = db): Promise<void> {
  await executor.insert(auditLog).values({ actorId: actor.id, actorName: actor.name, action });
}

export const recentActivity = (limit = 8) => db.select().from(auditLog).orderBy(desc(auditLog.id)).limit(limit);

export const ACTIVITY_PAGE_SIZE = 50;

export async function listActivity(wanted: number) {
  const total = await db.$count(auditLog);
  const page = clampPage(wanted, total, ACTIVITY_PAGE_SIZE);
  const rows = await db
    .select()
    .from(auditLog)
    .orderBy(desc(auditLog.id))
    .limit(ACTIVITY_PAGE_SIZE)
    .offset((page - 1) * ACTIVITY_PAGE_SIZE);
  return { rows, total, page };
}
