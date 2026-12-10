"use client";

import { useEffect, useState } from "react";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { ResultNote } from "./ui";
import { useFormAction } from "./use-action";

/** Replaces the backup codes. The new ones exist in readable form only on this screen. */
export function BackupCodes() {
  const [codes, setCodes] = useState<string[] | null>(null);
  // Visited pages stay mounted but hidden, so forget the codes on leaving.
  useEffect(() => () => setCodes(null), []);

  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const { data: created, error } = await authClient.twoFactor.generateBackupCodes({ password: String(data.get("password") ?? "") });
    if (error) return { ok: false, message: error.status === 429 ? "Too many attempts. Please wait a few minutes." : "That password is not right." };
    setCodes(created.backupCodes);
    return { ok: true, message: "" };
  });

  if (codes) {
    return (
      <div className="flex flex-col items-start gap-5">
        <p role="status" className="leading-relaxed">
          These replace all your earlier codes. Save them now: they are not shown again.
        </p>
        <ul className="grid w-full grid-cols-2 gap-2" data-testid="new-backup-codes" aria-label="Backup codes">
          {codes.map((code) => (
            <li key={code}>
              <code>{code}</code>
            </li>
          ))}
        </ul>
        <Button onClick={() => setCodes(null)}>I have saved them</Button>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Backup codes">
      <p className="leading-relaxed text-muted">Each code signs you in once if you lose your phone. Making new ones cancels all the old ones.</p>
      <FormField id="backup-password" label="Your password">
        <input id="backup-password" name="password" type="password" required autoComplete="current-password" className="field-input" />
      </FormField>
      <ResultNote result={result?.ok ? null : result} />
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {pending ? "Checking…" : "Make new backup codes"}
      </Button>
    </form>
  );
}
