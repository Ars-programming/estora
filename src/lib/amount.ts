/** Understands "$1,200,000", "1 200 000" and "1200000". Null for anything doubtful, such as "1,5". */
export function parseAmount(text: string): number | null {
  const digits = text.trim().replace(/^\$\s*/, "");
  if (/^\d{1,3}([, ]\d{3})+$/.test(digits)) return Number(digits.replace(/[, ]/g, ""));
  return /^\d+$/.test(digits) ? Number(digits) : null;
}
