"use client";

import { useEffect, useState } from "react";
import { beginNewPhone, confirmNewPhone } from "@/app/admin/(panel)/account/actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { ResultNote, Tag, type Result } from "./ui";
import { useFormAction } from "./use-action";

/** Shows that two-step login is on, and moves it to another phone. */
export function NewPhone() {
  const [step, setStep] = useState<"closed" | "prove" | "scan">("closed");
  const [setup, setSetup] = useState<{ qr: string; key: string } | null>(null);
  const [done, setDone] = useState<Result | null>(null);
  // Visited pages stay mounted but hidden, so forget the secret on leaving.
  useEffect(
    () => () => {
      setStep("closed");
      setSetup(null);
      setDone(null);
    },
    [],
  );

  const prove = useFormAction(async (data) => {
    const result = await beginNewPhone(data);
    if (!result.ok || !result.href) return result;
    const { toDataURL } = await import("qrcode");
    setSetup({ qr: await toDataURL(result.href, { margin: 1, width: 220 }), key: new URL(result.href).searchParams.get("secret") ?? "" });
    setStep("scan");
    return { ok: true };
  });
  const confirm = useFormAction(async (data) => {
    const result = await confirmNewPhone(data);
    if (result.ok) {
      setSetup(null);
      setStep("closed");
      setDone(result);
    }
    return result;
  });
  const cancel = (
    <Button
      variant="secondary"
      onClick={() => {
        setSetup(null);
        setStep("closed");
      }}
    >
      Cancel
    </Button>
  );

  if (step === "scan" && setup) {
    return (
      <form method="post" onSubmit={confirm.onSubmit} className="flex flex-col gap-5" aria-label="New phone">
        <p className="leading-relaxed">Scan this with your new phone. Until you finish, your old phone still works.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- generated here, so there is nothing to resize */}
        <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} />
        <div>
          <p className="text-small text-muted">Cannot scan? Type this key into the app:</p>
          <code className="mt-1 block break-all text-small" data-testid="new-totp-key">
            {setup.key}
          </code>
        </div>
        <FormField id="new-phone-code" label="Code from the new phone">
          <input id="new-phone-code" name="code" required inputMode="numeric" autoComplete="one-time-code" className="field-input" />
        </FormField>
        <ResultNote result={confirm.result} />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={confirm.pending}>
            {confirm.pending ? "Checking…" : "Use this phone"}
          </Button>
          {cancel}
        </div>
      </form>
    );
  }
  if (step === "prove") {
    return (
      <form method="post" onSubmit={prove.onSubmit} className="flex flex-col gap-5" aria-label="Confirm it is you">
        <FormField id="phone-password" label="Your password">
          <input id="phone-password" name="password" type="password" required autoComplete="current-password" className="field-input" />
        </FormField>
        <FormField id="phone-code" label="Current six-digit code" hint="Lost your old phone? Use a backup code.">
          <input id="phone-code" name="code" required autoComplete="one-time-code" aria-describedby="phone-code-hint" className="field-input" />
        </FormField>
        <ResultNote result={prove.result} />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={prove.pending}>
            {prove.pending ? "Checking…" : "Continue"}
          </Button>
          {cancel}
        </div>
      </form>
    );
  }
  return (
    <div className="flex flex-col items-start gap-5">
      <Tag tone="strong">On</Tag>
      <p className="leading-relaxed text-muted">Signing in needs your password and a code from your authenticator app.</p>
      <ResultNote result={done} />
      <Button variant="secondary" onClick={() => setStep("prove")}>
        Set up a new phone
      </Button>
    </div>
  );
}
