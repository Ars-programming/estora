import type { Metadata } from "next";
import { AdminNotFound } from "@/components/admin/not-found";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return <AdminNotFound />;
}
