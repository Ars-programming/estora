import "server-only";
import { and, sql, type SQL } from "drizzle-orm";

/** Escapes the characters that mean "anything" in a search. */
const contains = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

/** True where every word typed appears somewhere in the given columns, in any order. */
export function matches(q: string, columns: readonly SQL[]): SQL | undefined {
  const text = sql`concat_ws(' ', ${sql.join([...columns], sql`, `)})`;
  // "$1,200,000" should find the number 1200000.
  const words = q.split(/\s+/).filter(Boolean).map((word) => (/^\$?\d{1,3}(,\d{3})*$/.test(word) ? word.replace(/[$,]/g, "") : word));
  return and(...words.map((word) => sql`${text} ilike ${contains(word)}`));
}

/** The nearest page that exists. */
export const clampPage = (page: number, total: number, size: number) => Math.min(page, Math.max(1, Math.ceil(total / size)));
