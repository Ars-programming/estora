"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { BrandMark } from "@/components/ui/logo";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="container-site flex min-h-[80vh] flex-col justify-center pb-24 pt-36" aria-labelledby="error-title">
      <BrandMark className="mb-10 h-20 w-auto self-start text-bronze" />
      <p className="eyebrow">Something went wrong</p>
      <h1 id="error-title" className="mt-6 max-w-3xl text-h1">
        This room <em className="italic">would not open.</em>
      </h1>
      <p className="mt-6 max-w-xl text-body leading-relaxed text-muted">
        The page could not be shown. Please try again. Your saved residences are safe.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => retry()}>Try again</Button>
        <ButtonLink href="/" variant="secondary">
          Return home
        </ButtonLink>
      </div>
    </section>
  );
}
