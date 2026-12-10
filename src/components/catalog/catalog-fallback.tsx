import Link from "next/link";
import type { PropertySummary } from "@/lib/types";
import { formatPrice } from "@/lib/format";

/** Shown for the moment before the filtered catalog arrives. Deliberately neutral: never the wrong homes. */
export function CatalogFallback({ properties }: { properties: readonly PropertySummary[] }) {
  return (
    <div className="container-site min-h-dvh pb-section">
      <div className="h-[5.25rem] border-y border-stone" />
      <div className="mt-28 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:ml-[calc(17.5rem+3.5rem)] 2xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[5/4] bg-stone-soft" />
        ))}
      </div>
      <p className="sr-only" role="status">
        Loading residences…
      </p>
      <noscript>
        <ul className="mt-12 space-y-3">
          {properties.map((property) => (
            <li key={property.id}>
              <Link href={`/properties/${property.slug}`} className="underline">
                {property.name}, {property.city} — {formatPrice(property.price, property.status)}
              </Link>
            </li>
          ))}
        </ul>
      </noscript>
    </div>
  );
}
