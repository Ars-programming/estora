import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteInquiry, NoteForm, StatusForm } from "@/components/admin/inquiry-controls";
import { PageTitle, Panel } from "@/components/admin/ui";
import { When } from "@/components/admin/when";
import { requireAdmin } from "@/server/access";
import { listAdmins } from "@/server/admins";
import { getInquiry } from "@/server/inquiries";

export const metadata: Metadata = { title: "Inquiry" };

export default async function InquiryPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  const actor = await requireAdmin();
  const { id } = await params;
  const inquiry = z.uuid().safeParse(id).success ? await getInquiry(id) : null;
  if (!inquiry) notFound();
  const team = (await listAdmins()).map(({ id: memberId, name }) => ({ id: memberId, name }));

  return (
    <>
      <PageTitle title={inquiry.name} note={<When at={inquiry.createdAt} />} back={{ href: "/admin/inquiries", label: "Inquiries" }}>
        {actor.role === "owner" ? <DeleteInquiry id={id} /> : null}
      </PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel title={inquiry.propertyLabel ? `About ${inquiry.propertyLabel}` : inquiry.subject} id={`subject-${id}`}>
            <p className="whitespace-pre-wrap break-words leading-relaxed">{inquiry.message}</p>
            <dl className="mt-7 grid gap-4 border-t border-stone pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-small text-muted">Email</dt>
                <dd>
                  <a className="break-all underline underline-offset-4" href={`mailto:${encodeURIComponent(inquiry.email)}`}>
                    {inquiry.email}
                  </a>
                </dd>
              </div>
              {inquiry.phone ? (
                <div>
                  <dt className="text-small text-muted">Phone</dt>
                  <dd>{inquiry.phone}</dd>
                </div>
              ) : null}
              {inquiry.propertyLabel ? (
                <div>
                  <dt className="text-small text-muted">Property</dt>
                  <dd>
                    {inquiry.propertyId ? (
                      <Link className="underline underline-offset-4" href={`/admin/properties/${inquiry.propertyId}`}>
                        {inquiry.propertyLabel}
                      </Link>
                    ) : (
                      `${inquiry.propertyLabel}, since deleted`
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Panel>
          <Panel title="Notes" id={`notes-${id}`}>
            {inquiry.notes.length > 0 ? (
              <ul className="mb-7 space-y-5" aria-label="Notes">
                {inquiry.notes.map((note) => (
                  <li key={note.id} className="border-l-2 border-bronze pl-4">
                    <p className="whitespace-pre-wrap break-words">{note.body}</p>
                    <p className="mt-1 text-small text-muted">
                      {note.authorName} · <When at={note.createdAt} />
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
            <NoteForm id={id} />
          </Panel>
        </div>
        <Panel title="Manage" id={`manage-${id}`}>
          <StatusForm id={id} status={inquiry.status} assignedTo={inquiry.assignedTo} team={team} />
        </Panel>
      </div>
    </>
  );
}
