import { WHY_ESTORA } from "@/data/content";
import { Reveal } from "@/components/motion/reveal";

export function WhyEstora() {
  return (
    <section aria-labelledby="why-title" className="py-section">
      <div className="container-site grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow">Why ESTORA</p>
          <h2 id="why-title" className="mt-5 text-h2">
            Built around clarity, <em className="italic">not volume.</em>
          </h2>
        </div>
        <ol className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
          {WHY_ESTORA.map((item, index) => (
            <Reveal as="li" key={item.title} delay={index * 0.06} className="border-t border-stone py-8 sm:py-10">
              <span aria-hidden="true" className="font-serif text-body italic text-bronze-deep">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-serif text-title leading-tight">{item.title}</h3>
              <p className="mt-3 max-w-sm leading-relaxed text-muted">{item.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
