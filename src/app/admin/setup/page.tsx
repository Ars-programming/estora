import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/admin/auth-frame";
import { TwoStepSetup } from "@/components/admin/two-step-setup";
import { getActor } from "@/server/access";

export const metadata: Metadata = { title: "Set up two-step login" };

async function Gate() {
  const actor = await getActor();
  if (!actor) redirect("/admin/login");
  if (actor.twoFactorEnabled) redirect("/admin");
  return <TwoStepSetup />;
}

export default function SetupPage() {
  return (
    <AuthFrame title="Set up two-step login" intro="Every admin needs it. You will need an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Gate />
      </Suspense>
    </AuthFrame>
  );
}
