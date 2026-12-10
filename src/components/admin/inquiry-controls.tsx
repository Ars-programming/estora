"use client";

import { useRef } from "react";
import { removeInquiry, saveInquiryStatus, saveNote } from "@/app/admin/(panel)/inquiries/actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { INQUIRY_LABEL } from "@/lib/inquiry-labels";
import { ConfirmButton } from "./confirm-button";
import { ResultNote } from "./ui";
import { useFormAction } from "./use-action";

interface StatusFormProps {
  id: string;
  status: keyof typeof INQUIRY_LABEL;
  assignedTo: string | null;
  team: ReadonlyArray<{ id: string; name: string }>;
}

export function StatusForm({ id, status, assignedTo, team }: StatusFormProps) {
  const { pending, result, onSubmit } = useFormAction((data) => saveInquiryStatus(id, data));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Manage this inquiry">
      <FormField id={`status-${id}`} label="Status">
        <select id={`status-${id}`} name="status" defaultValue={status} className="field-input select-chevron">
          {Object.entries(INQUIRY_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id={`assigned-${id}`} label="Assigned to">
        <select id={`assigned-${id}`} name="assignedTo" defaultValue={assignedTo ?? ""} className="field-input select-chevron">
          <option value="">Nobody</option>
          {team.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </FormField>
      <ResultNote result={result} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

export function NoteForm({ id }: { id: string }) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const outcome = await saveNote(id, data);
    if (outcome.ok) form.current?.reset();
    return outcome;
  });
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col items-start gap-4" aria-label="New note">
      <FormField id={`note-${id}`} label="Add a note" hint="Only the team can see notes." className="w-full">
        <textarea id={`note-${id}`} name="note" rows={3} required maxLength={4000} aria-describedby={`note-${id}-hint`} className="field-input" />
      </FormField>
      <ResultNote result={result} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending}>
        {pending ? "Adding…" : "Add note"}
      </Button>
    </form>
  );
}

export function DeleteInquiry({ id }: { id: string }) {
  return <ConfirmButton label="Delete" question="Delete this inquiry and its notes permanently? This cannot be undone." confirmLabel="Delete permanently" action={() => removeInquiry(id)} />;
}
