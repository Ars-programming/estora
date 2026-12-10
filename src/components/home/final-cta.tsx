import { SITE_IMAGES } from "@/data/images";
import { ButtonLink } from "@/components/ui/button";
import { PropertyImage } from "@/components/ui/property-image";
import { Reveal } from "@/components/motion/reveal";

export function FinalCta({ title = "Begin a private conversation.", text }: { title?: string; text?: string }) {
  return (
    <section aria-labelledby="cta-title" className="relative isolate overflow-hidden bg-ink py-section text-ivory" data-on-dark="">
      <PropertyImage src={SITE_IMAGES.cta.src} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-70" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/40 to-black/20" />
      <div className="container-site">
        <Reveal className="max-w-2xl">
          <p className="eyebrow text-stone!">Personal advisory</p>
          <h2 id="cta-title" className="mt-5 text-h2">
            {title}
          </h2>
          <p className="mt-6 max-w-lg text-body leading-relaxed text-ivory/80">
            {text ??
              "Tell us what you are looking for: a city, a view, a way of living."}
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/contact" variant="light" size="lg">
              Contact ESTORA
            </ButtonLink>
            <ButtonLink href="/properties" variant="outline-light" size="lg">
              Browse the collection
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
