import Link from "next/link";
import { getDestinations } from "@/lib/properties";
import { getProperties } from "@/server/properties";
import { pluralize } from "@/lib/format";
import { SectionHeader } from "@/components/ui/section-header";
import { PropertyImage } from "@/components/ui/property-image";
import { Reveal } from "@/components/motion/reveal";

export async function Destinations() {
  const all = getDestinations(await getProperties());
  const destinations = all.filter((destination) => destination.image);
  const others = all.filter((destination) => !destination.image);
  return (
    <section aria-labelledby="destinations-title" className="bg-stone-soft py-section">
      <div className="container-site">
        <SectionHeader
          id="destinations-title"
          eyebrow="Featured destinations"
          title="Places with a sense of permanence."
        />
      </div>
      <ul className="scrollbar-none mt-14 flex snap-x snap-mandatory gap-5 scroll-px-[var(--spacing-gutter)] overflow-x-auto px-[var(--spacing-gutter)] pb-4 lg:container-site lg:mt-20 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:pb-0">
        {destinations.map((destination, index) => (
          <Reveal as="li" key={destination.slug} delay={(index % 3) * 0.08} className="w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-auto">
            <Link href={`/properties?q=${encodeURIComponent(destination.city)}`} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden bg-stone">
                <PropertyImage
                  src={destination.image!.src}
                  alt={destination.image!.alt}
                  fill
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 44vw, 72vw"
                  className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-premium)] group-hover:scale-105"
                />
                <span className="absolute left-5 top-5 bg-ivory px-3 py-1.5 text-label font-semibold uppercase tracking-[0.18em]">
                  {pluralize(destination.count, "residence")}
                </span>
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-stone pb-5">
                <div>
                  <p className="text-label font-semibold uppercase tracking-[0.2em] text-bronze-deep">{destination.country}</p>
                  <h3 className="mt-1 font-serif text-title-lg leading-none">
                    <span className="link-underline">{destination.city}</span>
                  </h3>
                </div>
                <p className="hidden text-right text-small text-muted xl:block">{destination.tagline}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </ul>
      <div className="container-site mt-12">
        {others.length > 0 ? <p className="flex flex-wrap items-baseline gap-x-8 gap-y-3 text-copy text-muted">
          Also in the collection
          {others.map((destination) => (
            <Link key={destination.slug} href={`/properties?q=${encodeURIComponent(destination.city)}`} className="link-underline py-1 font-serif text-title-sm text-ink">
              {destination.city}, {destination.country}
            </Link>
          ))}
        </p> : null}
      </div>
    </section>
  );
}
