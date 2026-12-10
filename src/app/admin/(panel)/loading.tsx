/** Shown at once while a page is fetched. */
export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="text-muted">Loading…</span>
      <div aria-hidden="true" className="h-10 w-64 max-w-full animate-pulse bg-stone-soft" />
      <div aria-hidden="true" className="h-64 animate-pulse bg-stone-soft" />
    </div>
  );
}
