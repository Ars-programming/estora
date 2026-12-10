"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/cn";

/** Inside a link: a thin line that appears when the page it leads to is slow to arrive. */
export function LinkHint() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={cn("pointer-events-none absolute inset-x-1 bottom-0.5 h-0.5 bg-current opacity-0", pending && "animate-pulse opacity-100 transition-opacity delay-150")} />;
}
