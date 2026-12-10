import type { Metadata } from "next";
import { AdminNotFound } from "@/components/admin/not-found";

export const metadata: Metadata = { title: "Not found" };

/** For admin pages outside the panel, such as a preview. */
export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="container-site flex-1 py-10 focus:outline-none">
      <AdminNotFound />
    </main>
  );
}
