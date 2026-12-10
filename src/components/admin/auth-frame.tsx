import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

/** The plain page around signing in. */
export function AuthFrame({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-md px-5 py-16 focus:outline-none">
      <Logo />
      <h1 className="mt-12 font-serif text-title-lg leading-tight">{title}</h1>
      <p className="mt-3 text-copy leading-relaxed text-muted">{intro}</p>
      <div className="mt-8 border border-stone bg-paper p-6 sm:p-8">{children}</div>
    </main>
  );
}
