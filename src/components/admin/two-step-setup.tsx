"use client";

import { useState, type SubmitEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { authClient, CONNECTION_ERROR, reloadAt } from "@/lib/auth-client";
import { ResultNote } from "./ui";

interface Setup {
  qr: string;
  key: string;
  backupCodes: string[];
}

const WAIT = "Too many attempts. Please wait a few minutes.";

export function TwoStepSetup() {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function begin(password: string) {
    const { data, error } = await authClient.twoFactor.enable({ password });
    if (error) return setProblem(error.status === 429 ? WAIT : "That password is not right.");
    if (!("totpURI" in data)) return setProblem("Two-step login could not be started. Please try again.");
    const { toDataURL } = await import("qrcode");
    const key = new URL(data.totpURI).searchParams.get("secret") ?? "";
    setSetup({ qr: await toDataURL(data.totpURI, { margin: 1, width: 220 }), key, backupCodes: data.backupCodes });
  }

  async function finish(code: string) {
    const { error } = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    if (!error) return reloadAt("/admin");
    setProblem(error.status === 429 ? WAIT : "That code did not work. Check that your phone's clock is correct.");
  }

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value") ?? "");
    setPending(true);
    setProblem(null);
    try {
      await (setup ? finish(value) : begin(value));
    } catch {
      setProblem(CONNECTION_ERROR);
    }
    setPending(false);
  }

  return (
    <form key={setup ? "code" : "password"} method="post" onSubmit={onSubmit} className="flex flex-col gap-6" aria-label="Two-step login">
      {setup ? (
        <>
          <div>
            <h2 className="font-serif text-title-sm">1. Scan this</h2>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated here, so there is nothing to resize */}
            <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="mt-4" />
            <p className="mt-3 text-small text-muted">Cannot scan? Type this key into the app:</p>
            <code className="mt-1 block break-all text-small" data-testid="totp-key">
              {setup.key}
            </code>
          </div>
          <div>
            <h2 className="font-serif text-title-sm">2. Save these backup codes</h2>
            <p className="mt-2 text-small leading-relaxed text-muted">Each one signs you in once if you lose your phone. They are not shown again.</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-small" data-testid="backup-codes">
              {setup.backupCodes.map((code) => (
                <li key={code}>
                  <code>{code}</code>
                </li>
              ))}
            </ul>
          </div>
          <FormField id="setup-code" label="3. Enter the six-digit code">
            <input id="setup-code" name="value" required inputMode="numeric" autoComplete="one-time-code" className="field-input" />
          </FormField>
        </>
      ) : (
        <FormField id="setup-password" label="Your password">
          <input id="setup-password" name="value" type="password" required autoComplete="current-password" className="field-input" />
        </FormField>
      )}
      <ResultNote result={problem ? { ok: false, message: problem } : null} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Checking…" : setup ? "Finish" : "Continue"}
      </Button>
    </form>
  );
}
