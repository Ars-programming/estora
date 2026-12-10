import { Suspense, type ReactNode } from "react";
import { AdminHeader } from "@/components/admin/admin-header";
import { requireAdmin } from "@/server/access";

async function Gate({ children }: { children: ReactNode }) {
  const { name, role } = await requireAdmin();
  return (
    <>
      <AdminHeader name={name} role={role} />
      <main id="main" tabIndex={-1} className="container-site flex-1 py-10 focus:outline-none">
        {children}
      </main>
    </>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="container-site py-10 text-muted">Loading…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
