import { ButtonLink } from "@/components/ui/button";

export function AdminNotFound() {
  return (
    <section className="border border-stone bg-paper p-8 sm:p-12">
      <h1 className="font-serif text-title-lg leading-tight">This page does not exist</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-muted">It may have been deleted, or the address may be wrong.</p>
      <div className="mt-8">
        <ButtonLink href="/admin">Back to the overview</ButtonLink>
      </div>
    </section>
  );
}
