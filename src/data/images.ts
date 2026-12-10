/**
 * Photography used outside individual listings (listing sets: photos.ts).
 *
 * All photographs are hot-linked from Unsplash (https://unsplash.com/license),
 * which permits free commercial use without attribution. The homes shown are not
 * the fictional listings. See docs/ASSETS-NEEDED.md before a real launch.
 */
export function unsplash(id: string): string {
  return `https://images.unsplash.com/photo-${id}`;
}

export const SITE_IMAGES = {
  hero: {
    src: unsplash("1600585154340-be6161a56a0c"),
    alt: "Contemporary house beneath a mature tree, its rooms glowing at dusk",
  },
  brand: {
    src: unsplash("1600607687939-ce8a6c25118c"),
    alt: "Open-plan living room with a pale sofa and timber feature wall",
  },
  about: {
    src: unsplash("1600607687920-4e2a09cf159d"),
    alt: "Dining area with a dark table beside full-height glazing",
  },
  contact: {
    src: unsplash("1600210492486-724fe5c67fb0"),
    alt: "Sunlit living room with framed photographs and a leather sofa",
  },
  cta: {
    src: unsplash("1623298317883-6b70254edf31"),
    alt: "Stone house in wooded hills, lit at nightfall",
  },
} as const;

/** Real photographs of each place. Destinations without one are listed as text. */
export const DESTINATION_IMAGES: Readonly<Record<string, { src: string; alt: string }>> = {
  cannes: { src: unsplash("1557505956-eb3d48eb0223"), alt: "The bay of Cannes and its marina seen over old rooftops" },
  como: { src: unsplash("1664433451451-11337deef597"), alt: "A villa on a wooded headland in Lake Como" },
  marbella: { src: unsplash("1777901583408-39404d25f815"), alt: "A boat entering the marina of Puerto Banús in Marbella" },
  lisbon: { src: unsplash("1525207934214-58e69a8f8a3e"), alt: "Lisbon rooftops and the Tagus at dusk" },
  london: { src: unsplash("1513635269975-59663e0ac1ad"), alt: "The Thames and Tower Bridge in London from above" },
  dubai: { src: unsplash("1518684079-3c830dcef090"), alt: "The Dubai coastline and Burj Al Arab from above" },
  miami: { src: unsplash("1506966953602-c20cc11f75e3"), alt: "Miami towers along Biscayne Bay" },
  "cape-town": { src: unsplash("1576485290814-1c72aa4bbb8e"), alt: "Camps Bay beach below the mountains in Cape Town" },
  mykonos: { src: unsplash("1601581875309-fafbf2d3ed3a"), alt: "Whitewashed waterfront houses in Mykonos" },
};
