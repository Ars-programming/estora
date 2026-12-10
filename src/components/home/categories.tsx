import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SITE_IMAGES } from "@/data/images";
import { countByType, countWaterfront } from "@/lib/properties";
import { getProperties } from "@/server/properties";
import { pluralize } from "@/lib/format";
import { SectionHeader } from "@/components/ui/section-header";
import { PropertyImage } from "@/components/ui/property-image";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";

export async function Categories() {
  const all = await getProperties();
  const counts = countByType(all);
  // Photographs other than the lead, so the page does not repeat the featured cards.
  const photo = (id: string, index: number) => all.find((property) => property.id === id)?.images[index] ?? SITE_IMAGES.brand;

  const categories = [
    { title: "Villas", href: "/properties?type=villa", count: counts.villa, image: photo("EST-1004", 1), note: "Gardens, pools, privacy" },
    { title: "Penthouses", href: "/properties?type=penthouse", count: counts.penthouse, image: photo("EST-1003", 0), note: "Terraces above the city" },
    { title: "Houses", href: "/properties?type=house", count: counts.house, image: photo("EST-1005", 0), note: "Family homes with presence" },
    { title: "Apartments", href: "/properties?type=apartment", count: counts.apartment, image: photo("EST-1018", 0), note: "Character in the center" },
    { title: "Waterfront", href: "/properties?waterfront=1", count: countWaterfront(all), image: photo("EST-1026", 0), note: "Sea, lake and river frontage" },
  ];

  return (
    <section aria-labelledby="categories-title" className="bg-paper py-section">
      <div className="container-site">
        <SectionHeader
          id="categories-title"
          eyebrow="Browse by category"
          title="Find the form of home that suits the way you live."
        />
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(0,22rem))] lg:gap-5">
          {categories.map((category, index) => (
            <Reveal
              as="li"
              key={category.title}
              delay={index * 0.06}
              className={cn(
                "relative",
                index === 0 && "sm:col-span-2 lg:row-span-2",
              )}
            >
              <Link
                href={category.href}
                className={cn(
                  "group relative flex h-full min-h-[18rem] overflow-hidden bg-ink text-ivory",
                  index === 0 && "min-h-[26rem]",
                )}
                data-on-dark=""
              >
                <PropertyImage
                  src={category.image.src}
                  alt=""
                  fill
                  sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
                  className="object-cover opacity-85 transition-[transform,opacity] duration-[1.6s] ease-[var(--ease-premium)] group-hover:scale-105 group-hover:opacity-100"
                />
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                <span className="relative mt-auto flex w-full items-end justify-between gap-4 p-6 lg:p-7">
                  <span className="min-w-0">
                    <span className={cn("block font-serif leading-none", index === 0 ? "text-figure lg:text-figure" : "text-title-lg")}>
                      {category.title}
                    </span>
                    <span className="mt-2 block text-small text-ivory/80">
                      {category.note} · {pluralize(category.count, "residence")}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    strokeWidth={1.3}
                    className="size-6 shrink-0 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1"
                  />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
