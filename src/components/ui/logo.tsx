import Link from "next/link";
import { cn } from "@/lib/cn";

/** The ESTORA mark: an E standing inside an arched doorway. Also used in icon.svg. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={className}>
      <path d="M1 39V16a15 15 0 0 1 30 0v23Z" />
      <path d="M22 13H11v18h11M11 22h8" />
    </svg>
  );
}

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="ESTORA — home"
      className={cn("group/logo inline-flex items-center gap-3 transition-colors duration-500", onDark ? "text-ivory" : "text-ink", className)}
    >
      <BrandMark className={cn("h-8 w-auto", onDark ? "text-ivory" : "text-bronze-deep")} />
      <span aria-hidden="true" className="font-serif text-title-sm leading-none tracking-[0.28em]">
        ESTORA
      </span>
    </Link>
  );
}
