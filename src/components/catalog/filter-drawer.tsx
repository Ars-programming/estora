"use client";

import { X } from "lucide-react";
import { clearAllFilters, type PropertyFilters } from "@/lib/filters";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { FilterControls } from "./filter-controls";
import type { FilterChange, FilterPatch } from "./use-catalog";

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  filters: PropertyFilters;
  total: number;
  apply: (patch: FilterPatch) => void;
  navigate: (change: FilterChange) => void;
}

/** Filters for phones and tablets. */
export function FilterDrawer({ open, onClose, filters, total, apply, navigate }: FilterDrawerProps) {
  const dialog = useModalDialog(open, onClose);
  return (
    <dialog
      id="filters-drawer"
      {...dialog}
      aria-labelledby="filters-heading-mobile"
      className="drawer-panel m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-ivory p-0 text-ink lg:hidden"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-stone px-6 py-4">
          <h2 id="filters-heading-mobile" className="font-serif text-2xl">
            Refine
          </h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="inline-flex size-11 items-center justify-center">
            <X aria-hidden="true" strokeWidth={1.4} className="size-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <FilterControls filters={filters} onChange={(patch) => apply(patch)} idPrefix="mobile" />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-stone bg-paper px-6 py-4">
          <button
            type="button"
            onClick={() => navigate(clearAllFilters)}
            className="min-h-12 border border-stone text-caption font-semibold uppercase tracking-[0.16em]"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 bg-ink text-caption font-semibold uppercase tracking-[0.16em] text-ivory"
          >
            Show {total}
          </button>
        </div>
      </div>
    </dialog>
  );
}
