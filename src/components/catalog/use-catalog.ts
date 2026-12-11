"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { parseFilters, queryProperties, serializeFilters, updateFilters, type PropertyFilters } from "@/lib/filters";
import type { PropertySummary } from "@/lib/types";

export type HistoryMode = "push" | "replace";
export type FilterPatch = Partial<PropertyFilters>;
/** The new filters, worked out from the ones chosen so far. */
export type FilterChange = (current: PropertyFilters) => PropertyFilters;

/** Catalog state. The URL is the single source of truth for every filter. */
export function useCatalog(properties: readonly PropertySummary[]) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const result = useMemo(() => queryProperties(properties, filters), [properties, filters]);

  // Searches sent to the address but not drawn yet. On a slow device a second choice
  // can arrive before the first is drawn, and until then the router may even put the
  // previous search back in the address, so neither can be trusted to hold the first.
  const sent = useRef<string[]>([]);
  useEffect(() => {
    const drawn = searchParams.toString();
    // Caught up, or the visitor went somewhere else.
    if (drawn === sent.current.at(-1) || !sent.current.includes(drawn)) sent.current = [];
  }, [searchParams]);
  useEffect(() => {
    const forget = () => void (sent.current = []);
    window.addEventListener("popstate", forget);
    return () => window.removeEventListener("popstate", forget);
  }, []);

  const hrefFor = useCallback(
    (next: PropertyFilters) => {
      const query = serializeFilters(next);
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname],
  );

  const navigate = useCallback(
    (change: FilterChange, mode: HistoryMode = "push") => {
      const current = sent.current.at(-1) ?? window.location.search.slice(1);
      const next = change(parseFilters(new URLSearchParams(current)));
      const query = serializeFilters(next);
      // Repeating the current search must not add a dead Back-button step.
      if (query === current) return;
      sent.current.push(query);
      const href = hrefFor(next);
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
