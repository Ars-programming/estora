function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const siteConfig = {
  name: "ESTORA",
  tagline: "Exceptional residences, thoughtfully presented.",
  description:
    "ESTORA is a fictional luxury real estate brand presenting a curated collection of architectural residences, villas, penthouses and apartments. All listings are demonstration data.",
  url: resolveSiteUrl(),
  locale: "en_US",
  /** Sample contact details. The .example domain and 555-01xx numbers are reserved for fiction. */
  contact: {
    email: "studio@estora.example",
    phone: "+1 (202) 555-0142",
    office: ["ESTORA Studio (sample address)", "Rua do Exemplo 00 (fictional)", "0000-000 Lisbon, Portugal"],
    hours: "Monday to Friday, 9:00–18:00 (sample hours)",
  },
  nav: [
    { label: "Home", href: "/" },
    { label: "Properties", href: "/properties" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
} as const;

export const DEMO_DISCLAIMER =
  "ESTORA is a demonstration brand. All properties, prices, addresses and availability shown are fictional and are not offered for sale or rent.";

export function absoluteUrl(path = "/"): string {
  if (/^https?:/.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
