"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { contactSchema, inquirySchema, type ContactFormValues, type InquiryFormValues } from "@/lib/validation";
import { clientIp } from "./client-ip";
import { announceInquiry } from "./email";
import { withinLimit } from "./limit";
import { saveInquiry } from "./inquiries";

export interface Submission {
  /** Random, and the same each time one message is retried. */
  submissionId: string;
  /** A field people cannot see. Only spam robots fill it in. */
  website: string;
}

export interface SubmissionResult {
  ok: boolean;
  message?: string;
}

const INVALID: SubmissionResult = { ok: false, message: "Something in the form is not right. Please check it and try again." };
const submissionSchema = z.object({ submissionId: z.uuid(), website: z.string().max(500) });

async function receive(submission: unknown, details: Omit<Parameters<typeof saveInquiry>[0], "submissionId">): Promise<SubmissionResult> {
  const parsed = submissionSchema.safeParse(submission);
  if (!parsed.success) return INVALID;
  // Let robots think it worked, so they do not try something else.
  if (parsed.data.website) return { ok: true };

  const ip = clientIp(await headers());
  if (!(await withinLimit(`form:${ip}`, 8, 60))) return { ok: false, message: "You have sent several messages already. Please try again in an hour." };

  try {
    const { saved, isNew } = await saveInquiry({ ...details, submissionId: parsed.data.submissionId });
    if (!saved) return { ok: false, message: "That property is no longer listed. Please choose another." };
    if (isNew) after(announceInquiry);
    return { ok: true };
  } catch (error) {
    // The database error could quote what was typed, so log only its kind.
    console.error("Could not save an inquiry:", error instanceof Error ? error.name : "unknown");
    return { ok: false, message: "Your message could not be saved. Please try again in a moment." };
  }
}

export async function sendContact(values: ContactFormValues, submission: Submission): Promise<SubmissionResult> {
  const parsed = contactSchema.safeParse(values);
  return parsed.success ? receive(submission, parsed.data) : INVALID;
}

export async function sendInquiry(values: InquiryFormValues, submission: Submission): Promise<SubmissionResult> {
  const parsed = inquirySchema.safeParse(values);
  if (!parsed.success) return INVALID;
  const { property, ...details } = parsed.data;
  return receive(submission, { ...details, slug: property, subject: "Property inquiry" });
}
