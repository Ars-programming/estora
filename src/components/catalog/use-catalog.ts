"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { parseFilters, queryProperties, serializeFilters, updateFilters, type PropertyFilters } from "@/lib/filters";
import type { PropertySummary } from "@/lib/types";

export type HistoryMode = "push" | "replace";
export type FilterPatch = Partial<PropertyFilters>;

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
    (next: PropertyFilters, mode: HistoryMode = "push") => {
      const href = hrefFor(next);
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
    (patch: FilterPatch, mode: HistoryMode = "push") => navigate(updateFilters(filters, patch), mode),
    [filters, navigate],
  );

  // Normalize hand-edited or legacy URLs (e.g. "?q=&type=") to the canonical form.
  useEffect(() => {
    if (serializeFilters(filters) !== searchParams.toString()) navigate(filters, "replace");
  }, [filters, navigate, searchParams]);

  return { filters, result, hrefFor, navigate, apply };
}
