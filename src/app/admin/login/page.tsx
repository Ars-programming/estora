import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthFrame } from "@/components/admin/auth-frame";
import { LoginForm } from "@/components/admin/login-form";
import { getActor } from "@/server/access";

export const metadata: Metadata = { title: "Sign in" };

async function AlreadySignedIn() {
  if (await getActor()) redirect("/admin");
  return null;
}

export default function LoginPage() {
  return (
    <AuthFrame title="Sign in" intro="For the people who run this site.">
      <Suspense fallback={null}>
        <AlreadySignedIn />
      </Suspense>
      <LoginForm />
    </AuthFrame>
  );
}
