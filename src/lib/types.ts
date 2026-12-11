export const PROPERTY_TYPES = ["apartment", "villa", "house", "penthouse"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const LISTING_STATUSES = ["sale", "rent"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const AVAILABILITIES = ["available", "under_offer", "sold", "rented"] as const;
export type Availability = (typeof AVAILABILITIES)[number];

export interface PropertyImage {
  /** Base address without a size; see image-url.ts. */
  src: string;
  alt: string;
}

export interface Property {
  id: string;
  slug: string;
  name: string;
  /** One-line editorial summary used on cards and meta descriptions. */
  summary: string;
  city: string;
  country: string;
  /** Fictional street address. Never a real, identifiable home. */
  address: string;
  /** USD. Sale price, or monthly rent when status is "rent". */
  price: number;
  status: ListingStatus;
  availability: Availability;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  /** Interior area in square meters. */
  area: number;
  /** Plot or outdoor area in square meters, when relevant. */
  plotArea?: number;
  yearBuilt: number;
  parking: number;
  waterfront: boolean;
  featured: boolean;
  images: PropertyImage[];
  description: string[];
  features: string[];
  amenities: string[];
  /** ISO date the (fictional) listing was created. */
  createdAt: string;
}

export interface Destination {
  slug: string;
  city: string;
  country: string;
  tagline: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  persona: string;
  context: string;
}

/** Lightweight listing shape sent to client components (cards, catalog, favorites). */
export type PropertySummary = Pick<
  Property,
  | "id"
  | "slug"
  | "name"
  | "summary"
  | "city"
  | "country"
  | "address"
  | "price"
  | "status"
  | "availability"
  | "type"
  | "bedrooms"
  | "bathrooms"
  | "area"
  | "waterfront"
  | "featured"
  | "features"
  | "amenities"
  | "createdAt"
> & { image: PropertyImage };
