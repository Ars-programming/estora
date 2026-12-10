"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { FormField } from "@/components/forms/form-field";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { ResultNote, type Result } from "./ui";
import { useFormAction } from "./use-action";

interface ConfirmButtonProps {
  label: string;
  question: string;
  confirmLabel: string;
  /** Receives the password, if it was asked for. */
  action: (password: string) => Promise<Result>;
  /** For the most serious steps. */
  askPassword?: boolean;
  variant?: ButtonVariant;
  /** Replaces the button, for an icon. */
  trigger?: (open: () => void) => ReactNode;
}

/** A button whose action asks first. */
export function ConfirmButton({ label, question, confirmLabel, action, variant = "secondary", trigger, askPassword = false }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const outcome = await action(String(data.get("password") ?? ""));
    form.current?.reset();
    if (outcome.ok) setOpen(false);
    return outcome;
  });
  const dialog = useModalDialog(open, () => setOpen(false));

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <Button variant={variant} size="sm" onClick={() => setOpen(true)}>
          {label}
        </Button>
      )}
      <dialog {...dialog} aria-labelledby={id} className="dialog-fade m-auto w-[min(92vw,28rem)] whitespace-normal border border-stone bg-paper p-7 text-left text-ink">
        <p id={id} className="text-body leading-relaxed">
          {question}
        </p>
        <form ref={form} method="post" onSubmit={onSubmit}>
          {askPassword ? (
            <FormField id={`${id}-password`} label="Your password" className="mt-6">
              <input id={`${id}-password`} name="password" type="password" required autoComplete="current-password" className="field-input" />
            </FormField>
          ) : null}
          <div className="mt-5">
            <ResultNote result={result} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Working…" : confirmLabel}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
