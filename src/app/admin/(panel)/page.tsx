import type { Metadata } from "next";
import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { InquiryList } from "@/components/admin/inquiry-list";
import { PageTitle, Panel } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/server/access";
import { recentActivity } from "@/server/audit";
import { countNewInquiries, listInquiries } from "@/server/inquiries";
import { countListings } from "@/server/listings";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const actor = await requireAdmin();
  const isOwner = actor.role === "owner";
  const [fresh, listings, latest, activity] = await Promise.all([countNewInquiries(), countListings(), listInquiries({ q: "", page: 1, limit: 5 }), isOwner ? recentActivity() : []]);
  const figures = [
    { label: "New inquiries", value: fresh, href: "/admin/inquiries?show=new" },
    { label: "Published", value: listings.published, href: "/admin/properties?show=published" },
    { label: "Drafts", value: listings.draft, href: "/admin/properties?show=draft" },
    { label: "Archived", value: listings.archived, href: "/admin/properties?show=archived" },
  ];
  return (
    <>
      <PageTitle title={`Hello, ${actor.name}`}>
        <ButtonLink href="/admin/properties/new" size="sm">
          Add a property
        </ButtonLink>
      </PageTitle>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Totals">
        {figures.map(({ label, value, href }) => (
          <li key={label}>
            <Link href={href} className="block border border-stone bg-paper p-5 hover:border-ink sm:p-6">
              <span className="block font-serif text-figure leading-none">{value}</span>
              <span className="mt-2 block text-copy text-muted">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="latest-inquiries" className="mt-10">
        <h2 id="latest-inquiries" className="mb-5 font-serif text-title-sm">
          Latest inquiries
        </h2>
        <InquiryList rows={latest.rows} />
      </section>
      {isOwner && activity.length > 0 ? (
        <Panel title="Recent activity" id="activity" className="mt-10">
          <ActivityList entries={activity} />
          <Link href="/admin/activity" className="mt-5 inline-flex min-h-11 items-center text-copy underline underline-offset-4">
            See all activity
          </Link>
        </Panel>
      ) : null}
    </>
  );
}
