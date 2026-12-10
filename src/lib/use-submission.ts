"use client";

import { useEffect, useRef, useState } from "react";
import type { Submission, SubmissionResult } from "@/server/public-forms";

export type SubmissionState = "idle" | "submitting" | "success" | "error";

const OFFLINE = "We could not reach the server. Please check your connection and try again: nothing you typed is lost.";

/** Shared lifecycle of the contact and inquiry forms. */
export function useSubmission<Values>(send: (values: Values, submission: Submission) => Promise<SubmissionResult>) {
  const [state, setState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState<string>();
  // Kept until it succeeds, so a retry after a lost reply is not stored twice.
  const submissionId = useRef<string>(undefined);
  const honeypot = useRef<HTMLInputElement>(null);

  // Visited pages stay mounted but hidden (Cache Components) and their effects are
  // cleaned up, so an old confirmation never greets a returning visitor.
  useEffect(() => () => setState("idle"), []);

  async function submit(values: Values, onSuccess: () => void) {
    setState("submitting");
    submissionId.current ??= crypto.randomUUID();
    let result: SubmissionResult;
    try {
      result = await send(values, { submissionId: submissionId.current, website: honeypot.current?.value ?? "" });
    } catch {
      result = { ok: false, message: OFFLINE };
    }
    if (result.ok) {
      submissionId.current = undefined;
      onSuccess();
      setState("success");
    } else {
      setErrorMessage(result.message);
      setState("error");
    }
  }

  return { state, errorMessage, submit, honeypot, reset: () => setState("idle") };
}
