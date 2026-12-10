import type { MetadataRoute } from "next";
import { getProperties } from "@/server/properties";
import { imageUrl } from "@/lib/image-url";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/properties"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/project"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.5 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
  ];
  const listings: MetadataRoute.Sitemap = (await getProperties()).map((property) => ({
    url: absoluteUrl(`/properties/${property.slug}`),
    lastModified: property.createdAt,
    changeFrequency: "monthly",
    priority: 0.7,
    images: property.images.slice(0, 3).map((image) => absoluteUrl(imageUrl(image.src, 1200)).replaceAll("&", "&amp;")),
  }));
  return [...staticRoutes, ...listings];
}
