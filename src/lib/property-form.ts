import { z } from "zod";
import { parseAmount } from "./amount";
import { AVAILABILITIES, LISTING_STATUSES, PROPERTY_TYPES } from "./types";

const line = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `${label} needs at least ${min} character${min === 1 ? "" : "s"}.`).max(max, `${label} must be ${max} characters or fewer.`);

const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .transform((text, context) => {
      const amount = parseAmount(text);
      if (amount === null) context.addIssue({ code: "custom", message: `${label} must be a whole number.` });
      return amount ?? z.NEVER;
    })
    .pipe(z.number().min(min, `${label} must be at least ${min.toLocaleString("en-US")}.`).max(max, `${label} must be ${max.toLocaleString("en-US")} or less.`));

/** One entry per line (or per paragraph, split by blank lines). */
const entries = (label: string, separator: RegExp, maxLength: number) =>
  z
    .string()
    .max(20_000, `${label} is too long.`)
    .transform((text) => text.replace(/\r\n/g, "\n").split(separator).map((entry) => entry.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(maxLength, `Each entry must be ${maxLength.toLocaleString("en-US")} characters or fewer.`)).min(1, `${label} needs at least one entry.`).max(30, `${label} can have at most 30 entries.`));

const checkbox = z.literal("on").optional().transform((value) => value === "on");

/** Checks the admin property form. Its input is what an HTML form sends: text. */
export const propertySchema = z
  .object({
    name: line("The name", 2, 120),
    /** Empty means "make one from the name". */
    slug: z.string().trim().max(120, "The web address is too long.").regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Use lowercase letters, numbers and single hyphens."),
    summary: line("The summary", 10, 300),
    city: line("The city", 2, 80),
    country: line("The country", 2, 80),
    address: line("The address", 2, 200),
    price: whole("The price", 1, 2_000_000_000),
    status: z.enum(LISTING_STATUSES, "Choose sale or rent."),
    type: z.enum(PROPERTY_TYPES, "Choose a type."),
    availability: z.enum(AVAILABILITIES, "Choose an availability."),
    bedrooms: whole("Bedrooms", 0, 100),
    bathrooms: whole("Bathrooms", 0, 100),
    area: whole("The interior area", 1, 1_000_000),
    plotArea: z.union([z.literal("").transform(() => null), whole("The plot area", 1, 100_000_000)]),
    yearBuilt: whole("The year", 1000, 2100),
    parking: whole("Parking", 0, 1000),
    waterfront: checkbox,
    featured: checkbox,
    description: entries("The description", /\n\s*\n/, 3000),
    features: entries("Features", /\n/, 160),
    amenities: entries("Amenities", /\n/, 160),
  })
  .superRefine(({ status, availability }, context) => {
    if (status === "sale" && availability === "rented") context.addIssue({ code: "custom", path: ["availability"], message: "A home for sale cannot be rented out. Choose sold." });
    if (status === "rent" && availability === "sold") context.addIssue({ code: "custom", path: ["availability"], message: "A home for rent cannot be sold. Choose rented." });
  });

export type PropertyInput = z.output<typeof propertySchema>;

/** The first problem with each field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

export const imageListSchema = z
  .array(z.object({ id: z.uuid(), alt: z.string().trim().min(1, "Describe every photo.").max(200, "Descriptions must be 200 characters or fewer.") }))
  .max(40);
