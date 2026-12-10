"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Result } from "@/components/admin/ui";
import { asAdmin, asOwner } from "@/server/access";
import { listAdmins } from "@/server/admins";
import { addNote, deleteInquiry, INQUIRY_STATUSES, updateInquiry } from "@/server/inquiries";

const GONE: Result = { ok: false, message: "This inquiry no longer exists." };

function outcome(found: boolean, message: string): Result {
  if (!found) return GONE;
  refresh();
  return { ok: true, message };
}

const changeSchema = z.object({ status: z.enum(INQUIRY_STATUSES), assignedTo: z.string().max(100) });

export async function saveInquiryStatus(id: string, data: FormData): Promise<Result> {
  return asAdmin(async (actor) => {
    const parsed = changeSchema.safeParse(Object.fromEntries(data));
    if (!z.uuid().safeParse(id).success || !parsed.success) return GONE;
    const assignedTo = parsed.data.assignedTo || null;
    if (assignedTo && !(await listAdmins()).some((admin) => admin.id === assignedTo)) return { ok: false, message: "That person is no longer on the team." };
    return outcome(await updateInquiry(actor, id, { status: parsed.data.status, assignedTo }), "Saved.");
  });
}

export async function saveNote(id: string, data: FormData): Promise<Result> {
  return asAdmin(async (actor) => {
    if (!z.uuid().safeParse(id).success) return GONE;
    const note = z.string().trim().min(1).max(4000).safeParse(data.get("note"));
    if (!note.success) return { ok: false, message: "Write a note of up to 4,000 characters." };
    return outcome(await addNote(actor, id, note.data), "Note added.");
  });
}

export async function removeInquiry(id: string): Promise<Result> {
  return asOwner(async (actor) => {
    if (!z.uuid().safeParse(id).success || !(await deleteInquiry(actor, id))) return GONE;
    redirect("/admin/inquiries");
  });
}
