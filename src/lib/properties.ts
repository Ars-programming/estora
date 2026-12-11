import { DESTINATIONS } from "@/data/content";
import { DESTINATION_IMAGES } from "@/data/images";
import type { Destination, Property, PropertyImage, PropertySummary, PropertyType } from "./types";

export function getPropertyBySlug(source: readonly Property[], slug: string): Property | undefined {
  return source.find((property) => property.slug === slug);
}

export function getPropertiesBySlugs(source: readonly Property[], slugs: readonly string[]): Property[] {
  const bySlug = new Map(source.map((property) => [property.slug, property]));
  return slugs.map((slug) => bySlug.get(slug)).filter((p): p is Property => p !== undefined);
}

export function getFeaturedProperties(source: readonly Property[], limit = 6): Property[] {
  return [...source]
    .filter((property) => property.featured)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

/**
 * Similar listings ranked by shared attributes: same type, same city,
 * same listing status and comparable price.
 */
export function getSimilarProperties(source: readonly Property[], target: Property, limit = 3): Property[] {
  return source
    .filter((candidate) => candidate.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.type === target.type) score += 3;
      if (candidate.city === target.city) score += 2;
      if (candidate.status === target.status) score += 2;
      const ratio = candidate.price / target.price;
      if (ratio > 0.5 && ratio < 2) score += 1;
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || b.candidate.createdAt.localeCompare(a.candidate.createdAt))
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}

export function countByType(source: readonly Property[]): Record<PropertyType, number> {
  const counts: Record<PropertyType, number> = { apartment: 0, villa: 0, house: 0, penthouse: 0 };
  for (const property of source) counts[property.type] += 1;
  return counts;
}

export function countWaterfront(source: readonly Property[]): number {
  return source.filter((property) => property.waterfront).length;
}

export interface DestinationSummary extends Destination {
  count: number;
  /** A real photograph of the place, when there is one. */
  image?: PropertyImage;
}

/** Destinations with listing counts derived from the listings. */
export function getDestinations(source: readonly Property[]): DestinationSummary[] {
  return DESTINATIONS.map((destination) => {
    const count = source.filter((property) => property.city === destination.city).length;
    return count > 0 ? { ...destination, count, image: DESTINATION_IMAGES[destination.slug] } : null;
  })
    .filter((d) => d !== null)
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));
}

export function toSummary(property: Property): PropertySummary {
  return {
    id: property.id,
    slug: property.slug,
    name: property.name,
    summary: property.summary,
    city: property.city,
    country: property.country,
    address: property.address,
    price: property.price,
    status: property.status,
    availability: property.availability,
    type: property.type,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    area: property.area,
    waterfront: property.waterfront,
    featured: property.featured,
    features: property.features,
    amenities: property.amenities,
    createdAt: property.createdAt,
    image: property.images[0],
  };
}

export function getPropertySummaries(source: readonly Property[]): PropertySummary[] {
  return source.map(toSummary);
}
