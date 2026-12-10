import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Top-of-page heading block that clears the fixed header. */
export function PageIntro({
  eyebrow,
  title,
  description,
  children,
  className,
  compact = false,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Less space, for pages where the content matters more than the welcome. */
  compact?: boolean;
}) {
  return (
    <section className={cn("container-site", compact ? "pb-8 pt-28 lg:pb-10 lg:pt-32" : "pb-12 pt-32 lg:pb-16 lg:pt-44", className)}>
      <p className={cn("eyebrow animate-fade-up", compact ? "mb-4" : "mb-6")}>{eyebrow}</p>
      <h1 className="text-h1 max-w-4xl animate-fade-up [animation-delay:80ms]">{title}</h1>
      {description ? (
        <div className={cn(compact ? "mt-5" : "mt-7", "max-w-2xl animate-fade-up text-body leading-relaxed text-muted [animation-delay:160ms]")}>
          {description}
        </div>
      ) : null}
      {children}
    </section>
  );
}
