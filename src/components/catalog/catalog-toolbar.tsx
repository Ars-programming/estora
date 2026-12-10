"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { SORT_LABEL, SORT_OPTIONS, type PropertyFilters, type SortOption } from "@/lib/filters";
import type { FilterPatch, HistoryMode } from "./use-catalog";

interface CatalogToolbarProps {
  filters: PropertyFilters;
  activeCount: number;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  apply: (patch: FilterPatch, mode?: HistoryMode) => void;
}

/** Search box, sort order and (on small screens) the filter button. */
export function CatalogToolbar({ filters, activeCount, drawerOpen, onOpenDrawer, apply }: CatalogToolbarProps) {
  const [draft, setDraft] = useState(filters.q);
  const [syncedQ, setSyncedQ] = useState(filters.q);
  if (filters.q !== syncedQ) {
    // URL changed externally (back/forward, chip removal): adopt it.
    setSyncedQ(filters.q);
    setDraft(filters.q);
  }

  useEffect(() => {
    const q = draft.trim();
    if (q === filters.q) return;
    // The first search adds a history entry; refining it does not, so one Back undoes the search.
    const timer = window.setTimeout(() => apply({ q }, filters.q ? "replace" : "push"), 350);
    return () => window.clearTimeout(timer);
  }, [draft, filters.q, apply]);

  return (
    <div className="flex flex-col gap-4 border-y border-stone py-5 md:flex-row md:items-center md:justify-between">
      <form
        role="search"
        aria-label="Search the collection"
        className="relative w-full md:max-w-md"
        onSubmit={(event) => {
          event.preventDefault();
          apply({ q: draft.trim() });
        }}
      >
        <label htmlFor="catalog-search" className="sr-only">
          Search by residence name or location
        </label>
        <Search aria-hidden="true" strokeWidth={1.4} className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          id="catalog-search"
          type="search"
          value={draft}
          maxLength={80}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Search by name, city or country"
          className="field-input pl-11"
          autoComplete="off"
        />
      </form>

      <div className="flex items-center justify-between gap-3 md:justify-end">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-expanded={drawerOpen}
          aria-controls="filters-drawer"
          className="inline-flex min-h-12 shrink-0 items-center gap-3 border border-ink px-4 sm:px-5 text-caption font-semibold uppercase tracking-[0.16em] lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" strokeWidth={1.4} className="size-4" />
          Filters
          {activeCount > 0 ? (
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-ink text-label text-ivory">
              {activeCount}
            </span>
          ) : null}
        </button>
        <div className="flex min-w-0 items-center gap-3">
          <label htmlFor="catalog-sort" className="hidden text-label font-semibold uppercase tracking-[0.2em] text-muted sm:block">
            Sort
          </label>
          <select
            id="catalog-sort"
            value={filters.sort}
            onChange={(event) => apply({ sort: event.target.value as SortOption })}
            className="field-input select-chevron min-h-12 w-auto min-w-0 cursor-pointer py-2.5"
            aria-label="Sort properties"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
