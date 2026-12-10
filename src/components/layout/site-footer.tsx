import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEMO_DISCLAIMER, siteConfig } from "@/lib/site";
import { PROPERTY_TYPES } from "@/lib/types";
import { TYPE_LABEL_PLURAL } from "@/lib/format";
import { Logo } from "@/components/ui/logo";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-ivory" data-on-dark="">
      <div className="container-site pb-10 pt-20 lg:pt-28">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Logo onDark />
            <p className="mt-8 max-w-sm font-serif text-title leading-snug text-ivory/90">
              {siteConfig.tagline}
            </p>
            <div className="mt-12 max-w-sm">
              <h2 className="eyebrow text-bronze!">Private introductions</h2>
              <p className="mt-4 leading-relaxed text-ivory/80">Looking for something particular? Tell us what matters in your next home.</p>
              <Link href="/contact" className="mt-5 inline-flex min-h-11 items-center gap-3 border-b border-ivory/40 text-ivory hover:border-ivory">
                Write to us
                <ArrowRight aria-hidden="true" strokeWidth={1.4} className="size-4" />
              </Link>
            </div>
          </div>

          <div className="grid gap-12 sm:grid-cols-[1fr_1fr_1.5fr] lg:col-span-7">
            <nav aria-label="Footer">
              <h2 className="eyebrow text-bronze!">Explore</h2>
              <ul className="mt-6 space-y-3 text-copy">
                {siteConfig.nav.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="link-underline text-ivory/80 hover:text-ivory">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/favorites" className="link-underline text-ivory/80 hover:text-ivory">
                    Favorites
                  </Link>
                </li>
                <li>
                  <Link href="/project" className="link-underline text-ivory/80 hover:text-ivory">
                    About this project
                  </Link>
                </li>
              </ul>
            </nav>

            <div>
              <h2 className="eyebrow text-bronze!">Collection</h2>
              <ul className="mt-6 space-y-3 text-copy">
                {PROPERTY_TYPES.map((type) => (
                  <li key={type}>
                    <Link href={`/properties?type=${type}`} className="link-underline text-ivory/80 hover:text-ivory">
                      {TYPE_LABEL_PLURAL[type]}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/properties?waterfront=1" className="link-underline text-ivory/80 hover:text-ivory">
                    Waterfront
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="eyebrow text-bronze!">Contact</h2>
              <address className="mt-6 space-y-3 text-copy not-italic text-ivory/80">
                <p>{siteConfig.contact.email}</p>
                <p>{siteConfig.contact.phone}</p>
                <p className="text-ivory/70">{siteConfig.contact.office.slice(1).join(", ")}</p>
              </address>
            </div>
          </div>
        </div>

        <div className="mt-20 border-t border-ivory/12 pt-8 text-small leading-relaxed text-ivory/70">
          <p className="max-w-3xl">{DEMO_DISCLAIMER} Photography courtesy of Unsplash contributors and is representative only.</p>
          <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row">
            <p>© 2026 ESTORA, a demonstration project.</p>
            <p>
              <Link href="/privacy" className="underline underline-offset-4 hover:text-ivory">
                Privacy &amp; terms
              </Link>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
