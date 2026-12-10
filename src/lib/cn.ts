type ClassValue = string | false | null | undefined;

/** Joins conditional class names. Intentionally tiny: no runtime dependency. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}
