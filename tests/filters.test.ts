import { describe, expect, it } from "vitest";
import { PROPERTIES } from "@/data/properties";
import {
  DEFAULT_FILTERS,
  PAGE_SIZE,
  applyFilters,
  clearAllFilters,
  clearFilter,
  describeFilter,
  getActiveFilterKeys,
  matchesQuery,
  normalizeText,
  paginate,
  parseFilters,
  priceStepsFor,
  queryProperties,
  RENT_PRICE_STEPS,
  SALE_PRICE_STEPS,
  serializeFilters,
  sortProperties,
  updateFilters,
} from "@/lib/filters";
import { filters, listing } from "./fixtures";

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe("search", () => {
  it("strips diacritics and case", () => {
    expect(normalizeText("  Côte D’Azur ")).toBe("cote d’azur");
  });

  it.each(["villa", "LISBON", "portugal", "rua exemplo"])("matches name, city, country and address: %s", (query) => {
    expect(matchesQuery(listing(), query)).toBe(true);
  });

  it("requires every term to match", () => {
    expect(matchesQuery(listing(), "villa lisbon")).toBe(true);
    expect(matchesQuery(listing(), "villa dubai")).toBe(false);
  });

  it("finds accented listings without accents", () => {
    const found = applyFilters(PROPERTIES, filters({ q: "puerto banus" }));
    expect(found.map((p) => p.name)).toEqual(["Puerto Banús Marina Apartment"]);
  });

  it("finds features and amenities by the start of a word", () => {
    const home = listing({ features: ["Heated pool"], amenities: ["Résident’s gym"] });
    for (const query of ["pool", "POOL", "poo", "resident", "gym lisbon"]) expect(matchesQuery(home, query), query).toBe(true);
    for (const query of ["ool", "spa", "pool dubai"]) expect(matchesQuery(home, query), query).toBe(false);
    expect(applyFilters(PROPERTIES, filters({ q: "pool" }))).toEqual(PROPERTIES.filter((p) => /\bpool/i.test([...p.features, ...p.amenities].join(" "))));
  });

  it("treats an empty or blank query as no filter", () => {
    expect(matchesQuery(listing(), "   ")).toBe(true);
  });

  it("treats regex characters literally", () => {
    expect(matchesQuery(listing(), ".*")).toBe(false);
    expect(matchesQuery(listing(), "(")).toBe(false);
  });
});

describe("filters", () => {
  it("returns everything by default", () => {
    expect(applyFilters(PROPERTIES, DEFAULT_FILTERS)).toHaveLength(PROPERTIES.length);
  });

  it("filters by status and by type", () => {
    const rent = applyFilters(PROPERTIES, filters({ status: "rent" }));
    const sale = applyFilters(PROPERTIES, filters({ status: "sale" }));
    expect(rent.every((p) => p.status === "rent")).toBe(true);
    expect(rent.length + sale.length).toBe(PROPERTIES.length);
    expect(applyFilters(PROPERTIES, filters({ type: "penthouse" })).every((p) => p.type === "penthouse")).toBe(true);
  });

  it("uses inclusive boundaries", () => {
    const item = listing({ price: 500, bedrooms: 3, bathrooms: 2, area: 200 });
    const matches = (patch: Parameters<typeof filters>[0]) => applyFilters([item], filters(patch)).length === 1;
    expect(matches({ minPrice: 500, maxPrice: 500, beds: 3, baths: 2, minArea: 200 })).toBe(true);
    expect(matches({ minPrice: 501 })).toBe(false);
    expect(matches({ maxPrice: 499 })).toBe(false);
    expect(matches({ beds: 4 })).toBe(false);
    expect(matches({ baths: 3 })).toBe(false);
    expect(matches({ minArea: 201 })).toBe(false);
    expect(matches({ waterfront: true })).toBe(false);
  });

  it("combines every filter", () => {
    const match = listing({ name: "Match", waterfront: true });
    const decoys = [
      listing({ waterfront: false }),
      listing({ waterfront: true, status: "rent" }),
      listing({ waterfront: true, type: "house" }),
      listing({ waterfront: true, price: 2_000_001 }),
      listing({ waterfront: true, price: 400_000 }),
      listing({ waterfront: true, bedrooms: 1 }),
      listing({ waterfront: true, bathrooms: 1 }),
      listing({ waterfront: true, area: 90 }),
      listing({ waterfront: true, city: "Dubai" }),
    ];
    const result = applyFilters(
      [...decoys, match],
      filters({ q: "lisbon", status: "sale", type: "villa", minPrice: 500_000, maxPrice: 2_000_000, beds: 2, baths: 2, minArea: 100, waterfront: true }),
    );
    expect(result).toEqual([match]);
  });

  it("combines filters on the real data", () => {
    const result = applyFilters(PROPERTIES, filters({ status: "sale", type: "villa", beds: 6, maxPrice: 10_000_000 }));
    expect(result.map((p) => p.name).sort()).toEqual(["Villa Almendra", "Villa Mistral"]);
  });
});

