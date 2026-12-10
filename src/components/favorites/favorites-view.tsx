"use client";

import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useFavorites, useHydrated } from "@/lib/favorites-store";
import type { PropertySummary } from "@/lib/types";
import { pluralize } from "@/lib/format";
import { PropertyCard } from "@/components/property/property-card";
import { ButtonLink } from "@/components/ui/button";

export function FavoritesView({ properties }: { properties: readonly PropertySummary[] }) {
  const hydrated = useHydrated();
  const { favorites, remove, clear, restore } = useFavorites();
  const [undo, setUndo] = useState<{ list: readonly string[]; label: string } | null>(null);
  const saved = useMemo(() => {
    const bySlug = new Map(properties.map((p) => [p.slug, p]));
    return favorites.map((slug) => bySlug.get(slug)).filter((p): p is PropertySummary => p !== undefined);
  }, [favorites, properties]);

  // Drop the undo offer when the visitor leaves the page (it stays mounted, hidden).
  useEffect(() => () => setUndo(null), []);

  const undoBar = (
    <div role="status" className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-md empty:hidden">
      {undo ? (
        <p className="flex items-center justify-between gap-4 bg-ink py-2 pl-5 pr-2 text-copy text-ivory shadow-lg" data-on-dark="">
          {undo.label}
          <button
            type="button"
            onClick={() => {
              restore(undo.list);
              setUndo(null);
            }}
            className="min-h-11 px-4 text-caption font-semibold uppercase tracking-[0.16em] underline underline-offset-4"
          >
            Undo
          </button>
        </p>
      ) : null}
    </div>
  );

  if (!hydrated) {
    return (
      <div className="container-site pb-section" aria-busy="true">
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/5] animate-pulse bg-stone-soft" />
          ))}
        </div>
        <p className="sr-only">Loading your saved residences…</p>
      </div>
    );
  }

  if (saved.length === 0) {
    return (
      <div className="container-site pb-section">
        <div className="border border-stone bg-paper px-6 py-20 text-center" data-testid="favorites-empty">
          <Heart aria-hidden="true" strokeWidth={1.2} className="mx-auto size-10 text-bronze" />
          <h2 className="mx-auto mt-6 max-w-md font-serif text-title-lg leading-tight">You have not saved any residences yet.</h2>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Select the heart on any property to keep it here. Favorites are stored only in this browser.
          </p>
          <ButtonLink href="/properties" className="mt-9">
            Explore the collection
          </ButtonLink>
        </div>
        {undoBar}
      </div>
    );
  }

  return (
    <div className="container-site pb-section">
      <div className="flex flex-col justify-between gap-4 border-y border-stone py-5 sm:flex-row sm:items-center">
        <p className="text-muted" aria-live="polite" data-testid="favorites-total">
          {pluralize(saved.length, "saved residence")}
        </p>
        <button
          type="button"
          onClick={() => {
            setUndo({ list: favorites, label: "All favorites cleared." });
            clear();
          }}
          className="inline-flex min-h-11 items-center gap-2 self-start text-caption font-semibold uppercase tracking-[0.16em] hover:text-bronze-deep sm:self-auto"
        >
          <Trash2 aria-hidden="true" strokeWidth={1.4} className="size-4" />
          Clear all favorites
        </button>
      </div>
      <ul className="mt-10 grid gap-x-7 gap-y-14 sm:grid-cols-2 lg:grid-cols-3" aria-label="Saved properties">
        {saved.map((property) => (
          <li key={property.id} className="flex flex-col">
            <PropertyCard property={property} headingLevel="h2" format="landscape" />
            <div className="mt-4 flex items-center justify-between gap-4">
              <Link href={`/properties/${property.slug}`} className="text-caption font-semibold uppercase tracking-[0.16em] underline-offset-4 hover:underline">
                View details
              </Link>
              <button
                type="button"
                onClick={() => {
                  setUndo({ list: favorites, label: `${property.name} removed.` });
                  remove(property.slug);
                }}
                className="inline-flex min-h-11 items-center gap-2 text-small text-muted hover:text-danger"
                aria-label={`Remove ${property.name} from favorites`}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.4} className="size-4" />
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {undoBar}
    </div>
  );
}
