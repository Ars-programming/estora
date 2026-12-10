import { SAMPLE_TESTIMONIALS } from "@/data/content";
import { Reveal } from "@/components/motion/reveal";

export function Testimonials() {
  return (
    <section aria-labelledby="testimonials-title" className="bg-ink py-section text-ivory" data-on-dark="">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow text-bronze!">Sample testimonials</p>
            <h2 id="testimonials-title" className="mt-5 max-w-2xl text-h2">
              The experience we design for.
            </h2>
          </div>
          <p className="max-w-sm border-l border-bronze pl-4 text-small leading-relaxed text-ivory/70">
            Illustrative copy written for this demonstration. These are not reviews from real or verified clients.
          </p>
        </div>
        <ul className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
          {SAMPLE_TESTIMONIALS.map((testimonial, index) => (
            <Reveal as="li" key={testimonial.id} delay={index * 0.08}>
              <figure className="flex h-full flex-col border-t border-ivory/15 pt-8">
                <span aria-hidden="true" className="font-serif text-6xl leading-none text-bronze">
                  “
                </span>
                <blockquote className="mt-2 flex-1 font-serif text-title-sm leading-snug text-ivory/90">
                  <p>{testimonial.quote}</p>
                </blockquote>
                <figcaption className="mt-8 text-small">
                  <span className="block font-semibold uppercase tracking-[0.16em] text-ivory/85">{testimonial.persona}</span>
                  <span className="mt-1 block text-ivory/70">{testimonial.context} · Illustrative</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
