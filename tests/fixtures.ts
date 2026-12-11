import { DEFAULT_FILTERS, type Filterable, type PropertyFilters } from "@/lib/filters";

export function listing(overrides: Partial<Filterable> = {}): Filterable {
  return {
    name: "Villa Test",
    city: "Lisbon",
    country: "Portugal",
    address: "Rua Exemplo 1",
    price: 1_000_000,
    status: "sale",
    type: "villa",
    bedrooms: 3,
    bathrooms: 2,
    area: 200,
    waterfront: false,
    features: [],
    amenities: [],
    createdAt: "2026-01-01",
    ...overrides,
  };
}

export function filters(overrides: Partial<PropertyFilters> = {}): PropertyFilters {
  return { ...DEFAULT_FILTERS, ...overrides };
}
