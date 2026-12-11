import { LISTING_STATUSES, PROPERTY_TYPES, type ListingStatus, type Property, type PropertyType } from "./types";
import { formatCompactPrice, STATUS_LABEL, TYPE_LABEL } from "./format";

/** The subset of listing fields the catalog needs to search, filter and sort. */
export type Filterable = Pick<
  Property,
  "name" | "city" | "country" | "address" | "price" | "status" | "type" | "bedrooms" | "bathrooms" | "area" | "waterfront" | "features" | "amenities" | "createdAt"
>;

export const SORT_OPTIONS = ["newest", "price-asc", "price-desc"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const SORT_LABEL: Record<SortOption, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

export const PAGE_SIZE = 12;

export interface PropertyFilters {
  q: string;
  status: ListingStatus | null;
  type: PropertyType | null;
  minPrice: number | null;
  maxPrice: number | null;
  beds: number | null;
  baths: number | null;
  minArea: number | null;
  waterfront: boolean;
  sort: SortOption;
  page: number;
}

export const DEFAULT_FILTERS: PropertyFilters = {
  q: "",
  status: null,
  type: null,
  minPrice: null,
  maxPrice: null,
  beds: null,
  baths: null,
  minArea: null,
  waterfront: false,
  sort: "newest",
  page: 1,
};

const MAX_QUERY_LENGTH = 80;
const MAX_NUMERIC = 1_000_000_000;

type ParamSource = Pick<URLSearchParams, "get">;

function isOneOf<T extends string>(values: readonly T[], value: string | null): value is T {
  return value !== null && (values as readonly string[]).includes(value);
}

/** Parses a non-negative integer; anything invalid becomes null. */
function parsePositiveInt(raw: string | null, max = MAX_NUMERIC): number | null {
  if (raw === null || raw.trim() === "") return null;
  if (!/^\d+$/.test(raw.trim())) return null;
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value <= 0 || value > max) return null;
  return value;
}

/**
 * Converts untrusted URL search params into a validated filter object.
 * Unknown or malformed values are dropped rather than throwing.
 */
export function parseFilters(params: ParamSource): PropertyFilters {
  const rawStatus = params.get("status");
  const rawType = params.get("type");
  const rawSort = params.get("sort");
  const status = isOneOf(LISTING_STATUSES, rawStatus) ? rawStatus : null;
  // Sale prices and monthly rents are different scales, so a price range only means something for one of them.
  let minPrice = status ? parsePositiveInt(params.get("minPrice")) : null;
  let maxPrice = status ? parsePositiveInt(params.get("maxPrice")) : null;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  return {
    q: (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    status,
    type: isOneOf(PROPERTY_TYPES, rawType) ? rawType : null,
    minPrice,
    maxPrice,
    beds: parsePositiveInt(params.get("beds"), 20),
    baths: parsePositiveInt(params.get("baths"), 20),
    minArea: parsePositiveInt(params.get("minArea"), 100_000),
    waterfront: params.get("waterfront") === "1",
    sort: isOneOf(SORT_OPTIONS, rawSort) ? rawSort : "newest",
    page: parsePositiveInt(params.get("page"), 1000) ?? 1,
  };
}

/** Serializes filters into a canonical, minimal query string (no leading "?"). */
export function serializeFilters(filters: PropertyFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.type) params.set("type", filters.type);
  if (filters.minPrice !== null) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== null) params.set("maxPrice", String(filters.maxPrice));
  if (filters.beds !== null) params.set("beds", String(filters.beds));
  if (filters.baths !== null) params.set("baths", String(filters.baths));
  if (filters.minArea !== null) params.set("minArea", String(filters.minArea));
  if (filters.waterfront) params.set("waterfront", "1");
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

/** Lower-cases and strips diacritics so "Cote" matches "Côte". */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Every whitespace-separated term must appear in the title or location fields, or
 * start a word in the features or amenities, so "pool" finds "Heated pool".
 */
export function matchesQuery(property: Filterable, query: string): boolean {
  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalizeText(
    [property.name, property.city, property.country, property.address].join(" "),
  );
  const words = normalizeText([...property.features, ...property.amenities].join(" ")).split(/[^\p{L}\p{N}]+/u);
  return terms.every((term) => haystack.includes(term) || words.some((word) => word.startsWith(term)));
}

