import type { Metadata } from "next";
import { ActivityList } from "@/components/admin/activity-list";
import { Pages, readListParams } from "@/components/admin/list-tools";
import { PageTitle } from "@/components/admin/ui";
import { requireOwner } from "@/server/access";
import { ACTIVITY_PAGE_SIZE, listActivity } from "@/server/audit";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireOwner();
  const { page: wanted } = await readListParams(searchParams);
  const { rows, total, page } = await listActivity(wanted);
  return (
    <>
      <PageTitle title="Activity" note="What the team has done, newest first." back={{ href: "/admin", label: "Overview" }} />
      <div className="border border-stone bg-paper p-5 sm:p-7">
        <ActivityList entries={rows} />
      </div>
      <Pages path="/admin/activity" params={{}} page={page} total={total} size={ACTIVITY_PAGE_SIZE} />
    </>
  );
}
