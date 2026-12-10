import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

export function DemoNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-3 border border-stone bg-stone-soft/60 px-4 py-3 text-small leading-relaxed text-muted", className)}>
      <Info aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-bronze-deep" />
      <span>{children}</span>
    </p>
  );
}
