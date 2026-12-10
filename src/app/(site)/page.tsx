import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { FeaturedProperties } from "@/components/home/featured-properties";
import { Categories } from "@/components/home/categories";
import { BrandIntro } from "@/components/home/brand-intro";
import { Destinations } from "@/components/home/destinations";
import { WhyEstora } from "@/components/home/why-estora";
import { Testimonials } from "@/components/home/testimonials";
import { FinalCta } from "@/components/home/final-cta";
import { JsonLd } from "@/components/ui/json-ld";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: siteConfig.name,
          url: siteConfig.url,
          description: siteConfig.description,
          potentialAction: {
            "@type": "SearchAction",
            target: `${siteConfig.url}/properties?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <Hero />
      <FeaturedProperties />
      <Categories />
      <BrandIntro />
      <Destinations />
      <WhyEstora />
      <Testimonials />
      <FinalCta />
    </>
  );
}
