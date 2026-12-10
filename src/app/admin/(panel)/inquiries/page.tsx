import type { Metadata } from "next";
import { InquiryList } from "@/components/admin/inquiry-list";
import { ListTools, Pages, readListParams } from "@/components/admin/list-tools";
import { PageTitle } from "@/components/admin/ui";
import { pluralize } from "@/lib/format";
import { INQUIRY_LABEL } from "@/lib/inquiry-labels";
import { requireAdmin } from "@/server/access";
import { INQUIRY_STATUSES, listInquiries } from "@/server/inquiries";
import { PAGE_SIZE } from "@/server/listings";

export const metadata: Metadata = { title: "Inquiries" };

const PATH = "/admin/inquiries";

export default async function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  await requireAdmin();
  const { params, page: wanted } = await readListParams(searchParams, "sort");
  const status = INQUIRY_STATUSES.find((option) => option === params.show);
  const { rows, total, page } = await listInquiries({ q: params.q, status, oldestFirst: params.sort === "oldest", page: wanted });
  return (
    <>
      <PageTitle title="Inquiries" note={pluralize(total, "inquiry", "inquiries")} />
      <ListTools
        path={PATH}
        params={params}
        tabs={[{ value: "", label: "All" }, ...INQUIRY_STATUSES.map((value) => ({ value, label: INQUIRY_LABEL[value] }))]}
        searchHint="Name, email, property or message"
        sorts={[
          { value: "", label: "Newest first" },
          { value: "oldest", label: "Oldest first" },
        ]}
      />
      <InquiryList rows={rows} clear={params.q || status ? PATH : undefined} />
      <Pages path={PATH} params={params} page={page} total={total} size={PAGE_SIZE} />
    </>
  );
}
