"use client";

import type { ReactNode } from "react";
import { PROPERTY_TYPES } from "@/lib/types";
import { TYPE_LABEL, formatCompactPrice } from "@/lib/format";
import { priceStepsFor, type PropertyFilters } from "@/lib/filters";
import { cn } from "@/lib/cn";

import type { FilterPatch } from "./use-catalog";

interface ChipOption<T> {
  value: T;
  label: string;
}

function ChipGroup<T extends string | number | null>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-label font-semibold uppercase tracking-[0.2em] text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const id = `${name}-${String(option.value ?? "any")}`;
          const checked = option.value === value;
          return (
            <label
              key={id}
              htmlFor={id}
              className={cn(
                "relative inline-flex min-h-11 cursor-pointer items-center border px-4 text-small transition-colors duration-300",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bronze-deep",
                checked ? "border-ink bg-ink text-ivory" : "border-stone bg-paper text-ink hover:border-ink",
              )}
            >
              <input
                id={id}
                type="radio"
                name={name}
                className="sr-only"
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-semibold uppercase tracking-[0.2em] text-ink">
        {label}
      </label>
      <select id={id} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="field-input select-chevron cursor-pointer disabled:cursor-not-allowed disabled:bg-stone-soft disabled:text-muted">
        {children}
      </select>
    </div>
  );
}

const toNumberOrNull = (value: string): number | null => (value === "" ? null : Number(value));

const AREA_STEPS = [100, 150, 200, 300, 500, 750];

export function FilterControls({
  filters,
  onChange,
  idPrefix,
}: {
  filters: PropertyFilters;
  onChange: (patch: FilterPatch) => void;
  idPrefix: string;
}) {
  const steps = priceStepsFor(filters.status);
  const priceHint = filters.status === "rent" ? " / month" : "";

  return (
    <div className="flex flex-col gap-9 lg:[@media(max-height:64rem)]:gap-5">
      <ChipGroup
        legend="Listing"
        name={`${idPrefix}-status`}
        value={filters.status}
        onChange={(status) => onChange({ status })}
        options={[
          { value: null, label: "All" },
          { value: "sale", label: "Buy" },
          { value: "rent", label: "Rent" },
        ]}
      />

      <ChipGroup
        legend="Property type"
        name={`${idPrefix}-type`}
        value={filters.type}
        onChange={(type) => onChange({ type })}
        options={[{ value: null, label: "All" }, ...PROPERTY_TYPES.map((type) => ({ value: type, label: TYPE_LABEL[type] }))]}
      />

      <div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          id={`${idPrefix}-min-price`}
          label="Min price"
          disabled={filters.status === null}
          value={filters.minPrice === null ? "" : String(filters.minPrice)}
          onChange={(value) => onChange({ minPrice: toNumberOrNull(value) })}
        >
          <option value="">No min</option>
          {steps
            .filter((step) => filters.maxPrice === null || step <= filters.maxPrice)
            .map((step) => (
              <option key={step} value={step}>
                {formatCompactPrice(step)}
                {priceHint}
              </option>
            ))}
        </SelectField>
        <SelectField
          id={`${idPrefix}-max-price`}
          label="Max price"
          disabled={filters.status === null}
          value={filters.maxPrice === null ? "" : String(filters.maxPrice)}
          onChange={(value) => onChange({ maxPrice: toNumberOrNull(value) })}
        >
          <option value="">No max</option>
          {steps
            .filter((step) => filters.minPrice === null || step >= filters.minPrice)
            .map((step) => (
              <option key={step} value={step}>
                {formatCompactPrice(step)}
                {priceHint}
              </option>
            ))}
        </SelectField>
      </div>
      {filters.status === null ? (
        <p className="mt-2 text-small text-muted">Choose Buy or Rent to filter by price.</p>
      ) : null}
      </div>

      <ChipGroup
        legend="Bedrooms"
        name={`${idPrefix}-beds`}
        value={filters.beds}
        onChange={(beds) => onChange({ beds })}
        options={[{ value: null, label: "Any" }, ...[1, 2, 3, 4, 5].map((n) => ({ value: n, label: `${n}+` }))]}
      />

      <ChipGroup
        legend="Bathrooms"
        name={`${idPrefix}-baths`}
        value={filters.baths}
        onChange={(baths) => onChange({ baths })}
        options={[{ value: null, label: "Any" }, ...[1, 2, 3, 4].map((n) => ({ value: n, label: `${n}+` }))]}
      />

      <SelectField
        id={`${idPrefix}-min-area`}
        label="Minimum area"
        value={filters.minArea === null ? "" : String(filters.minArea)}
        onChange={(value) => onChange({ minArea: toNumberOrNull(value) })}
      >
        <option value="">Any size</option>
        {AREA_STEPS.map((step) => (
          <option key={step} value={step}>
            {step}+ m²
          </option>
        ))}
      </SelectField>

      <label
        htmlFor={`${idPrefix}-waterfront`}
        className="flex min-h-11 cursor-pointer items-center justify-between gap-4 border-t border-stone pt-6 text-copy lg:[@media(max-height:64rem)]:pt-4"
      >
        <span>Waterfront only</span>
        <input
          id={`${idPrefix}-waterfront`}
          type="checkbox"
          checked={filters.waterfront}
          onChange={(event) => onChange({ waterfront: event.target.checked })}
          className="size-5 cursor-pointer accent-ink"
        />
      </label>
    </div>
  );
}
