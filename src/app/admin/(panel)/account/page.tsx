import type { Metadata } from "next";
import { PasswordForm, SignOutOthers } from "@/components/admin/account-controls";
import { BackupCodes } from "@/components/admin/backup-codes";
import { NewPhone } from "@/components/admin/new-phone";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/server/access";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const { name, email, role } = await requireAdmin();
  return (
    <>
      <PageTitle title="Account" note={`${name} · ${email} · ${role === "owner" ? "Owner" : "Editor"}`} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Change password" id="change-password">
          <PasswordForm />
        </Panel>
        <Panel title="Other devices" id="other-devices">
          <p className="mb-5 leading-relaxed text-muted">Left yourself signed in somewhere? This signs out every device except this one.</p>
          <SignOutOthers />
        </Panel>
        <Panel title="Two-step login" id="two-step">
          <NewPhone />
        </Panel>
        <Panel title="Backup codes" id="backup-codes">
          <BackupCodes />
        </Panel>
      </div>
    </>
  );
}
