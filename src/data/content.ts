import type { Destination, Testimonial } from "@/lib/types";

export const DESTINATIONS: readonly Destination[] = [
  { slug: "lisbon", city: "Lisbon", country: "Portugal", tagline: "Hillside light and river views" },
  { slug: "marbella", city: "Marbella", country: "Spain", tagline: "Gardens between sierra and sea" },
  { slug: "como", city: "Como", country: "Italy", tagline: "Lakeside villas and terraced gardens" },
  { slug: "cannes", city: "Cannes", country: "France", tagline: "Riviera terraces above the bay" },
  { slug: "dubai", city: "Dubai", country: "United Arab Emirates", tagline: "Beachfront and skyline living" },
  { slug: "london", city: "London", country: "United Kingdom", tagline: "Mews, wharves and garden squares" },
  { slug: "miami", city: "Miami", country: "United States", tagline: "Bayfront modernism" },
  { slug: "cape-town", city: "Cape Town", country: "South Africa", tagline: "Between mountain and ocean" },
  { slug: "mykonos", city: "Mykonos", country: "Greece", tagline: "Cycladic calm above the Aegean" },
];

/**
 * SAMPLE TESTIMONIALS — illustrative copy written for this demonstration.
 * They are not quotes from real clients and must never be presented as such.
 */
export const SAMPLE_TESTIMONIALS: readonly Testimonial[] = [
  {
    id: "t1",
    quote:
      "The listing told us everything we needed before the first call — floor areas, orientation, what was original and what was new. It made the conversation start in the right place.",
    persona: "Sample buyer persona",
    context: "Relocating family, Lisbon",
  },
  {
    id: "t2",
    quote:
      "What stood out was the restraint. No pressure, no noise — just a clear presentation of each home and a thoughtful response to our questions.",
    persona: "Sample investor persona",
    context: "Second-home search, Riviera",
  },
  {
    id: "t3",
    quote:
      "We were renting abroad for a year and needed certainty. The detail on each property meant we could shortlist confidently from another continent.",
    persona: "Sample renter persona",
    context: "Annual lease, London",
  },
];

export const WHY_ESTORA = [
  {
    title: "Curated selection",
    body: "Each residence is chosen for its architecture, setting and craft — a short list rather than an endless feed.",
  },
  {
    title: "Detailed information",
    body: "Floor areas, specifications, features and amenities are presented clearly, so you can compare with confidence.",
  },
  {
    title: "Professional presentation",
    body: "Generous photography and editorial descriptions convey how a home feels, not only what it contains.",
  },
  {
    title: "Personal inquiries",
    body: "Every inquiry is designed to reach a dedicated advisor directly — a conversation, not a contact funnel.",
  },
] as const;

export const CURATION_STEPS = [
  {
    title: "Discover",
    body: "Residences are identified for architectural merit, quality of construction and the character of their setting.",
  },
  {
    title: "Assess",
    body: "Each home is reviewed in detail: layout, light, materials, condition and the documentation behind every figure.",
  },
  {
    title: "Present",
    body: "Properties are photographed and written about with care, so that every listing is accurate, calm and complete.",
  },
  {
    title: "Introduce",
    body: "Inquiries are answered personally, matching each client with homes that genuinely suit how they want to live.",
  },
] as const;

export const VALUES = [
  { title: "Clarity", body: "Honest information, presented simply. No inflated claims, no hidden caveats." },
  { title: "Discretion", body: "Private by default. Client conversations and preferences are handled with care." },
  { title: "Craft", body: "Respect for architecture, materials and the people who design and build great homes." },
  { title: "Perspective", body: "An international view, grounded in the specifics of each neighborhood." },
] as const;
