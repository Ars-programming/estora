import type { Metadata } from "next";
import Image from "next/image";
import { FinalCta } from "@/components/home/final-cta";
import { PageIntro } from "@/components/ui/page-intro";
import { pageMetadata } from "@/lib/metadata";

const description = "How ESTORA, a portfolio demonstration, was designed and built: the public site, the private admin area, and the engineering behind them.";

export const metadata: Metadata = pageMetadata({ title: "About this project", description, path: "/project" });

const FACTS = [
  ["Front end", "Next.js 16, React 19, TypeScript, Tailwind CSS"],
  ["Back end", "Next.js server actions, PostgreSQL, Drizzle ORM"],
  ["Accounts", "Better Auth, with two-step login for every administrator"],
  ["Testing", "More than 200 unit and server tests, and over 50 in a real browser"],
] as const;

const HIGHLIGHTS = [
  { title: "Search you can share", body: "Every filter lives in the address. Bookmark a search, send it to someone or press Back, and it is exactly as you left it. The server draws the results, so they appear at once." },
  { title: "Real forms, kept safe", body: "Messages are checked twice, saved before anything else happens, and protected from spam without puzzles or tracking." },
  { title: "Photographs, prepared", body: "Uploads are checked, stripped of hidden location data and saved in several sizes, so a phone never downloads a desktop picture." },
  { title: "Nothing lost", body: "Two people cannot overwrite each other's work. Typing survives an expired login, and leaving with unsaved changes asks first." },
  { title: "Made for everyone", body: "Keyboard, screen-reader and reduced-motion use is designed in, and every page is checked automatically for accessibility problems." },
  { title: "Careful by default", body: "Visitors get no cookies or trackers. Administrators need a second step to sign in, attempts are limited, and changes are recorded." },
];

const SCREENS = [
  { src: "/project/admin-properties.webp", alt: "Admin list of homes, with photographs, prices, search and sorting", caption: "Finding a home among the listings" },
  { src: "/project/admin-overview.webp", alt: "Admin overview with totals, new inquiries and recent activity", caption: "The overview, with test data" },
];

export default function ProjectPage() {
  return (
    <>
      <PageIntro
        eyebrow="About this project"
        title={
          <>
            A complete website, <em className="italic">not a mock-up.</em>
          </>
        }
        description={<p>ESTORA is a portfolio project. The company, its homes and its prices are invented, and the photographs are stock images. The software is real: everything you can press does what it says.</p>}
      />

      <section aria-labelledby="built-title" className="container-site pb-section">
        <h2 id="built-title" className="eyebrow">
          Built with
        </h2>
        <dl className="mt-6 grid border-t border-stone">
          {FACTS.map(([label, value]) => (
            <div key={label} className="grid gap-1 border-b border-stone py-5 sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="highlights-title" className="bg-stone-soft py-section">
        <div className="container-site">
          <p className="eyebrow">What to look for</p>
          <h2 id="highlights-title" className="mt-5 max-w-2xl text-h2">
            The details behind the calm.
          </h2>
          <ul className="mt-14 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map(({ title, body }) => (
              <li key={title} className="border-t border-stone pt-6">
                <h3 className="font-serif text-title">{title}</h3>
                <p className="mt-3 leading-relaxed text-muted">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="admin-title" className="py-section">
        <div className="container-site">
          <p className="eyebrow">Behind the scenes</p>
          <h2 id="admin-title" className="mt-5 text-h2">
            The part visitors never see.
          </h2>
          <p className="mt-6 max-w-2xl text-body leading-relaxed text-muted">
            A private admin area runs the site: adding and previewing homes, arranging photographs, answering inquiries and managing the team. It is closed to the public, so here is a look inside.
          </p>
          <ul className="mt-12 grid gap-8 lg:grid-cols-2">
            {SCREENS.map(({ src, alt, caption }) => (
              <li key={src}>
                <figure>
                  <Image src={src} alt={alt} width={1280} height={800} unoptimized className="h-auto w-full border border-stone" />
                  <figcaption className="mt-3 text-small text-muted">{caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FinalCta title="Try it for yourself." text="Search the collection, save a favorite, or send a test message. The people who run this demonstration will receive it." />
    </>
  );
}
