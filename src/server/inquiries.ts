import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryNotes, properties, user } from "@/db/schema";
import type { Actor } from "./access";
import { record } from "./audit";
import { env } from "./env";
import { PAGE_SIZE } from "./listings";
import { clampPage, matches } from "./search";

export const INQUIRY_STATUSES = ["new", "in_progress", "closed", "spam"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

interface NewInquiry {
  submissionId: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  /** The listing it is about, if any. */
  slug?: string;
}

/** False if that listing is not on the site. Sending the same submission again is harmless. */
export async function saveInquiry({ slug, phone, ...inquiry }: NewInquiry): Promise<{ saved: boolean; isNew: boolean }> {
  let about: { propertyId: string; propertyLabel: string } | undefined;
  if (slug !== undefined) {
    const [home] = await db
      .select({ id: properties.id, name: properties.name, reference: properties.reference })
      .from(properties)
      .where(and(eq(properties.slug, slug), eq(properties.publication, "published")));
    if (!home) return { saved: false, isNew: false };
    about = { propertyId: home.id, propertyLabel: `${home.name} (${home.reference})` };
  }
  const rows = await db
    .insert(inquiries)
    .values({ ...inquiry, ...about, phone: phone || null, kind: about ? "property" : "contact" })
    .onConflictDoNothing({ target: inquiries.submissionId })
    .returning({ id: inquiries.id });
  return { saved: true, isNew: rows.length > 0 };
}

interface InquiryQuery {
  q: string;
  page: number;
  status?: InquiryStatus;
  oldestFirst?: boolean;
  limit?: number;
}

export async function listInquiries({ q, page: wanted, status, oldestFirst = false, limit = PAGE_SIZE }: InquiryQuery) {
  const i = inquiries;
  const where = and(status && eq(i.status, status), matches(q, [sql`${i.name}`, sql`${i.email}`, sql`${i.phone}`, sql`${i.subject}`, sql`${i.propertyLabel}`, sql`${i.message}`]));
  const total = await db.$count(i, where);
  const page = clampPage(wanted, total, limit);
  const rows = await db
    .select({ id: i.id, name: i.name, subject: i.subject, propertyLabel: i.propertyLabel, status: i.status, createdAt: i.createdAt, assignee: user.name })
    .from(i)
    .leftJoin(user, eq(user.id, i.assignedTo))
    .where(where)
    .orderBy(oldestFirst ? asc(i.createdAt) : desc(i.createdAt), asc(i.id))
    .limit(limit)
    .offset((page - 1) * limit);
  return { rows, total, page };
}

export async function getInquiry(id: string) {
  const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id));
  if (!inquiry) return null;
  const notes = await db.select().from(inquiryNotes).where(eq(inquiryNotes.inquiryId, id)).orderBy(asc(inquiryNotes.createdAt));
  return { ...inquiry, notes };
}

export const countNewInquiries = () => db.$count(inquiries, eq(inquiries.status, "new"));

/** Deletes inquiries older than INQUIRY_KEEP_DAYS, if that is set. Runs daily (see api/cleanup). */
export async function deleteOldInquiries(): Promise<number> {
  const days = env().INQUIRY_KEEP_DAYS;
  if (!days) return 0;
  const rows = await db
    .delete(inquiries)
    .where(sql`${inquiries.createdAt} < now() - make_interval(days => ${Number(days)}::int)`)
    .returning({ id: inquiries.id });
  if (rows.length > 0) await record({ id: null, name: "ESTORA" }, `Deleted ${rows.length} old ${rows.length === 1 ? "inquiry" : "inquiries"} automatically`);
  return rows.length;
}

/** Each returns false if the inquiry no longer exists. The log never names the customer. */
export async function updateInquiry(actor: Actor, id: string, change: { status: InquiryStatus; assignedTo: string | null }): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx.update(inquiries).set(change).where(eq(inquiries.id, id)).returning({ id: inquiries.id });
    if (rows.length > 0) await record(actor, `Updated an inquiry (${change.status.replace("_", " ")})`, tx);
    return rows.length > 0;
  });
}

export async function addNote(actor: Actor, inquiryId: string, body: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [found] = await tx.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, inquiryId)).for("update");
    if (found) await tx.insert(inquiryNotes).values({ inquiryId, body, authorId: actor.id, authorName: actor.name });
    return found !== undefined;
  });
}

export async function deleteInquiry(actor: Actor, id: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx.delete(inquiries).where(eq(inquiries.id, id)).returning({ id: inquiries.id });
    if (rows.length > 0) await record(actor, "Deleted an inquiry", tx);
    return rows.length > 0;
  });
}
