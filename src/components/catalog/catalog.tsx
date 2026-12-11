"use client";

import { useRef, useState } from "react";
import { clearAllFilters, getActiveFilterKeys } from "@/lib/filters";
import type { PropertySummary } from "@/lib/types";
import { pluralize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { PropertyCard } from "@/components/property/property-card";
import { ActiveFilters } from "./active-filters";
import { CatalogToolbar } from "./catalog-toolbar";
import { FilterControls } from "./filter-controls";
import { FilterDrawer } from "./filter-drawer";
import { Pagination } from "./pagination";
import { useCatalog } from "./use-catalog";

export function Catalog({ properties }: { properties: readonly PropertySummary[] }) {
  const { filters, result, hrefFor, navigate, apply } = useCatalog(properties);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const activeCount = getActiveFilterKeys(filters).length;
  const clearAll = () => navigate(clearAllFilters);
  const mixesPrices = filters.sort !== "newest" && filters.status === null && result.total > 0;

  const goToPage = (page: number) => {
    navigate((current) => ({ ...current, page }));
    resultsRef.current?.focus({ preventScroll: true });
    // Smooth or instant scrolling follows the CSS, which respects reduced motion.
    resultsRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="container-site pb-section">
      <CatalogToolbar filters={filters} activeCount={activeCount} drawerOpen={drawerOpen} onOpenDrawer={() => setDrawerOpen(true)} apply={apply} />

      <div className="mt-10 grid gap-12 lg:grid-cols-[17.5rem_1fr] lg:gap-14 xl:grid-cols-[19rem_1fr]">
        <aside aria-labelledby="filters-heading-desktop" className="hidden lg:block">
          <div className="sticky top-24 -m-1 -mr-4 max-h-[calc(100dvh-7rem)] overflow-y-auto p-1 [scrollbar-color:var(--color-muted)_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]">
            <div className="mb-8 flex items-baseline justify-between [@media(max-height:64rem)]:mb-4">
              <h2 id="filters-heading-desktop" className="font-serif text-2xl">
                Refine
              </h2>
              {activeCount > 0 ? (
                <button type="button" onClick={clearAll} className="link-underline text-small text-muted hover:text-ink">
                  Clear all
                </button>
              ) : null}
            </div>
            <FilterControls filters={filters} onChange={apply} idPrefix="desktop" />
          </div>
        </aside>

        <div ref={resultsRef} tabIndex={-1} className="scroll-mt-28 outline-none">
          <p aria-live="polite" aria-atomic="true" className="text-copy text-muted" data-testid="result-count">
            {result.total === 0 ? (
              "No residences match these filters"
            ) : (
              <>
                Showing{" "}
                <span className="text-ink">
                  {result.start}–{result.end}
                </span>{" "}
                of <span className="text-ink">{pluralize(result.total, "residence")}</span>
              </>
            )}
          </p>
          {mixesPrices ? <p className="mt-1 text-small text-muted">Homes for sale first, then monthly rentals.</p> : null}

          <ActiveFilters filters={filters} navigate={navigate} />

          {result.total === 0 ? (
            <div className="mt-10 border border-stone bg-paper px-6 py-16 text-center sm:px-12" data-testid="empty-state">
              <p className="eyebrow">No matches</p>
              <h2 className="mx-auto mt-4 max-w-md font-serif text-title-lg leading-tight">Nothing in the collection fits this search — yet.</h2>
              <p className="mx-auto mt-4 max-w-md text-muted">
                Try widening the price range, reducing the number of bedrooms or searching for another destination.
              </p>
              <Button variant="secondary" className="mt-8" onClick={clearAll}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <ul className="mt-8 grid gap-x-7 gap-y-12 sm:grid-cols-2 2xl:grid-cols-3" aria-label="Properties">
              {result.items.map((property, index) => (
                <li key={property.id}>
                  <PropertyCard
                    property={property}
                    format="landscape"
                    priority={index === 0}
                    sizes="(min-width: 1536px) 26vw, (min-width: 1024px) 34vw, (min-width: 640px) 48vw, 100vw"
                    headingLevel="h2"
                  />
                </li>
              ))}
            </ul>
          )}

          {result.pageCount > 1 ? (
            <Pagination page={result.page} pageCount={result.pageCount} hrefFor={(page) => hrefFor({ ...filters, page })} onNavigate={goToPage} />
          ) : null}
        </div>
      </div>

      <FilterDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} filters={filters} total={result.total} apply={apply} navigate={navigate} />
    </div>
  );
}
