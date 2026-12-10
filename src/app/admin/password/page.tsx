import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PasswordForm } from "@/components/admin/account-controls";
import { AuthFrame } from "@/components/admin/auth-frame";
import { getActor } from "@/server/access";

export const metadata: Metadata = { title: "Choose your password" };

async function Gate() {
  const actor = await getActor();
  if (!actor) redirect("/admin/login");
  if (!actor.twoFactorEnabled) redirect("/admin/setup");
  if (!actor.mustChangePassword) redirect("/admin");
  return <PasswordForm continueToPanel />;
}

export default function PasswordPage() {
  return (
    <AuthFrame title="Choose your password" intro="You signed in with a temporary password. Please replace it with one only you know.">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Gate />
      </Suspense>
    </AuthFrame>
  );
}
