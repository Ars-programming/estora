import { Check, MapPin } from "lucide-react";
import { DemoNotice } from "@/components/forms/demo-notice";
import { InquiryForm } from "@/components/forms/inquiry-form";
import { Reveal } from "@/components/motion/reveal";
import { FavoriteButton } from "@/components/property/favorite-button";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyGallery } from "@/components/property/property-gallery";
import { ShareButton } from "@/components/property/share-button";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { buttonClasses } from "@/components/ui/button";
import { JsonLd } from "@/components/ui/json-ld";
import { cn } from "@/lib/cn";
import { AVAILABILITY_LABEL, formatArea, formatDate, formatPrice, squareFeet, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import { imageUrl } from "@/lib/image-url";
import { toSummary } from "@/lib/properties";
import { absoluteUrl, DEMO_DISCLAIMER } from "@/lib/site";
import type { Property } from "@/lib/types";

interface PropertyViewProps {
  property: Property;
  similar?: Property[];
  inquiryOptions?: Array<{ slug: string; name: string; city: string }>;
  /** Seen by the team before publishing, without anything that acts. */
  preview?: boolean;
}

/** The whole page about one home. */
export function PropertyView({ property, similar = [], inquiryOptions = [], preview = false }: PropertyViewProps) {
  const url = absoluteUrl(`/properties/${property.slug}`);

  const keyFacts = [
    { label: "Bedrooms", value: String(property.bedrooms) },
    { label: "Bathrooms", value: String(property.bathrooms) },
    { label: "Interior", value: formatArea(property.area) },
    ...(property.plotArea ? [{ label: "Plot", value: formatArea(property.plotArea) }] : []),
    { label: "Built", value: String(property.yearBuilt) },
  ];

  const specifications: Array<[string, string]> = [
    ["Reference", property.id],
    ["Property type", TYPE_LABEL[property.type]],
    ["Listing", STATUS_LABEL[property.status]],
    ["Availability", AVAILABILITY_LABEL[property.availability]],
    ["Price", formatPrice(property.price, property.status)],
    ...(property.status === "sale" ? ([["Price per m²", formatPrice(Math.round(property.price / property.area), "sale")]] as Array<[string, string]>) : []),
    ["Interior area", `${formatArea(property.area)} (${squareFeet(property.area).toLocaleString("en-US")} sq ft)`],
    ...(property.plotArea ? ([["Plot area", formatArea(property.plotArea)]] as Array<[string, string]>) : []),
    ["Year built", String(property.yearBuilt)],
    ["Parking", property.parking > 0 ? `${property.parking} space${property.parking > 1 ? "s" : ""}` : "None"],
    ["Waterfront", property.waterfront ? "Yes" : "No"],
    ["Listed", formatDate(property.createdAt)],
  ];

  return (
    <article>
      {preview ? null : <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Properties", item: absoluteUrl("/properties") },
                { "@type": "ListItem", position: 3, name: property.name, item: url },
              ],
            },
            {
              "@type": "RealEstateListing",
              name: property.name,
              description: `${property.summary} (Fictional demonstration listing — not available for sale or rent.)`,
              url,
              datePosted: property.createdAt,
              image: property.images.map((image) => absoluteUrl(imageUrl(image.src, 1200))),
            },
          ],
        }}
      />}

      <div className={cn("container-site", preview ? "pt-12" : "pt-28 lg:pt-36")}>
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Properties", href: "/properties" },
            { label: property.name },
          ]}
        />

        <header className="mt-8 flex flex-col gap-8 pb-10 lg:flex-row lg:items-end lg:justify-between lg:pb-12">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="bg-ink px-3 py-1.5 text-label font-semibold uppercase tracking-[0.18em] text-ivory">
                {STATUS_LABEL[property.status]}
              </span>
              <span className="text-caption font-semibold uppercase tracking-[0.2em] text-bronze-deep">{TYPE_LABEL[property.type]}</span>
              {property.availability !== "available" ? (
                <span className="border border-ink px-3 py-1.5 text-label font-semibold uppercase tracking-[0.18em]">{AVAILABILITY_LABEL[property.availability]}</span>
              ) : null}
              {property.waterfront ? (
                <span className="text-caption font-semibold uppercase tracking-[0.2em] text-muted">· Waterfront</span>
              ) : null}
            </div>
            <h1 className="mt-5 text-h1 animate-fade-up">{property.name}</h1>
            <p className="mt-4 flex items-start gap-2 text-body text-muted">
              <MapPin aria-hidden="true" strokeWidth={1.4} className="mt-1 size-4 shrink-0 text-bronze" />
              <span>
                {property.city}, {property.country} · <span className="text-copy">{property.address}</span>
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-5 lg:items-end">
            <p className="font-serif text-figure leading-none lg:text-figure" data-testid="property-price">
              {formatPrice(property.price, property.status)}
            </p>
            <div className="flex flex-wrap gap-3">
              {preview ? null : (
                <>
                  <FavoriteButton slug={property.slug} name={property.name} variant="inline" />
                  <ShareButton title={`${property.name}, ${property.city}`} />
                </>
              )}
              <a href={`#inquiry-${property.slug}`} className={buttonClasses("primary", "md")}>
                Request details
              </a>
            </div>
          </div>
        </header>
      </div>

      <div className="md:container-site">
        {property.images.length > 0 ? <PropertyGallery images={property.images} name={property.name} /> : <p className="border border-dashed border-stone p-16 text-center text-muted">No photos yet.</p>}
        <p className="px-[var(--spacing-gutter)] pt-3 text-small text-muted md:px-0">Representative photography. This home is fictional.</p>
      </div>

      <div className="container-site">
        <dl className="mt-4 grid grid-cols-2 border-b border-stone md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
          {keyFacts.map((fact) => (
            <div key={fact.label} className="flex flex-col-reverse gap-2 border-stone py-7 pr-4 md:border-l md:pl-6 md:first:border-l-0 md:first:pl-0">
              <dt className="text-label font-semibold uppercase tracking-[0.2em] text-muted">{fact.label}</dt>
              <dd className="font-serif text-title-lg leading-none">{fact.value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-16 py-16 lg:grid-cols-12 lg:gap-12 lg:py-24">
          <div className="lg:col-span-7">
            <section aria-labelledby={`overview-${property.slug}`}>
              <h2 id={`overview-${property.slug}`} className="eyebrow">
                Overview
              </h2>
              <p className="mt-6 font-serif text-title leading-snug text-ink">{property.summary}</p>
              <div className="mt-8 space-y-5 text-body leading-[1.8] text-muted">
                {property.description.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
            </section>

            <Reveal>
              <section aria-labelledby={`features-${property.slug}`} className="mt-16 border-t border-stone pt-12">
                <h2 id={`features-${property.slug}`} className="font-serif text-title-lg">
                  Features
                </h2>
                <ul className="mt-6 grid gap-x-8 sm:grid-cols-2">
                  {property.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 border-b border-stone/70 py-4 text-copy">
                      <Check aria-hidden="true" strokeWidth={1.5} className="mt-1 size-4 shrink-0 text-bronze-deep" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            <Reveal>
              <section aria-labelledby={`amenities-${property.slug}`} className="mt-16">
                <h2 id={`amenities-${property.slug}`} className="font-serif text-title-lg">
                  Amenities
                </h2>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {property.amenities.map((amenity) => (
                    <li key={amenity} className="border border-stone bg-paper px-4 py-2.5 text-copy">
                      {amenity}
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>

            <Reveal>
              <section aria-labelledby={`specs-${property.slug}`} className="mt-16">
                <h2 id={`specs-${property.slug}`} className="font-serif text-title-lg">
                  Specifications
                </h2>
                <dl className="mt-6 grid border-t border-stone sm:grid-cols-2 sm:gap-x-10">
                  {specifications.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-6 border-b border-stone py-4 text-copy">
                      <dt className="text-muted">{label}</dt>
                      <dd className="text-right text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </Reveal>

            <DemoNotice className="mt-12">{DEMO_DISCLAIMER}</DemoNotice>
          </div>

          <aside id={`inquiry-${property.slug}`} aria-label="Inquiry" className="scroll-mt-28 lg:col-span-5 lg:col-start-8">
            <div className="border border-stone bg-paper p-6 sm:p-8 lg:sticky lg:top-28">
              {preview ? <p className="text-muted">Visitors will see the inquiry form here.</p> : <InquiryForm options={inquiryOptions} defaultProperty={property.slug} />}
            </div>
          </aside>
        </div>
      </div>

      {similar.length > 0 ? (
        <section aria-labelledby={`similar-${property.slug}`} className="border-t border-stone bg-paper py-section">
          <div className="container-site">
            <p className="eyebrow">You may also consider</p>
            <h2 id={`similar-${property.slug}`} className="mt-4 text-h2">
              Similar residences
            </h2>
            <ul className="mt-12 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <li key={item.id}>
                  <PropertyCard property={toSummary(item)} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </article>
  );
}
