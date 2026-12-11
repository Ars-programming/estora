"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { parseFilters, queryProperties, serializeFilters, updateFilters, type PropertyFilters } from "@/lib/filters";
import type { PropertySummary } from "@/lib/types";

export type HistoryMode = "push" | "replace";
export type FilterPatch = Partial<PropertyFilters>;
/** The new filters, worked out from the ones in the address right now. */
export type FilterChange = (current: PropertyFilters) => PropertyFilters;

/** Catalog state. The URL is the single source of truth for every filter. */
export function useCatalog(properties: readonly PropertySummary[]) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const result = useMemo(() => queryProperties(properties, filters), [properties, filters]);

  const hrefFor = useCallback(
    (next: PropertyFilters) => {
      const query = serializeFilters(next);
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname],
  );

  const navigate = useCallback(
    (change: FilterChange, mode: HistoryMode = "push") => {
      // Read the address itself: on a slow device, a second choice can arrive
      // before the page has redrawn, and the drawn filters would undo the first.
      const href = hrefFor(change(parseFilters(new URLSearchParams(window.location.search))));
      // Repeating the current search must not add a dead Back-button step.
      if (href === window.location.pathname + window.location.search) return;
      // Native history APIs integrate with the App Router: useSearchParams
      // updates without a server round trip or page reload.
      if (mode === "push") window.history.pushState(null, "", href);
      else window.history.replaceState(null, "", href);
    },
    [hrefFor],
  );

  const apply = useCallback(
    (patch: FilterPatch, mode: HistoryMode = "push") => navigate((current) => updateFilters(current, patch), mode),
    [navigate],
  );

  // Normalize hand-edited or legacy URLs (e.g. "?q=&type=") to the canonical form.
  useEffect(() => {
    if (serializeFilters(filters) !== searchParams.toString()) navigate((current) => current, "replace");
  }, [filters, navigate, searchParams]);

  return { filters, result, hrefFor, navigate, apply };
}
