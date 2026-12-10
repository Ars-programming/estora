import { X } from "lucide-react";
import { clearAllFilters, clearFilter, describeFilter, getActiveFilterKeys, type PropertyFilters } from "@/lib/filters";

/** Removable chips for every filter in use. */
export function ActiveFilters({ filters, navigate }: { filters: PropertyFilters; navigate: (next: PropertyFilters) => void }) {
  const activeKeys = getActiveFilterKeys(filters);
  if (activeKeys.length === 0) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Active filters" role="group">
      {activeKeys.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => navigate(clearFilter(filters, key))}
          className="inline-flex min-h-9 items-center gap-2 border border-stone bg-paper px-3 text-small transition-colors hover:border-ink"
          aria-label={`Remove filter: ${describeFilter(key, filters)}`}
        >
          {describeFilter(key, filters)}
          <X aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={() => navigate(clearAllFilters(filters))}
        className="ml-1 min-h-9 px-2 text-small font-semibold text-ink underline underline-offset-4 hover:text-bronze-deep"
      >
        Clear all filters
      </button>
    </div>
  );
}
