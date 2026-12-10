"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site";
import { useFavorites } from "@/lib/favorites-store";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/ui/logo";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function FavoritesLink({ onDark, onNavigate }: { onDark: boolean; onNavigate?: () => void }) {
  const { favorites } = useFavorites();
  const count = favorites.length;
  return (
    <Link
      href="/favorites"
      onClick={onNavigate}
      aria-label={count > 0 ? `Favorites, ${count} saved` : "Favorites, none saved"}
      className={cn(
        "relative inline-flex size-11 items-center justify-center transition-colors duration-500",
        onDark ? "text-ivory hover:text-stone" : "text-ink hover:text-bronze-deep",
      )}
      data-testid="favorites-indicator"
    >
      <Heart aria-hidden="true" strokeWidth={1.4} className="size-5" />
      <span
        aria-hidden="true"
        data-testid="favorites-count"
        className={cn(
          "absolute -right-1 -top-0.5 flex min-w-[1.15rem] items-center justify-center rounded-full px-1 text-label font-semibold leading-[1.15rem] transition-[opacity,transform] duration-500",
          onDark ? "bg-ivory text-ink" : "bg-ink text-ivory",
          count > 0 ? "scale-100 opacity-100" : "scale-50 opacity-0",
        )}
      >
        {count}
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const transparent = isHome && !scrolled;
  const closeMenu = () => setMenuOpen(false);
  const menuDialog = useModalDialog(menuOpen, closeMenu);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-700 ease-[var(--ease-premium)]",
        transparent
          ? "border-b border-transparent bg-transparent"
          : "border-b border-stone/80 bg-ivory/92 backdrop-blur-md",
      )}
      {...(transparent ? { "data-on-dark": "" } : {})}
    >
      {transparent ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-32 bg-gradient-to-b from-black/45 to-transparent" />
      ) : null}
      <div className="container-site flex h-[4.5rem] items-center justify-between gap-6 lg:h-20">
        <Logo onDark={transparent} />

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-10">
            {siteConfig.nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative py-2 text-caption font-semibold uppercase tracking-[0.2em] transition-colors duration-500",
                      transparent ? "text-ivory/90 hover:text-ivory" : "text-ink/80 hover:text-ink",
                      "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 hover:after:scale-x-100",
                      active && "after:scale-x-100",
                      active && (transparent ? "text-ivory" : "text-ink"),
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1 lg:gap-4">
          <FavoritesLink onDark={transparent} />
          <Link
            href="/contact"
            className={cn(
              "hidden min-h-11 items-center border px-5 text-label font-semibold uppercase tracking-[0.18em] transition-colors duration-500 lg:inline-flex",
              transparent
                ? "border-ivory/60 text-ivory hover:bg-ivory hover:text-ink"
                : "border-ink text-ink hover:bg-ink hover:text-ivory",
            )}
          >
            Inquire
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label="Open menu"
            className={cn(
              "inline-flex size-11 items-center justify-center lg:hidden",
              transparent ? "text-ivory" : "text-ink",
            )}
          >
            <Menu aria-hidden="true" strokeWidth={1.4} className="size-6" />
          </button>
        </div>
      </div>

      <dialog
        id="mobile-menu"
        {...menuDialog}
        aria-label="Site menu"
        className="drawer-panel m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-ink p-0 text-ivory backdrop:bg-black/60 lg:hidden"
        data-on-dark=""
      >
        <div className="flex h-full flex-col px-6 pb-10 pt-4 sm:px-10">
          <div className="flex h-14 items-center justify-between">
            <Logo onDark />
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close menu"
              className="inline-flex size-11 items-center justify-center text-ivory"
              autoFocus
            >
              <X aria-hidden="true" strokeWidth={1.4} className="size-6" />
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-12 flex-1">
            <ul className="flex flex-col">
              {[...siteConfig.nav, { label: "Favorites", href: "/favorites" }].map((item, index) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href} className="border-b border-ivory/12">
                    <Link
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={active ? "page" : undefined}
                      className="flex items-baseline justify-between py-5 font-serif text-title-lg leading-none text-ivory transition-colors hover:text-stone"
                    >
                      <span>{item.label}</span>
                      <span aria-hidden="true" className="font-sans text-label tracking-[0.2em] text-ivory/70">
                        0{index + 1}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="space-y-2 text-sm text-ivory/70">
            <p className="eyebrow text-bronze!">Sample contact</p>
            <p>{siteConfig.contact.email}</p>
            <p>{siteConfig.contact.phone}</p>
          </div>
        </div>
      </dialog>
    </header>
  );
}
