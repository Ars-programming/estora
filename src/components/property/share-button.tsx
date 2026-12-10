"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

/** Opens the device's share sheet, or copies the link where there is none. */
export function ShareButton({ title }: { title: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function share() {
    const url = window.location.origin + window.location.pathname;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    try {
      if (touch && navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setStatus("copied");
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("failed");
    }
  }

  const Icon = status === "copied" ? Check : Share2;
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex min-h-12 items-center gap-3 border border-stone bg-paper px-5 text-caption font-semibold uppercase tracking-[0.16em] transition-colors duration-500 hover:border-ink"
    >
      <Icon aria-hidden="true" strokeWidth={1.5} className="size-4" />
      <span aria-live="polite">{status === "copied" ? "Link copied" : status === "failed" ? "Copy failed" : "Share"}</span>
    </button>
  );
}