describe("sorting", () => {
  it.each(["price-asc", "price-desc"] as const)("%s lists homes for sale before rentals, each in price order", (sort) => {
    const sorted = sortProperties(PROPERTIES, sort);
    const statuses = sorted.map((p) => p.status);
    expect(statuses).toEqual([...statuses].sort().reverse());
    for (const status of ["sale", "rent"]) {
      const prices = sorted.filter((p) => p.status === status).map((p) => p.price);
      expect(prices).toEqual([...prices].sort((a, b) => (sort === "price-asc" ? a - b : b - a)));
    }
  });

  it("sorts newest first", () => {
    const dates = sortProperties(PROPERTIES, "newest").map((p) => p.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("breaks ties by name and does not mutate its input", () => {
    const input = [listing({ name: "B" }), listing({ name: "A" })];
    expect(sortProperties(input, "price-asc").map((p) => p.name)).toEqual(["A", "B"]);
    expect(input.map((p) => p.name)).toEqual(["B", "A"]);
  });
});

describe("pagination", () => {
  const items = Array.from({ length: 20 }, (_, i) => i);

  it("slices pages", () => {
    expect(paginate(items, 2, 9)).toMatchObject({ page: 2, pageCount: 3, total: 20, start: 10, end: 18 });
    expect(paginate(items, 3, 9).items).toEqual([18, 19]);
  });

  it.each([[99, 3], [0, 1], [-4, 1], [Number.NaN, 1]])("clamps page %s to %s", (page, expected) => {
    expect(paginate(items, page, 9).page).toBe(expected);
  });

  it("handles an empty list", () => {
    expect(paginate([], 1)).toEqual({ items: [], page: 1, pageCount: 1, total: 0, start: 0, end: 0 });
  });

  it("covers every listing exactly once across pages", () => {
    const pages = Math.ceil(PROPERTIES.length / PAGE_SIZE);
    const ids = Array.from({ length: pages }, (_, i) => queryProperties(PROPERTIES, filters({ page: i + 1 })).items).flat().map((p) => p.id);
    expect(new Set(ids).size).toBe(PROPERTIES.length);
    expect(ids).toHaveLength(PROPERTIES.length);
  });
});

describe("URL state", () => {
  it("round-trips a full filter object", () => {
    const full = filters({ q: "côte & sea", status: "rent", type: "apartment", minPrice: 2500, maxPrice: 15000, beds: 2, baths: 1, minArea: 100, waterfront: true, sort: "price-desc", page: 2 });
    expect(parse(serializeFilters(full))).toEqual(full);
  });

  it("serialises defaults to an empty string", () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe("");
    expect(parse("")).toEqual(DEFAULT_FILTERS);
  });

  it("drops invalid values", () => {
    expect(parse("status=stolen&type=castle&sort=random&minPrice=-5&maxPrice=abc&beds=1e9&baths=2.5&minArea=0&page=-1&waterfront=yes")).toEqual(DEFAULT_FILTERS);
  });

  it("swaps an inverted price range", () => {
    expect(parse("status=rent&minPrice=900&maxPrice=100")).toMatchObject({ minPrice: 100, maxPrice: 900 });
  });

  it("ignores a price range until buying or renting is chosen", () => {
    expect(parse("minPrice=100&maxPrice=900")).toEqual(DEFAULT_FILTERS);
    const cleared = clearFilter(filters({ status: "sale", minPrice: 500_000 }), "status");
    expect(cleared).toEqual(DEFAULT_FILTERS);
  });

  it("truncates very long queries", () => {
    expect(parse(`q=${"a".repeat(500)}`).q).toHaveLength(80);
  });
});

describe("filter state helpers", () => {
  it("resets to page 1 when a filter changes, but not when the page changes", () => {
    expect(updateFilters(filters({ page: 3 }), { beds: 2 }).page).toBe(1);
    expect(updateFilters(filters({ page: 3 }), { page: 2 }).page).toBe(2);
  });

  it("clears the price range when switching between buy and rent", () => {
    const next = updateFilters(filters({ status: "sale", minPrice: 1_000_000, maxPrice: 5_000_000 }), { status: "rent" });
    expect(next).toMatchObject({ status: "rent", minPrice: null, maxPrice: null });
  });

  it("clears one filter or all of them, keeping the sort", () => {
    const state = filters({ q: "como", beds: 3, sort: "price-asc", page: 2 });
    expect(clearFilter(state, "q")).toEqual(filters({ beds: 3, sort: "price-asc" }));
    expect(clearAllFilters(state)).toEqual(filters({ sort: "price-asc" }));
  });

  it("lists and labels active filters", () => {
    const state = filters({ q: "como", status: "sale", type: "villa", minPrice: 500_000, maxPrice: 2_000_000, beds: 3, baths: 2, minArea: 100, waterfront: true });
    expect(getActiveFilterKeys(state).map((key) => describeFilter(key, state))).toEqual([
      "“como”", "For sale", "Villa", "From $500K", "Up to $2M", "3+ bedrooms", "2+ bathrooms", "100+ m²", "Waterfront",
    ]);
  });

  it("offers price steps suited to the listing type", () => {
    expect(priceStepsFor("rent")).toEqual(RENT_PRICE_STEPS);
    expect(priceStepsFor("sale")).toEqual(SALE_PRICE_STEPS);
    expect(priceStepsFor(null)).toEqual([]);
  });
});
