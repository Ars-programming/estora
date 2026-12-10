import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/access";

/** Any address the panel does not know, so the mistake is explained inside the panel. */
export default async function MissingPage() {
  await requireAdmin();
  notFound();
}
