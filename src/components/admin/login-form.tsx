"use client";

import { useState, type SubmitEvent } from "react";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { authClient, CONNECTION_ERROR, reloadAt } from "@/lib/auth-client";
import { ResultNote } from "./ui";

type Step = "password" | "code" | "backup";

/** The page that was asked for before signing in, but only ever one inside the admin area. */
function destination(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/admin\/(?!login)/.test(next) ? next : "/admin";
}

export function LoginForm() {
  const [step, setStep] = useState<Step>("password");
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function attempt(fields: FormData) {
    const field = (name: string) => String(fields.get(name) ?? "").trim();
    if (step === "code") return authClient.twoFactor.verifyTotp({ code: field("code").replace(/\s/g, "") });
    if (step === "backup") return authClient.twoFactor.verifyBackupCode({ code: field("code") });
    return authClient.signIn.email({ email: field("email"), password: String(fields.get("password") ?? "") });
  }

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setProblem(null);
    try {
      const { data, error } = await attempt(fields);
      if (!error) {
        if (!data || !("twoFactorRedirect" in data)) return reloadAt(destination());
        setStep("code");
      } else if (error.status === 429) {
        setProblem("Too many attempts. Please wait a few minutes and try again.");
      } else if (step === "password") {
        // Never say which part was wrong, or whether the account exists.
        setProblem("That email and password do not match.");
      } else {
        setProblem("That code did not work. If you have tried several times, reload this page and start again.");
      }
    } catch {
      setProblem(CONNECTION_ERROR);
    }
    setPending(false);
  }

  function switchMethod() {
    setProblem(null);
    setStep(step === "code" ? "backup" : "code");
  }

  return (
    // "post" keeps the password out of the address bar if JavaScript has not loaded yet.
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-6" aria-label="Sign in">
      {step === "password" ? (
        <>
          <FormField id="login-email" label="Email">
            <input id="login-email" name="email" type="email" required autoComplete="username" className="field-input" />
          </FormField>
          <FormField id="login-password" label="Password">
            <input id="login-password" name="password" type="password" required autoComplete="current-password" className="field-input" />
          </FormField>
        </>
      ) : (
        <FormField
          key={step}
          id="login-code"
          label={step === "code" ? "Six-digit code" : "Backup code"}
          hint={step === "code" ? "From your authenticator app." : "One of the codes you saved. Each works once."}
        >
          <input id="login-code" name="code" required autoFocus autoComplete="one-time-code" inputMode={step === "code" ? "numeric" : "text"} aria-describedby="login-code-hint" className="field-input" />
        </FormField>
      )}
      <ResultNote result={problem ? { ok: false, message: problem } : null} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Checking…" : step === "password" ? "Sign in" : "Verify"}
      </Button>
      {step !== "password" ? (
        <button type="button" onClick={switchMethod} className="min-h-11 self-start text-small underline underline-offset-4">
          {step === "code" ? "Use a backup code instead" : "Use my authenticator app instead"}
        </button>
      ) : null}
    </form>
  );
}
