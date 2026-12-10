import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PropertyView } from "@/components/property/property-view";
import { formatArea, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import { imageUrl } from "@/lib/image-url";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl } from "@/lib/site";
import { getListingPage, getProperties } from "@/server/properties";

export async function generateStaticParams() {
  const properties = await getProperties();
  // At least one entry is required; an empty collection falls through to the 404 page.
  return properties.length > 0 ? properties.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { property } = await getListingPage(slug);
  if (!property) return { title: "Property not found", robots: { index: false } };

  const title = `${property.name}, ${property.city}`;
  const description = `${property.summary} ${TYPE_LABEL[property.type]} ${STATUS_LABEL[property.status].toLowerCase()} · ${property.bedrooms} bedrooms · ${formatArea(property.area)}. Fictional demonstration listing.`;
  const url = `/properties/${property.slug}`;
  const image = { url: absoluteUrl(imageUrl(property.images[0].src, 1200)), alt: property.images[0].alt };
  return pageMetadata({ title, description, path: url, type: "article", image });
}

export default async function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  const { slug } = await params;
  const listing = await getListingPage(slug);
  if (!listing.property) {
    // Reached only if the listing changed within the last ten seconds; see proxy.ts.
    if (listing.movedTo) permanentRedirect(`/properties/${listing.movedTo}`);
    notFound();
  }
  return <PropertyView {...listing} />;
}
