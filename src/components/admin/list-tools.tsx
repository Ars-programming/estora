import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { LinkHint } from "./link-hint";

type Option = { value: string; label: string };

/** What is searched, filtered and sorted by, as it stands in the address. Only the names in `allowed` survive. */
export type ListParams<Name extends string> = Record<Name | "q" | "show", string>;

export function listHref(path: string, params: Record<string, string>, page = 1): string {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `${path}?${query}` : path;
}

export async function readListParams<Name extends string = never>(searchParams: Promise<Record<string, string | string[] | undefined>>, ...extra: Name[]): Promise<{ params: ListParams<Name>; page: number }> {
  const given = await searchParams;
  const names: string[] = ["q", "show", ...extra];
  const read = (name: string) => {
    const value = given[name];
    return typeof value === "string" ? value.trim().slice(0, 100) : "";
  };
  return {
    params: Object.fromEntries(names.map((name) => [name, read(name)])) as ListParams<Name>,
    page: Math.min(10_000, Math.max(1, Math.trunc(Number(given.page)) || 1)),
  };
}

interface ListToolsProps {
  path: string;
  params: Record<string, string>;
  /** The tabs, for `show`. */
  tabs: readonly Option[];
  searchHint: string;
  sorts: readonly Option[];
  /** The first option of each is "any". */
  filters?: ReadonlyArray<{ name: string; label: string; options: readonly Option[] }>;
  prices?: boolean;
}

/** Search box, filters and sorting above an admin list. Works without JavaScript. */
export function ListTools({ path, params, tabs, searchHint, sorts, filters = [], prices = false }: ListToolsProps) {
  const extra = [...filters.map(({ name }) => name), ...(prices ? ["min", "max"] : [])];
  const isFiltered = extra.some((name) => params[name]);
  const select = (name: string, label: string, options: readonly Option[]) => (
    <label key={name} className="flex flex-col gap-1.5 text-small text-muted">
      {label}
      <select name={name} defaultValue={params[name]} className="field-input select-chevron">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
  const price = (name: string, label: string) => (
    <label className="flex flex-col gap-1.5 text-small text-muted">
      {label}
      <input name={name} inputMode="numeric" defaultValue={params[name]} placeholder="Any" className="field-input" />
    </label>
  );

  return (
    <div className="mb-6 flex flex-col gap-4">
      <nav aria-label="Filter">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((option) => (
            <li key={option.value}>
              <Link
                href={listHref(path, { ...params, show: option.value })}
                aria-current={params.show === option.value ? "page" : undefined}
                className={cn("relative inline-flex min-h-11 items-center whitespace-nowrap border px-3 text-copy sm:px-4", params.show === option.value ? "border-ink bg-ink text-ivory" : "border-stone bg-paper hover:border-ink")}
              >
                {option.label}
                <LinkHint />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {/* Visited pages stay mounted, so a new address must show its own values. */}
      <form key={JSON.stringify(params)} action={path} role="search" aria-label="Search this list" className="flex flex-col gap-3">
        {params.show ? <input type="hidden" name="show" value={params.show} /> : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1.5 text-small text-muted">
            Search
            <input name="q" type="search" defaultValue={params.q} placeholder={searchHint} className="field-input" />
          </label>
          {select("sort", "Sort by", sorts)}
          <Button type="submit" variant="secondary">
            Apply
          </Button>
        </div>
        {extra.length > 0 ? (
          <details open={isFiltered || undefined}>
            <summary className="inline-flex min-h-11 cursor-pointer items-center text-copy underline underline-offset-4">More filters</summary>
            <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {filters.map(({ name, label, options }) => select(name, label, options))}
              {prices ? (
                <>
                  {price("min", "Lowest price (USD)")}
                  {price("max", "Highest price (USD)")}
                </>
              ) : null}
            </div>
          </details>
        ) : null}
      </form>
      {params.q || isFiltered ? (
        <Link href={listHref(path, { show: params.show, sort: params.sort })} className="inline-flex min-h-11 items-center self-start text-copy underline underline-offset-4">
          Clear search and filters
        </Link>
      ) : null}
    </div>
  );
}

export function Pages({ path, params, page, total, size }: { path: string; params: Record<string, string>; page: number; total: number; size: number }) {
  const last = Math.max(1, Math.ceil(total / size));
  if (last === 1) return null;
  const link = (to: number, label: string) => (
    <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={listHref(path, params, to)}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between text-copy">
      {page > 1 ? link(page - 1, "Previous") : <span />}
      <span className="text-muted">
        Page {page} of {last}
      </span>
      {page < last ? link(page + 1, "Next") : <span />}
    </nav>
  );
}
