import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PhotoManager } from "@/components/admin/photo-manager";
import { PropertyForm } from "@/components/admin/property-form";
import { PublishControls } from "@/components/admin/publish-controls";
import { PageTitle, Tag } from "@/components/admin/ui";
import { getActor, isReady, requireAdmin } from "@/server/access";
import { getListing } from "@/server/listings";

export async function generateMetadata({ params }: PageProps<"/admin/properties/[id]">): Promise<Metadata> {
  const { id } = await params;
  const listing = isReady(await getActor()) && z.uuid().safeParse(id).success ? await getListing(id) : null;
  return { title: listing ? `Edit ${listing.name}` : "Edit property" };
}

export default async function EditPropertyPage({ params }: PageProps<"/admin/properties/[id]">) {
  const actor = await requireAdmin();
  const { id } = await params;
  const listing = z.uuid().safeParse(id).success ? await getListing(id) : null;
  if (!listing) notFound();
  const { images, reference, publication, ...property } = listing;

  return (
    <>
      <PageTitle
        title={property.name}
        back={{ href: "/admin/properties", label: "Properties" }}
        note={
          <span className="flex flex-wrap items-center gap-3">
            {reference}
            <Tag tone={publication === "published" ? "strong" : "plain"}>{{ draft: "Draft", published: "Published", archived: "Archived" }[publication]}</Tag>
            {publication === "published" ? (
              <Link href={`/properties/${property.slug}`} prefetch={false} target="_blank" className="underline underline-offset-4">
                View on site
              </Link>
            ) : (
              <a href={`/admin/preview/${id}`} target="_blank" className="underline underline-offset-4">
                Preview (new tab)
              </a>
            )}
          </span>
        }
      >
        <PublishControls id={id} name={property.name} publication={publication} canDelete={actor.role === "owner"} />
      </PageTitle>
      <div className="flex flex-col gap-6">
        <PhotoManager key={id} propertyId={id} initial={images} />
        {/* Saving changes the version, which the next save must send. */}
        <PropertyForm property={property} />
      </div>
    </>
  );
}
