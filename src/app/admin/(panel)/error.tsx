"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section className="border border-stone bg-paper p-8 sm:p-12" role="alert">
      <h1 className="font-serif text-title-lg leading-tight">This page could not be shown</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-muted">Something went wrong on our side. Nothing you saved earlier is lost.</p>
      <div className="mt-8">
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </section>
  );
}
