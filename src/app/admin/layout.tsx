import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s — ESTORA admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div data-admin="" className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
