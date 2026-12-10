import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useRef } from "react";

/** Replaces a form once the message has been saved. */
export function FormSuccess({ title, onReset }: { title: string; onReset: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The submit button has gone, so move focus to the confirmation.
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="flex flex-col items-start py-6" data-testid="form-status">
      <CircleCheck aria-hidden="true" strokeWidth={1.2} className="size-10 text-success" />
      <h2 ref={headingRef} tabIndex={-1} className="mt-6 font-serif text-title-lg leading-tight outline-none">
        {title}
      </h2>
      <p className="mt-4 max-w-md leading-relaxed text-muted">
        It is saved, and the people who run this site can read it. ESTORA is a fictional brand, so{" "}
        <strong className="font-semibold text-ink">nothing has been reserved and no viewing is booked.</strong>
      </p>
      <button type="button" onClick={onReset} className="mt-6 min-h-11 text-small font-semibold underline underline-offset-4 hover:text-bronze-deep">
        Write another message
      </button>
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  return (
    <p className="flex items-start gap-2 border border-danger/40 bg-danger/5 p-4 text-copy text-danger" role="alert" data-testid="form-status">
      <CircleAlert aria-hidden="true" strokeWidth={1.6} className="mt-0.5 size-4 shrink-0" />
      {message ?? "Something went wrong. Please try again."}
    </p>
  );
}
