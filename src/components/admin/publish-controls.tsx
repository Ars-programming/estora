"use client";

import { deleteProperty, publishProperty } from "@/app/admin/(panel)/properties/actions";
import { Button } from "@/components/ui/button";
import { hasUnsaved } from "@/lib/unsaved";
import { ConfirmButton } from "./confirm-button";
import { ResultNote } from "./ui";
import { useAction } from "./use-action";

interface PublishControlsProps {
  id: string;
  name: string;
  publication: "draft" | "published" | "archived";
  canDelete: boolean;
}

export function PublishControls({ id, name, publication, canDelete }: PublishControlsProps) {
  const { pending, result, run } = useAction(async (target: PublishControlsProps["publication"]) =>
    hasUnsaved() ? { ok: false, message: "Save your changes first, so that nothing is left behind." } : publishProperty(id, target),
  );
  const move = (target: PublishControlsProps["publication"], label: string, primary = false) => (
    <Button size="sm" variant={primary ? "primary" : "secondary"} disabled={pending} onClick={() => run(target)}>
      {label}
    </Button>
  );
  const hide = (target: PublishControlsProps["publication"], label: string) => (
    <ConfirmButton
      label={label}
      question={`Take ${name} off the site? Visitors can no longer see it. You can publish it again at any time.`}
      confirmLabel={label}
      action={async () => {
        run(target);
        return { ok: true };
      }}
    />
  );
  return (
    <div className="flex flex-col gap-3 sm:items-end">
      <div className="flex flex-wrap gap-2">
        {publication !== "published" ? move("published", "Publish", true) : null}
        {publication === "archived" ? move("draft", "Move to drafts") : null}
        {publication === "published" ? hide("draft", "Move to drafts") : null}
        {publication === "published" ? hide("archived", "Archive") : null}
        {publication === "draft" ? move("archived", "Archive") : null}
        {publication === "archived" && canDelete ? (
          <ConfirmButton
            label="Delete"
            question={`Delete ${name} permanently? Its photos are deleted too. Inquiries about it are kept. This cannot be undone.`}
            confirmLabel="Delete permanently"
            action={() => deleteProperty(id)}
          />
        ) : null}
      </div>
      <ResultNote result={result} />
    </div>
  );
}
