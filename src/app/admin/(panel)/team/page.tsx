import type { Metadata } from "next";
import { AddMember, MemberControls } from "@/components/admin/team-controls";
import { PageTitle, Panel, Tag } from "@/components/admin/ui";
import { requireOwner } from "@/server/access";
import { listAdmins } from "@/server/admins";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const owner = await requireOwner();
  const admins = await listAdmins();
  return (
    <>
      <PageTitle title="Team" note="Owners control everything. Editors manage properties and inquiries." />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <ul className="divide-y divide-stone border border-stone bg-paper lg:col-span-2" aria-label="Team members">
          {admins.map((admin) => (
            <li key={admin.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="font-semibold">
                  {admin.name} {admin.id === owner.id ? <span className="font-normal text-muted">(you)</span> : null}
                </p>
                <p className="break-all text-copy text-muted">{admin.email}</p>
                <div className="mt-2 flex gap-2">
                  <Tag>{admin.role === "owner" ? "Owner" : "Editor"}</Tag>
                  {admin.twoFactorEnabled ? null : <Tag tone="warn">Two-step login not set up</Tag>}
                </div>
              </div>
              {admin.id === owner.id ? null : <MemberControls id={admin.id} name={admin.name} isOwner={admin.role === "owner"} />}
            </li>
          ))}
        </ul>
        <Panel title="Add someone" id="add-member">
          <AddMember />
        </Panel>
      </div>
    </>
  );
}
