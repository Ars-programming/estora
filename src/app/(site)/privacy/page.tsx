import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";
import { PageIntro } from "@/components/ui/page-intro";

const description = "What the ESTORA demonstration stores, which outside services it uses, and the terms for its fictional content.";

export const metadata: Metadata = pageMetadata({ title: "Privacy & Terms", description, path: "/privacy" });

const SECTIONS = [
  {
    title: "In your browser",
    body: "If you save a residence, its name is kept in your browser's local storage so it is still there next time. It never leaves your device, and clearing your favorites or your browser data removes it. Visitors get no cookies, and there are no analytics. Only the people who run this site, when they sign in, get a login cookie.",
  },
  {
    title: "What forms do",
    body: "The contact and inquiry forms save what you type, with the time, so that the people who run this site can read it. It is not sold or used for advertising. To limit spam, a scrambled form of your internet address is kept for a short time. Please do not send anything sensitive." + (process.env.INQUIRY_KEEP_DAYS ? ` Messages are deleted after ${process.env.INQUIRY_KEEP_DAYS} days.` : ""),
  },
  {
    title: "Outside services",
    body: "Photographs load directly from Unsplash, or from this site. Unsplash receives your IP address and browser details, as any image host would. Fonts and everything else come from this site.",
  },
  {
    title: "Fictional content",
    body: "ESTORA is a portfolio demonstration, not a business. Its homes, prices, addresses and contact details are invented, and nothing here is an offer to sell or rent. Photographs are stock images and do not show the homes described.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageIntro compact eyebrow="Privacy & terms" title="Plainly put." description="ESTORA is a demonstration, so this page is short." />
      <div className="container-site pb-section">
        {SECTIONS.map((section) => (
          <section key={section.title} className="grid gap-4 border-t border-stone py-10 lg:grid-cols-12">
            <h2 className="font-serif text-title lg:col-span-4">{section.title}</h2>
            <p className="max-w-2xl leading-relaxed text-muted lg:col-span-8">{section.body}</p>
          </section>
        ))}
      </div>
    </>
  );
}
