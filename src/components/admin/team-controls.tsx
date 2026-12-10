"use client";

import { useRef, useState } from "react";
import { addMember, removeMember, resetMember } from "@/app/admin/(panel)/team/actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "./confirm-button";
import { ResultNote, type Result } from "./ui";
import { useFormAction } from "./use-action";

export function AddMember() {
  const form = useRef<HTMLFormElement>(null);
  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const outcome = await addMember(data);
    if (outcome.ok) form.current?.reset();
    return outcome;
  });
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Add a team member">
      <FormField id="member-name" label="Name">
        <input id="member-name" name="name" required maxLength={80} autoComplete="off" className="field-input" />
      </FormField>
      <FormField id="member-email" label="Email">
        <input id="member-email" name="email" type="email" required autoComplete="off" className="field-input" />
      </FormField>
      <FormField id="member-role" label="Role">
        <select id="member-role" name="role" className="field-input select-chevron">
          <option value="editor">Editor</option>
          <option value="owner">Owner</option>
        </select>
      </FormField>
      <ResultNote result={result} />
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add"}
      </Button>
    </form>
  );
}

export function MemberControls({ id, name, isOwner }: { id: string; name: string; isOwner: boolean }) {
  const [result, setResult] = useState<Result | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <ConfirmButton
          label="Reset login"
          question={`Reset the login of ${name}? They are signed out now, and need a new password from you and a new two-step setup.`}
          confirmLabel="Reset login"
          askPassword={isOwner}
          action={async (password) => {
            const outcome = await resetMember(id, password);
            if (outcome.ok) setResult(outcome);
            return outcome;
          }}
        />
        <ConfirmButton label="Remove" question={`Remove ${name}? They will be signed out and lose access immediately.`} confirmLabel="Remove" askPassword={isOwner} action={(password) => removeMember(id, password)} />
      </div>
      <ResultNote result={result} />
    </div>
  );
}
