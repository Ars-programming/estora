import type { Metadata } from "next";
import { siteConfig } from "./site";

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  /** Title used for social cards. Defaults to "<title> — ESTORA". */
  socialTitle?: string;
  type?: "website" | "article";
  image?: { url: string; width?: number; height?: number; alt: string };
  index?: boolean;
}

const DEFAULT_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "ESTORA — Exceptional residences, thoughtfully presented" };

/**
 * Complete metadata for one page. Next.js replaces (rather than deep-merges)
 * nested objects such as `openGraph`, so each page must state them in full.
 */
export function pageMetadata({ title, description, path, socialTitle, type = "website", image = DEFAULT_IMAGE, index = true }: PageMetadataOptions): Metadata {
  const cardTitle = socialTitle ?? `${title} — ${siteConfig.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: siteConfig.name, locale: siteConfig.locale, url: path, title: cardTitle, description, images: [image] },
    twitter: { card: "summary_large_image", title: cardTitle, description, images: [image] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
