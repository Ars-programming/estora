import Form from "next/form";
import { Search } from "lucide-react";
import { SITE_IMAGES } from "@/data/images";
import { PROPERTY_TYPES } from "@/lib/types";
import { TYPE_LABEL } from "@/lib/format";
import { ButtonLink } from "@/components/ui/button";
import { PropertyImage } from "@/components/ui/property-image";

const fieldLabel = "block text-label font-semibold uppercase tracking-[0.2em] text-muted";
/* The whole cell shows the focus ring, because the input itself has no visible box. */
const fieldCell =
  "border-b border-stone px-5 py-4 has-[:focus-visible]:relative has-[:focus-visible]:z-10 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-bronze-deep";
const fieldControl =
  "mt-1.5 w-full bg-transparent text-copy text-ink placeholder:text-muted outline-none";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink text-ivory" data-on-dark="">
      <div className="absolute inset-0 -z-10 animate-hero-in">
        <PropertyImage
          src={SITE_IMAGES.hero.src}
          alt={SITE_IMAGES.hero.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_60%]"
        />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/20 to-transparent" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/30 to-black/25" />

      <div className="container-site flex flex-1 flex-col justify-end pb-10 pt-32 lg:pb-14">
        <div className="max-w-4xl">
          <p className="eyebrow animate-fade-up text-stone! [animation-delay:200ms]">International residences</p>
          <h1 id="hero-title" className="mt-6 text-display animate-fade-up text-ivory [animation-delay:320ms]">
            Homes of rare <em className="font-serif italic text-stone">architecture</em> and quiet distinction.
          </h1>
          <p className="mt-7 max-w-xl animate-fade-up text-body leading-relaxed text-ivory/85 [animation-delay:440ms] lg:text-lg">
            A curated portfolio of villas, penthouses and apartments in the world&apos;s most compelling places, presented
            with the care they deserve.
          </p>
          <div className="mt-9 flex animate-fade-up flex-col gap-3 [animation-delay:560ms] sm:flex-row">
            <ButtonLink href="/properties" variant="light" size="lg">
              Explore properties
            </ButtonLink>
            <ButtonLink href="/contact" variant="outline-light" size="lg">
              Make an inquiry
            </ButtonLink>
          </div>
        </div>

        <Form
          action="/properties"
          role="search"
          aria-label="Search properties"
          className="mt-12 grid animate-fade-up grid-cols-1 bg-ivory text-ink shadow-[0_30px_60px_-30px_rgb(0_0_0/0.5)] [animation-delay:700ms] sm:grid-cols-2 lg:mt-16 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
        >
          <div className={`${fieldCell} sm:col-span-2 lg:col-span-1 lg:border-b-0 lg:border-r lg:px-7 lg:py-5`}>
            <label htmlFor="hero-q" className={fieldLabel}>
              Location or residence
            </label>
            <input id="hero-q" name="q" type="search" placeholder="Lisbon, Como, Villa…" maxLength={80} className={fieldControl} />
          </div>
          <div className={`${fieldCell} sm:border-r lg:border-b-0 lg:px-7 lg:py-5`}>
            <label htmlFor="hero-status" className={fieldLabel}>
              Buy or rent
            </label>
            <select id="hero-status" name="status" defaultValue="" className={`${fieldControl} select-chevron cursor-pointer bg-[right_0_center]! pr-6!`}>
              <option value="">Buy or rent</option>
              <option value="sale">Buy</option>
              <option value="rent">Rent</option>
            </select>
          </div>
          <div className={`${fieldCell} lg:border-b-0 lg:border-r lg:px-7 lg:py-5`}>
            <label htmlFor="hero-type" className={fieldLabel}>
              Property type
            </label>
            <select id="hero-type" name="type" defaultValue="" className={`${fieldControl} select-chevron cursor-pointer bg-[right_0_center]! pr-6!`}>
              <option value="">All types</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex min-h-14 items-center justify-center gap-3 bg-ink px-8 text-caption font-semibold uppercase tracking-[0.18em] text-ivory transition-colors duration-500 hover:bg-bronze-deep focus-visible:-outline-offset-4 sm:col-span-2 lg:col-span-1"
          >
            <Search aria-hidden="true" strokeWidth={1.5} className="size-4" />
            Search
          </button>
        </Form>
      </div>
    </section>
  );
}
