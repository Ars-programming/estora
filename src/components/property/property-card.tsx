import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { AVAILABILITY_LABEL, formatPrice, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import type { PropertySummary } from "@/lib/types";
import { cn } from "@/lib/cn";
import { PropertyImage } from "@/components/ui/property-image";
import { FavoriteButton } from "./favorite-button";
import { PropertyFacts } from "./property-facts";

interface PropertyCardProps {
  property: PropertySummary;
  priority?: boolean;
  sizes?: string;
  className?: string;
  headingLevel?: "h2" | "h3";
  /** "portrait" for editorial rows, "landscape" for dense grids. */
  format?: "portrait" | "landscape";
}

export function PropertyCard({
  property,
  priority = false,
  sizes = "(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw",
  className,
  headingLevel: Heading = "h3",
  format = "portrait",
}: PropertyCardProps) {
  const href = `/properties/${property.slug}`;
  return (
    <article className={cn("group relative flex flex-col", className)} data-testid="property-card">
      <div className={cn("relative overflow-hidden bg-stone-soft", format === "portrait" ? "aspect-[4/5]" : "aspect-[5/4]")}>
        <PropertyImage
          src={property.image.src}
          alt={property.image.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-premium)] group-hover:scale-[1.045]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/25 to-transparent" />
        <div className="absolute left-4 top-4 flex gap-2">
          <span className="bg-paper/92 px-3 py-1.5 text-label font-semibold uppercase tracking-[0.18em] text-ink">
            {property.availability === "available" ? STATUS_LABEL[property.status] : AVAILABILITY_LABEL[property.availability]}
          </span>
        </div>
        <div className="absolute right-4 top-4 z-10">
          <FavoriteButton slug={property.slug} name={property.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col border-b border-stone pb-6 pt-5">
        <p className="mb-2 flex items-center gap-1.5 text-small uppercase tracking-[0.14em] text-muted">
          <MapPin aria-hidden="true" strokeWidth={1.4} className="size-3.5 text-bronze" />
          {property.city}, {property.country}
        </p>
        <Heading className="font-serif text-title leading-tight text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            <span className="link-underline">{property.name}</span>
          </Link>
        </Heading>
        <p className="mt-1 text-small text-muted">
          {TYPE_LABEL[property.type]} <span aria-hidden="true">·</span> Ref. {property.id.replace("EST-", "")}
        </p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <p className="font-serif text-title-sm leading-none text-ink">{formatPrice(property.price, property.status)}</p>
          <PropertyFacts property={property} />
        </div>
        <span
          aria-hidden="true"
          className="mt-5 inline-flex items-center gap-2 text-label font-semibold uppercase tracking-[0.2em] text-ink transition-colors duration-500 group-hover:text-bronze-deep"
        >
          View residence
          <ArrowUpRight strokeWidth={1.4} className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
      {/* Visible focus ring for the stretched link */}
      <span aria-hidden="true" className="pointer-events-none absolute -inset-2 hidden outline-2 outline-offset-0 outline-bronze-deep group-has-[a:focus-visible]:block" />
    </article>
  );
}
