import { ArrowRight } from "lucide-react";
import { getFeaturedProperties, toSummary } from "@/lib/properties";
import { getProperties } from "@/server/properties";
import { SectionHeader } from "@/components/ui/section-header";
import { ButtonLink } from "@/components/ui/button";
import { PropertyCard } from "@/components/property/property-card";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";

export async function FeaturedProperties() {
  const featured = getFeaturedProperties(await getProperties(), 6);
  return (
    <section aria-labelledby="featured-title" className="py-section">
      <div className="container-site">
        <SectionHeader
          id="featured-title"
          eyebrow="Featured residences"
          title={
            <>
              A considered selection, <em className="italic">chosen for character.</em>
            </>
          }
          description="Recently presented homes from the demonstration collection — each one selected for its architecture, setting and craft."
          action={
            <ButtonLink href="/properties" variant="secondary">
              View all properties <ArrowRight aria-hidden="true" strokeWidth={1.4} className="size-4" />
            </ButtonLink>
          }
        />
      </div>

      <ul
        className="scrollbar-none mt-14 flex snap-x snap-mandatory gap-5 scroll-px-[var(--spacing-gutter)] overflow-x-auto px-[var(--spacing-gutter)] pb-4 md:container-site md:mt-20 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-16 md:overflow-visible md:pb-0 xl:grid-cols-3"
        aria-label="Featured properties"
      >
        {featured.map((property, index) => (
          <Reveal
            as="li"
            key={property.id}
            delay={(index % 3) * 0.08}
            className={cn("w-[82%] shrink-0 snap-start sm:w-[60%] md:w-auto", index % 3 === 1 && "xl:mt-20")}
          >
            <PropertyCard property={toSummary(property)} sizes="(min-width: 1280px) 28vw, (min-width: 768px) 45vw, 82vw" />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
