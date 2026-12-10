"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/lib/favorites-store";
import { cn } from "@/lib/cn";

interface FavoriteButtonProps {
  slug: string;
  name: string;
  variant?: "overlay" | "inline";
  className?: string;
}

export function FavoriteButton({ slug, name, variant = "overlay", className }: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites();
  const active = isFavorite(slug);
  const label = active ? `Remove ${name} from favorites` : `Save ${name} to favorites`;

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={() => toggle(slug)}
        aria-pressed={active}
        aria-label={label}
        className={cn(
          "inline-flex min-h-12 items-center gap-3 border px-5 text-caption font-semibold uppercase tracking-[0.16em] transition-colors duration-500",
          active ? "border-ink bg-ink text-ivory" : "border-stone bg-paper text-ink hover:border-ink",
          className,
        )}
      >
        <Heart aria-hidden="true" strokeWidth={1.5} className={cn("size-4", active && "fill-current")} />
        <span>{active ? "Saved" : "Save"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full bg-paper/90 text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)] backdrop-blur-sm transition-[background-color,transform,color] duration-500 hover:scale-105 hover:bg-paper active:scale-95",
        active && "text-bronze-deep",
        className,
      )}
    >
      <Heart aria-hidden="true" strokeWidth={1.5} className={cn("size-[1.1rem] transition-transform duration-500", active && "scale-110 fill-current")} />
    </button>
  );
}
