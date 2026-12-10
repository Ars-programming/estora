"use client";

import { useRef } from "react";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin-rules";
import { authClient, reloadAt } from "@/lib/auth-client";
import { ResultNote, type Result } from "./ui";
import { useAction, useFormAction } from "./use-action";

const outcome = (error: { status: number } | null, success: string, failure: string): Result =>
  !error ? { ok: true, message: success } : { ok: false, message: error.status === 429 ? "Too many attempts. Please wait a few minutes." : failure };

export function PasswordForm({ continueToPanel = false }: { continueToPanel?: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const { error } = await authClient.changePassword({
      currentPassword: String(data.get("current") ?? ""),
      newPassword: String(data.get("next") ?? ""),
      revokeOtherSessions: true,
    });
    if (!error && continueToPanel) reloadAt("/admin");
    if (!error) form.current?.reset();
    return outcome(error, "Password changed. Your other devices were signed out.", error?.message === "Choose a different password." ? error.message : "That did not work. Check your current password.");
  });
  return (
    <form ref={form} method="post" onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Change password">
      <FormField id="current-password" label="Current password">
        <input id="current-password" name="current" type="password" required autoComplete="current-password" className="field-input" />
      </FormField>
      <FormField id="new-password" label="New password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        <input id="new-password" name="next" type="password" required minLength={MIN_PASSWORD_LENGTH} maxLength={128} autoComplete="new-password" aria-describedby="new-password-hint" className="field-input" />
      </FormField>
      <ResultNote result={result} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}

export function SignOutOthers() {
  const { pending, result, run } = useAction(async () => {
    const { error } = await authClient.revokeOtherSessions();
    return outcome(error, "Every other device was signed out.", "That did not work. Please try again.");
  });
  return (
    <div className="flex flex-col items-start gap-4">
      <Button variant="secondary" disabled={pending} onClick={() => run()}>
        Sign out other devices
      </Button>
      <ResultNote result={result} />
    </div>
  );
}
