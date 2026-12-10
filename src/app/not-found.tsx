import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { SiteChrome } from "@/components/layout/site-chrome";
import { BrandMark } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for could not be found.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <SiteChrome>
    <section className="container-site flex min-h-[80vh] flex-col justify-center pb-24 pt-36" aria-labelledby="nf-title">
      <BrandMark className="mb-10 h-20 w-auto self-start text-bronze" />
      <p className="eyebrow">Error 404</p>
      <h1 id="nf-title" className="mt-6 max-w-3xl text-h1">
        This address is <em className="italic">not in the collection.</em>
      </h1>
      <p className="mt-6 max-w-xl text-body leading-relaxed text-muted">
        The page may have moved, or the residence is no longer presented. Return home or browse the current collection.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/properties">Browse properties</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Return home
        </ButtonLink>
      </div>
    </section>
    </SiteChrome>
  );
}
