import type { Metadata } from "next";
import Link from "next/link";
import { ListTools, Pages, readListParams } from "@/components/admin/list-tools";
import { Empty, PageTitle, Tag } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { PropertyImage } from "@/components/ui/property-image";
import { parseAmount } from "@/lib/amount";
import { AVAILABILITY_LABEL, formatPrice, pluralize, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import { AVAILABILITIES, LISTING_STATUSES, PROPERTY_TYPES } from "@/lib/types";
import { requireAdmin } from "@/server/access";
import { LISTING_SORTS, listListings, PAGE_SIZE, PUBLICATIONS } from "@/server/listings";

export const metadata: Metadata = { title: "Properties" };

const LABELS = { draft: "Draft", published: "Published", archived: "Archived" };
const PATH = "/admin/properties";

const choices = <T extends string>(values: readonly T[], labels: Record<T, string>) => [{ value: "", label: "Any" }, ...values.map((value) => ({ value, label: labels[value] }))];
const pick = <T extends string>(values: readonly T[], value: string) => values.find((option) => option === value);

export default async function PropertiesAdminPage({ searchParams }: PageProps<"/admin/properties">) {
  await requireAdmin();
  const { params, page: wanted } = await readListParams(searchParams, "sort", "type", "listing", "availability", "min", "max");
  const { rows, total, page } = await listListings({
    q: params.q,
    publication: pick(PUBLICATIONS, params.show),
    type: pick(PROPERTY_TYPES, params.type),
    status: pick(LISTING_STATUSES, params.listing),
    availability: pick(AVAILABILITIES, params.availability),
    min: parseAmount(params.min),
    max: parseAmount(params.max),
    sort: pick(LISTING_SORTS, params.sort),
    page: wanted,
  });

  const isNarrowed = Object.entries(params).some(([name, value]) => name !== "sort" && value);

  return (
    <>
      <PageTitle title="Properties" note={pluralize(total, "property", "properties")}>
        <ButtonLink href={`${PATH}/new`} size="sm">
          Add a property
        </ButtonLink>
      </PageTitle>
      <ListTools
        path={PATH}
        params={params}
        tabs={[{ value: "", label: "All" }, ...PUBLICATIONS.map((value) => ({ value, label: LABELS[value] }))]}
        searchHint="Name, city, type, price or reference"
        sorts={[
          { value: "", label: "Last edited" },
          { value: "name", label: "Name, A to Z" },
          { value: "price-low", label: "Price, lowest first" },
          { value: "price-high", label: "Price, highest first" },
          { value: "newest", label: "Newest first" },
        ]}
        filters={[
          { name: "type", label: "Type", options: choices(PROPERTY_TYPES, TYPE_LABEL) },
          { name: "listing", label: "Listing", options: choices(LISTING_STATUSES, STATUS_LABEL) },
          { name: "availability", label: "Availability", options: choices(AVAILABILITIES, AVAILABILITY_LABEL) },
        ]}
        prices
      />
      {rows.length > 0 ? (
        <ul className="divide-y divide-stone border border-stone bg-paper" aria-label="Properties">
          {rows.map((row) => (
            <li key={row.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-2 p-3 hover:bg-ivory sm:gap-x-5 sm:p-4">
              <div className="relative aspect-[4/3] w-20 sm:w-24 shrink-0 overflow-hidden bg-stone-soft">{row.cover ? <PropertyImage src={row.cover} alt="" fill sizes="96px" className="object-cover" /> : null}</div>
              <div className="min-w-0 flex-1 basis-40">
                <Link href={`${PATH}/${row.id}`} className="font-semibold after:absolute after:inset-0">
                  {row.name}
                </Link>
                <p className="text-copy text-muted">
                  {row.city} · {row.reference}
                </p>
                <p className="text-copy sm:hidden">{formatPrice(row.price, row.status)}</p>
              </div>
              <p className="hidden text-copy sm:block">{formatPrice(row.price, row.status)}</p>
              <div className="flex gap-2">
                {row.availability !== "available" ? <Tag>{AVAILABILITY_LABEL[row.availability]}</Tag> : null}
                <Tag tone={row.publication === "published" ? "strong" : "plain"}>{LABELS[row.publication]}</Tag>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty href={isNarrowed ? PATH : `${PATH}/new`} action={isNarrowed ? "Show all properties" : "Add a property"}>
          {isNarrowed ? "No properties match." : "No properties yet."}
        </Empty>
      )}
      <Pages path={PATH} params={params} page={page} total={total} size={PAGE_SIZE} />
    </>
  );
}