export function applyFilters<T extends Filterable>(properties: readonly T[], filters: PropertyFilters): T[] {
  return properties.filter((property) => {
    if (!matchesQuery(property, filters.q)) return false;
    if (filters.status && property.status !== filters.status) return false;
    if (filters.type && property.type !== filters.type) return false;
    if (filters.minPrice !== null && property.price < filters.minPrice) return false;
    if (filters.maxPrice !== null && property.price > filters.maxPrice) return false;
    if (filters.beds !== null && property.bedrooms < filters.beds) return false;
    if (filters.baths !== null && property.bathrooms < filters.baths) return false;
    if (filters.minArea !== null && property.area < filters.minArea) return false;
    if (filters.waterfront && !property.waterfront) return false;
    return true;
  });
}

/** Homes for sale come before rentals: a monthly rent is never ranked against a sale price. */
function comparePrice(a: Filterable, b: Filterable, direction: 1 | -1): number {
  if (a.status !== b.status) return a.status === "sale" ? -1 : 1;
  return (a.price - b.price) * direction || a.name.localeCompare(b.name);
}

export function sortProperties<T extends Filterable>(properties: readonly T[], sort: SortOption): T[] {
  const sorted = [...properties];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => comparePrice(a, b, 1));
    case "price-desc":
      return sorted.sort((a, b) => comparePrice(a, b, -1));
    case "newest":
    default:
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name));
  }
}

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
  start: number;
  end: number;
}

/** Slices a list into a page. Out-of-range pages are clamped. */
export function paginate<T>(items: readonly T[], page: number, pageSize = PAGE_SIZE): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const startIndex = (current - 1) * pageSize;
  const pageItems = items.slice(startIndex, startIndex + pageSize);
  return {
    items: pageItems,
    page: current,
    pageCount,
    total,
    start: total === 0 ? 0 : startIndex + 1,
    end: startIndex + pageItems.length,
  };
}

/** Full pipeline: filter → sort → paginate. */
export function queryProperties<T extends Filterable>(properties: readonly T[], filters: PropertyFilters): Page<T> {
  return paginate(sortProperties(applyFilters(properties, filters), filters.sort), filters.page);
}

export type FilterKey = Exclude<keyof PropertyFilters, "sort" | "page">;

export function getActiveFilterKeys(filters: PropertyFilters): FilterKey[] {
  const keys: FilterKey[] = [];
  if (filters.q) keys.push("q");
  if (filters.status) keys.push("status");
  if (filters.type) keys.push("type");
  if (filters.minPrice !== null) keys.push("minPrice");
  if (filters.maxPrice !== null) keys.push("maxPrice");
  if (filters.beds !== null) keys.push("beds");
  if (filters.baths !== null) keys.push("baths");
  if (filters.minArea !== null) keys.push("minArea");
  if (filters.waterfront) keys.push("waterfront");
  return keys;
}

/** Returns a new filter object with one filter cleared and pagination reset. */
export function clearFilter(filters: PropertyFilters, key: FilterKey): PropertyFilters {
  return updateFilters(filters, { [key]: DEFAULT_FILTERS[key] });
}

export function clearAllFilters(filters: PropertyFilters): PropertyFilters {
  return { ...DEFAULT_FILTERS, sort: filters.sort };
}

/** Applies a change and resets to page 1 unless the page itself changed. */
export function updateFilters(filters: PropertyFilters, patch: Partial<PropertyFilters>): PropertyFilters {
  const next = { ...filters, ...patch };
  if (!("page" in patch)) next.page = 1;
  // Switching between buying and renting invalidates the price range scale.
  if ("status" in patch && patch.status !== filters.status) {
    next.minPrice = null;
    next.maxPrice = null;
  }
  return next;
}

export const SALE_PRICE_STEPS = [500_000, 1_000_000, 2_000_000, 3_000_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000];
export const RENT_PRICE_STEPS = [2_500, 5_000, 7_500, 10_000, 15_000, 25_000, 35_000, 50_000];

export function priceStepsFor(status: ListingStatus | null): number[] {
  if (status === null) return [];
  return status === "rent" ? RENT_PRICE_STEPS : SALE_PRICE_STEPS;
}

/** Human-readable label for an active filter chip. */
export function describeFilter(key: FilterKey, filters: PropertyFilters): string {
  switch (key) {
    case "q":
      return `“${filters.q}”`;
    case "status":
      return filters.status ? STATUS_LABEL[filters.status] : "";
    case "type":
      return filters.type ? TYPE_LABEL[filters.type] : "";
    case "minPrice":
      return filters.minPrice !== null ? `From ${formatCompactPrice(filters.minPrice)}` : "";
    case "maxPrice":
      return filters.maxPrice !== null ? `Up to ${formatCompactPrice(filters.maxPrice)}` : "";
    case "beds":
      return `${filters.beds}+ bedrooms`;
    case "baths":
      return `${filters.baths}+ bathrooms`;
    case "minArea":
      return `${filters.minArea}+ m²`;
    case "waterfront":
      return "Waterfront";
  }
}
