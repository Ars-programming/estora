import { CircleAlert, CircleCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function PageTitle({ title, children, note, back }: { title: string; note?: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5 pb-8">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="mb-1 inline-flex min-h-11 items-center text-copy text-muted underline underline-offset-4 hover:text-ink">
            ← {back.label}
          </Link>
        ) : null}
        <h1 className="break-words font-serif text-title-lg leading-tight">{title}</h1>
        {note ? <p className="mt-2 break-words text-copy text-muted">{note}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}

export function Panel({ title, id, children, className }: { title?: string; id?: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={title ? id : undefined} className={cn("border border-stone bg-paper p-5 sm:p-7", className)}>
      {title ? (
        <h2 id={id} className="mb-5 font-serif text-title-sm">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export interface Result {
  ok: boolean;
  message?: string;
  /** The login ended. */
  expired?: boolean;
  /** Where to go next. */
  href?: string;
  /** Problems by field name. */
  errors?: Record<string, string>;
}

/** Announced to screen readers when it changes. */
export function ResultNote({ result }: { result: Result | null }) {
  return (
    <div role={result && !result.ok ? "alert" : "status"}>
      {result?.message ? (
        <p className={cn("flex items-start gap-2 text-copy", result.ok ? "text-success" : "text-danger")}>
          {result.ok ? <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          <span>
            {result.message}
            {result.expired ? (
              <a href="/admin/login" target="_blank" className="ml-1 font-semibold underline underline-offset-4">
                Sign in (new tab)
              </a>
            ) : null}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function Tag({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "strong" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap border px-2.5 py-1 text-caption font-semibold",
        tone === "plain" && "border-stone text-muted",
        tone === "strong" && "border-ink bg-ink text-ivory",
        tone === "warn" && "border-danger/40 text-danger",
      )}
    >
      {children}
    </span>
  );
}

/** For a list with nothing in it. */
export function Empty({ children, href, action }: { children: ReactNode; href?: string; action?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 border border-stone bg-paper p-10 text-center">
      <p className="text-muted">{children}</p>
      {href ? (
        <Link href={href} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {action}
        </Link>
      ) : null}
    </div>
  );
}
