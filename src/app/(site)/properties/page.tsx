import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { Suspense } from "react";
import { getPropertySummaries } from "@/lib/properties";
import { getProperties } from "@/server/properties";
import type { PropertySummary } from "@/lib/types";
import { PageIntro } from "@/components/ui/page-intro";
import { Catalog } from "@/components/catalog/catalog";
import { CatalogFallback } from "@/components/catalog/catalog-fallback";

const title = "Properties — Villas, Penthouses, Houses & Apartments";
const description =
  "Search and filter the ESTORA demonstration collection of luxury residences for sale and rent across Europe, the Middle East, Africa and the Americas.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/properties" });

/** Awaiting the query makes the server render the filtered list itself, so a shared link never flashes other homes. */
async function CatalogResults({ properties, searchParams }: { properties: PropertySummary[] } & Pick<PageProps<"/properties">, "searchParams">) {
  await searchParams;
  return <Catalog properties={properties} />;
}

export default async function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  const properties = getPropertySummaries(await getProperties());
  return (
    <>
      <PageIntro
        compact
        eyebrow="The collection"
        title={
          <>
            Residences for sale <em className="italic">&amp; rent</em>
          </>
        }
        description={<p>A fictional collection of homes around the world. Share or bookmark any search: the link remembers your filters.</p>}
      />
      <Suspense fallback={<CatalogFallback properties={properties} />}>
        <CatalogResults properties={properties} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
