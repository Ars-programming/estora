"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { saveProperty } from "@/app/admin/(panel)/properties/actions";
import { describedBy, FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_LABEL, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import { AVAILABILITIES, LISTING_STATUSES, PROPERTY_TYPES, type Availability, type ListingStatus, type PropertyType } from "@/lib/types";
import { useUnsavedWarning } from "@/lib/unsaved";
import { Panel, ResultNote, type Result } from "./ui";
import { useFormAction } from "./use-action";

export interface EditableProperty {
  id: string;
  version: number;
  name: string;
  slug: string;
  summary: string;
  city: string;
  country: string;
  address: string;
  price: number;
  status: ListingStatus;
  type: PropertyType;
  availability: Availability;
  bedrooms: number;
  bathrooms: number;
  area: number;
  plotArea: number | null;
  yearBuilt: number;
  parking: number;
  waterfront: boolean;
  featured: boolean;
  description: string[];
  features: string[];
  amenities: string[];
}

interface FieldSpec {
  name: string;
  label: string;
  value?: string | number | null;
  hint?: string;
  optional?: boolean;
}

export function PropertyForm({ property }: { property?: EditableProperty }) {
  // Visited pages stay mounted but hidden, so ids must be unique per form.
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [unsaved, setUnsaved] = useState(false);
  useUnsavedWarning(unsaved);
  const { pending, result, onSubmit } = useFormAction(async (data) => {
    const outcome = await saveProperty(property?.id ?? null, property?.version ?? null, data);
    if (outcome.ok) setUnsaved(false);
    if (outcome.href) {
      // This page stays in memory, so leave it empty for the next property.
      form.current?.reset();
      router.push(outcome.href);
    }
    return outcome;
  });

  // A correction removes its error at once, without waiting for the next save.
  const [corrected, setCorrected] = useState<{ result: Result | null; names: string[] }>({ result: null, names: [] });
  const names = corrected.result === result ? corrected.names : [];
  const errors = Object.fromEntries(Object.entries(result?.errors ?? {}).filter(([name]) => !names.includes(name)));
  const onEdit = ({ target }: React.FormEvent<HTMLFormElement>) => {
    setUnsaved(true);
    const { name } = target as HTMLInputElement;
    if (errors[name]) setCorrected({ result, names: [...names, name] });
  };

  // After a failed save, move to the first field that needs attention.
  useEffect(() => {
    if (result?.errors) form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [result]);

  const control = ({ name, hint }: FieldSpec) => ({
    id: `${uid}-${name}`,
    name,
    className: "field-input",
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": describedBy(`${uid}-${name}`, !!errors[name], !!hint),
  });
  const field = (spec: FieldSpec, input: React.ReactNode) => (
    <FormField key={spec.name} id={`${uid}-${spec.name}`} label={spec.label} hint={spec.hint} optional={spec.optional} error={errors[spec.name]}>
      {input}
    </FormField>
  );
  const text = (spec: FieldSpec) => field(spec, <input {...control(spec)} defaultValue={spec.value ?? ""} autoComplete="off" />);
  const number = (spec: FieldSpec) => field(spec, <input {...control(spec)} inputMode="numeric" defaultValue={spec.value ?? ""} autoComplete="off" />);
  const area = (spec: FieldSpec, rows: number) => field(spec, <textarea {...control(spec)} rows={rows} defaultValue={spec.value ?? ""} />);
  const select = <T extends string>(spec: FieldSpec, options: readonly T[], labels: Record<T, string>) =>
    field(
      spec,
      <select {...control(spec)} className="field-input select-chevron" defaultValue={spec.value ?? options[0]}>
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option]}
          </option>
        ))}
      </select>,
    );
  const tick = (name: string, label: string, checked = false) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={checked} className="size-5 accent-ink" />
      {label}
    </label>
  );

  return (
    <form ref={form} onSubmit={onSubmit} onInput={onEdit} noValidate className="flex flex-col gap-6" aria-label="Property details">
      <Panel title="Basics" id={`${uid}-panel-basics`}>
        <div className="grid gap-5 sm:grid-cols-2">
          {text({ name: "name", label: "Name", value: property?.name })}
          {text({
            name: "slug",
            label: "Web address",
            value: property?.slug,
            optional: true,
            hint: property ? "If you change it, the old address still works." : "Leave empty to make one from the name.",
          })}
          <div className="sm:col-span-2">{text({ name: "summary", label: "Summary", value: property?.summary, hint: "One sentence, shown on cards and in search results." })}</div>
          {text({ name: "city", label: "City", value: property?.city })}
          {text({ name: "country", label: "Country", value: property?.country })}
          <div className="sm:col-span-2">{text({ name: "address", label: "Address", value: property?.address })}</div>
        </div>
      </Panel>

      <Panel title="Price and status" id={`${uid}-panel-price`}>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {select({ name: "status", label: "Listing", value: property?.status }, LISTING_STATUSES, STATUS_LABEL)}
          {number({ name: "price", label: "Price (USD)", value: property?.price, hint: "For rentals, the price per month." })}
          {select({ name: "type", label: "Type", value: property?.type }, PROPERTY_TYPES, TYPE_LABEL)}
          {select({ name: "availability", label: "Availability", value: property?.availability }, AVAILABILITIES, AVAILABILITY_LABEL)}
        </div>
      </Panel>

      <Panel title="Facts" id={`${uid}-panel-facts`}>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {number({ name: "bedrooms", label: "Bedrooms", value: property?.bedrooms })}
          {number({ name: "bathrooms", label: "Bathrooms", value: property?.bathrooms })}
          {number({ name: "parking", label: "Parking", value: property?.parking ?? 0 })}
          {number({ name: "area", label: "Interior m²", value: property?.area })}
          {number({ name: "plotArea", label: "Plot m²", value: property?.plotArea, optional: true })}
          {number({ name: "yearBuilt", label: "Year built", value: property?.yearBuilt })}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-8">
          {tick("waterfront", "Waterfront", property?.waterfront)}
          {tick("featured", "Feature on the homepage", property?.featured)}
        </div>
      </Panel>

      <Panel title="Description" id={`${uid}-panel-words`}>
        <div className="flex flex-col gap-5">
          {area({ name: "description", label: "Description", value: property?.description.join("\n\n"), hint: "Leave a blank line between paragraphs." }, 8)}
          <div className="grid gap-5 sm:grid-cols-2">
            {area({ name: "features", label: "Features", value: property?.features.join("\n"), hint: "One per line." }, 6)}
            {area({ name: "amenities", label: "Amenities", value: property?.amenities.join("\n"), hint: "One per line." }, 6)}
          </div>
        </div>
      </Panel>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone bg-ivory px-1 py-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : property ? "Save changes" : "Create draft"}
        </Button>
        {unsaved && !pending && result?.ok !== false ? <p className="text-copy text-muted">You have unsaved changes.</p> : <ResultNote result={result} />}
      </div>
    </form>
  );
}
