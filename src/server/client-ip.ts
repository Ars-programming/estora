import "server-only";
import { env } from "./env";

/**
 * The header that holds a visitor's real address. Anyone can send X-Forwarded-For
 * themselves, so nothing is believed unless the host is known to overwrite it.
 * Without one, all visitors share the same limits.
 */
export const clientIpHeader = (): string | undefined => (env().VERCEL ? "x-vercel-forwarded-for" : env().CLIENT_IP_HEADER?.toLowerCase());

export function clientIp(headers: Headers): string {
  const name = clientIpHeader();
  return (name && headers.get(name)?.split(",")[0].trim()) || "unknown";
}
