/**
 * Pure favorites helpers. Only property slugs are stored — never personal data.
 */
export const FAVORITES_STORAGE_KEY = "estora:favorites:v1";
export const MAX_FAVORITES = 100;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= 120 && SLUG_PATTERN.test(value);
}

/** Parses stored JSON defensively; corrupt or tampered data yields []. */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter(isValidSlug))).slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

export function addFavorite(list: readonly string[], slug: string): string[] {
  if (!isValidSlug(slug) || list.includes(slug)) return [...list];
  return [slug, ...list].slice(0, MAX_FAVORITES);
}

export function removeFavorite(list: readonly string[], slug: string): string[] {
  return list.filter((item) => item !== slug);
}

export function toggleFavorite(list: readonly string[], slug: string): string[] {
  return list.includes(slug) ? removeFavorite(list, slug) : addFavorite(list, slug);
}
