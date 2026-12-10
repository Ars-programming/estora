import Link from "next/link";
import { INQUIRY_LABEL } from "@/lib/inquiry-labels";
import type { listInquiries } from "@/server/inquiries";
import { Empty, Tag } from "./ui";
import { When } from "./when";

type Row = Awaited<ReturnType<typeof listInquiries>>["rows"][number];

/** `clear` is where to see every inquiry, if this list is filtered. */
export function InquiryList({ rows, clear }: { rows: readonly Row[]; clear?: string }) {
  if (rows.length === 0) {
    return clear ? (
      <Empty href={clear} action="Show all inquiries">
        No inquiries match.
      </Empty>
    ) : (
      <Empty>No inquiries yet. Messages from the site will appear here.</Empty>
    );
  }
  return (
    <ul className="divide-y divide-stone border border-stone bg-paper" aria-label="Inquiries">
      {rows.map((row) => (
        <li key={row.id} className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 p-5 hover:bg-ivory">
          <div className="min-w-0 flex-1 basis-60">
            <Link href={`/admin/inquiries/${row.id}`} className="break-words font-semibold after:absolute after:inset-0">
              {row.name}
            </Link>
            <p className="break-words text-copy text-muted">{row.propertyLabel ?? row.subject}</p>
          </div>
          <p className="text-small text-muted">
            <When at={row.createdAt} />
            {row.assignee ? ` · ${row.assignee}` : null}
          </p>
          <Tag tone={row.status === "new" ? "strong" : "plain"}>{INQUIRY_LABEL[row.status]}</Tag>
        </li>
      ))}
    </ul>
  );
}
