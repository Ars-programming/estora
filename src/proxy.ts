import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { resolveSlug } from "@/server/properties";

// Addresses recently confirmed as published, so most visits need no query.
const CONFIRMED_FOR_MS = 10_000;
const confirmed = new Map<string, number>();

/**
 * - Unknown listings render the 404 page with a real 404 status (not a streamed 200).
 * - Old listing addresses redirect to the current one.
 * - Visitors without a session go to the login page. This is only a shortcut: every
 *   admin page and action checks the session itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login" || getSessionCookie(request) || request.headers.has("next-action")) return NextResponse.next();
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  // Slugs are plain ASCII, so the raw path segment can be compared without decoding.
  const slug = pathname.split("/")[2] ?? "";
  const notFound = () => NextResponse.rewrite(new URL("/__not-found", request.url));
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return notFound();

  const now = Date.now();
  if ((confirmed.get(slug) ?? 0) > now) return NextResponse.next();

  try {
    const current = await resolveSlug(slug);
    if (current === null) return notFound();
    if (current !== slug) return NextResponse.redirect(new URL(`/properties/${current}`, request.url), 308);
    confirmed.set(slug, now + CONFIRMED_FOR_MS);
  } catch (error) {
    // The cached page may still work while the database is briefly unreachable.
    console.error("Could not check a listing address:", error instanceof Error ? error.message : error);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/properties/:slug", "/admin", "/admin/:path*"] };
