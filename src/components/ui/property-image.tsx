"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { BrandMark } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

/** `priority` marks the likely largest image: it is preloaded and fetched first. */
type PropertyImageProps = Omit<ImageProps, "onError" | "priority" | "preload" | "loading"> & { alt: string; priority?: boolean };

/**
 * next/image wrapper with a branded fallback. If a remote photograph cannot be
 * loaded, the frame shows a calm placeholder instead of a broken-image icon.
 */
export function PropertyImage({ className, alt, priority = false, ...props }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        role="img"
        aria-label={alt}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-soft via-stone to-[#cbc5ba]",
          className,
        )}
      >
        <BrandMark className="h-16 w-auto text-muted" />
      </span>
    );
  }

  return <Image alt={alt} className={className} preload={priority} fetchPriority={priority ? "high" : undefined} onError={() => setFailed(true)} {...props} />;
}
