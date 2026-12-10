import type { Metadata } from "next";
import { PropertyForm } from "@/components/admin/property-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/server/access";

export const metadata: Metadata = { title: "Add a property" };

export default async function NewPropertyPage() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Add a property" back={{ href: "/admin/properties", label: "Properties" }} note="It starts as a draft. You can add photos after this step." />
      <PropertyForm />
    </>
  );
}
