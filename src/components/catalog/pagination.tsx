import { ArrowLeft, ArrowRight } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PaginationProps {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
  onNavigate: (page: number) => void;
}

const stepClass = "inline-flex min-h-11 items-center gap-2 text-caption font-semibold uppercase tracking-[0.16em]";

export function Pagination({ page, pageCount, hrefFor, onNavigate }: PaginationProps) {
  // Plain clicks stay on the page; modified clicks (new tab) use the real link.
  const go = (target: number) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  const step = (target: number, label: string, children: ReactNode) =>
    target >= 1 && target <= pageCount ? (
      <a href={hrefFor(target)} onClick={go(target)} aria-label={label} className={cn(stepClass, "hover:text-bronze-deep")}>
        {children}
      </a>
    ) : (
      <span aria-hidden="true" className={cn(stepClass, "invisible")}>
        {children}
      </span>
    );

  return (
    <nav aria-label="Pagination" className="mt-16 flex items-center justify-between gap-4 border-t border-stone pt-8">
      {step(
        page - 1,
        "Previous page",
        <>
          <ArrowLeft aria-hidden="true" strokeWidth={1.4} className="size-4" />
          <span className="hidden sm:inline">Previous</span>
        </>,
      )}
      <ol className="flex items-center gap-1">
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
          <li key={n}>
            <a
              href={hrefFor(n)}
              onClick={go(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
              className={cn(
                "inline-flex size-11 items-center justify-center font-serif text-lg transition-colors",
                n === page ? "bg-ink text-ivory" : "hover:bg-stone-soft",
              )}
            >
              {n}
            </a>
          </li>
        ))}
      </ol>
      {step(
        page + 1,
        "Next page",
        <>
          <span className="hidden sm:inline">Next</span>
          <ArrowRight aria-hidden="true" strokeWidth={1.4} className="size-4" />
        </>,
      )}
    </nav>
  );
}
