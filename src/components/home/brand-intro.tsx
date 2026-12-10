import { SITE_IMAGES } from "@/data/images";
import { getProperties } from "@/server/properties";
import { PROPERTY_TYPES } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";
import { PropertyImage } from "@/components/ui/property-image";
import { Reveal } from "@/components/motion/reveal";

export async function BrandIntro() {
  const properties = await getProperties();
  const stats = [
    { value: properties.length, label: "Residences" },
    { value: new Set(properties.map((property) => property.city)).size, label: "Destinations" },
    { value: PROPERTY_TYPES.length, label: "Property types" },
  ];
  return (
    <section aria-labelledby="brand-title" className="py-section">
      <div className="container-site grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-6">
          <Reveal variant="image" className="arch relative aspect-[4/5] overflow-hidden bg-stone-soft lg:aspect-[5/6]">
            <PropertyImage src={SITE_IMAGES.brand.src} alt={SITE_IMAGES.brand.alt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          </Reveal>
          <p className="absolute -bottom-6 right-4 hidden max-w-[15rem] bg-ivory p-6 font-serif text-xl leading-snug sm:block lg:-right-10">
            “A home should be understood before it is visited.”
          </p>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <Reveal>
            <p className="eyebrow">The ESTORA philosophy</p>
            <h2 id="brand-title" className="mt-5 text-h2">
              Fewer homes. <em className="italic">Better told.</em>
            </h2>
            <div className="mt-8 space-y-5 text-body leading-relaxed text-muted">
              <p>
                ESTORA is conceived as an international house for exceptional residential property — a place where
                architecture, setting and craftsmanship are presented with clarity and restraint.
              </p>
              <p>
                Rather than an endless feed of listings, the collection is deliberately edited. Each residence is
                described in detail, photographed generously and placed in the context of its neighborhood, so that
                buyers, renters and investors can decide with confidence.
              </p>
            </div>
            <dl className="mt-12 grid grid-cols-3 border-t border-stone pt-8">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse justify-end pr-4">
                  <dt className="mt-2 text-caption leading-snug text-muted">{stat.label}</dt>
                  <dd className="font-serif text-figure leading-none text-ink">{stat.value}</dd>
                </div>
              ))}
            </dl>
            <ButtonLink href="/about" variant="text" className="mt-10">
              Discover our approach →
            </ButtonLink>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
