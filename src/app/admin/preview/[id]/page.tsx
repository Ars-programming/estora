import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { MotionProvider } from "@/components/motion/motion-provider";
import { PropertyView } from "@/components/property/property-view";
import { requireAdmin } from "@/server/access";
import { loadForPreview } from "@/server/properties";

export const metadata: Metadata = { title: "Preview" };

async function Preview({ params }: Pick<PageProps<"/admin/preview/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const property = z.uuid().safeParse(id).success ? await loadForPreview(id) : null;
  if (!property) notFound();
  return (
    <>
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-ink px-5 py-3 text-copy text-ivory" data-on-dark="">
        <p>
          <strong className="font-semibold">Preview.</strong> Only your team can see this page. It shows what was last saved.
        </p>
        <Link href={`/admin/properties/${id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
          Back to editing
        </Link>
      </header>
      <MotionProvider>
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          <PropertyView property={property} preview />
        </main>
      </MotionProvider>
    </>
  );
}

export default function PreviewPage({ params }: PageProps<"/admin/preview/[id]">) {
  return (
    <Suspense fallback={<p className="container-site py-10 text-muted">Loading…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}
