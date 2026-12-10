import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/metadata";
import { SITE_IMAGES } from "@/data/images";
import { CURATION_STEPS, VALUES } from "@/data/content";
import { PageIntro } from "@/components/ui/page-intro";
import { PropertyImage } from "@/components/ui/property-image";
import { Reveal } from "@/components/motion/reveal";
import { FinalCta } from "@/components/home/final-cta";
import { getProperties } from "@/server/properties";

const description =
  "The philosophy, values and curation process behind ESTORA, a fictional international luxury real estate brand created as a design and engineering demonstration.";

export const metadata: Metadata = pageMetadata({
  title: "About — Philosophy & Curation",
  description,
  path: "/about",
});

export default async function AboutPage() {
  const properties = await getProperties();
  const photo = (id: string) => properties.find((property) => property.id === id)?.images[0] ?? SITE_IMAGES.brand;
  const storyImageA = photo("EST-1007");
  const storyImageB = photo("EST-1017");

  return (
    <>
      <PageIntro
        eyebrow="About ESTORA"
        title={
          <>
            A house for <em className="italic">exceptional</em> homes.
          </>
        }
        description={
          <p>
            ESTORA is a fictional brand, created to demonstrate how an international luxury real estate house could
            present its homes online. It has no trading history, offices or clients — only a point of view.
          </p>
        }
      />

      <section aria-labelledby="story-title" className="pb-section">
        <div className="container-site">
          <Reveal variant="image" className="relative aspect-[16/10] overflow-hidden bg-stone-soft md:aspect-[21/9]">
            <PropertyImage src={SITE_IMAGES.about.src} alt={SITE_IMAGES.about.alt} fill priority sizes="(min-width: 1408px) 1300px, 100vw" className="object-cover" />
          </Reveal>
          <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="eyebrow">The story</p>
              <h2 id="story-title" className="mt-5 text-h2">
                Conceived around a simple idea.
              </h2>
            </div>
            <div className="space-y-6 text-body leading-[1.85] text-muted lg:col-span-6 lg:col-start-7">
              <p>
                Searching for a remarkable home is rarely a quick decision. It involves architecture and light, a
                neighborhood and a way of life. Yet property is often presented as an undifferentiated stream of
                photographs and figures.
              </p>
              <p>
                ESTORA imagines a different approach: a small, carefully edited collection where every listing is
                complete, accurate and calm — and where the first conversation can begin from genuine understanding.
              </p>
              <p className="text-ink">
                This website is that idea, made tangible. Every property, price and address within it is invented for
                demonstration.{" "}
                <Link href="/project" className="underline underline-offset-4">
                  See how it was built
                </Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="philosophy-title" className="bg-ink py-section text-ivory" data-on-dark="">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-bronze!">Philosophy</p>
            <h2 id="philosophy-title" className="mt-5 text-h2">
              Restraint is a form of respect.
            </h2>
          </div>
          <blockquote className="font-serif text-title leading-snug text-ivory/90 lg:col-span-6 lg:col-start-7 lg:text-title-lg">
            <p>
              “The finest homes do not need to be sold loudly. They need to be shown honestly, described precisely and
              offered to the right people.”
            </p>
            <footer className="mt-6 font-sans text-caption uppercase tracking-[0.2em] text-ivory/70">ESTORA guiding principle</footer>
          </blockquote>
        </div>
      </section>

      <section aria-labelledby="mission-title" className="py-section">
        <div className="container-site">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow">Mission &amp; values</p>
              <h2 id="mission-title" className="mt-5 text-h2">
                To make exceptional property <em className="italic">easier to understand.</em>
              </h2>
            </div>
          </div>
          <ul className="mt-14 grid border-t border-stone sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value, index) => (
              <Reveal
                as="li"
                key={value.title}
                delay={index * 0.06}
                className="border-b border-stone py-10 sm:pr-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0"
              >
                <h3 className="font-serif text-title">{value.title}</h3>
                <p className="mt-3 leading-relaxed text-muted">{value.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="process-title" className="bg-stone-soft py-section">
        <div className="container-site grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Curation process</p>
            <h2 id="process-title" className="mt-5 text-h2">
              How a residence joins the collection.
            </h2>
            <p className="mt-6 leading-relaxed text-muted">
              A four-step approach describing how ESTORA would select and present homes — included here to illustrate
              the brand&apos;s intended standards.
            </p>
          </div>
          <ol className="lg:col-span-7 lg:col-start-6">
            {CURATION_STEPS.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * 0.06} className="grid grid-cols-[4rem_1fr] gap-4 border-t border-stone py-8 sm:grid-cols-[6rem_1fr]">
                <span aria-hidden="true" className="font-serif text-figure leading-none text-bronze-deep">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-serif text-title leading-none">{step.title}</h3>
                  <p className="mt-3 max-w-lg leading-relaxed text-muted">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="architecture-title" className="py-section">
        <div className="container-site grid items-end gap-6 md:grid-cols-12">
          <Reveal variant="image" className="relative aspect-[4/5] overflow-hidden bg-stone-soft md:col-span-7">
            <PropertyImage src={storyImageA.src} alt={storyImageA.alt} fill sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
          </Reveal>
          <div className="md:col-span-5 md:pb-10 md:pl-8">
            <Reveal variant="image" className="relative aspect-square overflow-hidden bg-stone-soft">
              <PropertyImage src={storyImageB.src} alt={storyImageB.alt} fill sizes="(min-width: 768px) 38vw, 100vw" className="object-cover" />
            </Reveal>
            <p className="eyebrow mt-10">Architecture first</p>
            <h2 id="architecture-title" className="mt-4 font-serif text-title-lg leading-tight">
              Light, proportion, material, setting.
            </h2>
            <p className="mt-4 leading-relaxed text-muted">
              The collection is organized around the qualities that endure — the way a room receives morning light, the
              weight of a stone floor, the view framed by a window.
            </p>
          </div>
        </div>
      </section>

      <FinalCta title="Explore the demonstration collection." text="Browse the full collection of fictional residences, or send a message to see how inquiries are handled." />
    </>
  );
}
