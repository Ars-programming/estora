import Link from "next/link";
import { cn } from "@/lib/cn";

/** Says, before anything is typed, what happens to it. */
export function PrivacyNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-small leading-relaxed text-muted", className)}>
      ESTORA is a fictional brand, but this form is real: the people who run this site can read what you send.{" "}
      <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
        How it is kept
      </Link>
    </p>
  );
}
