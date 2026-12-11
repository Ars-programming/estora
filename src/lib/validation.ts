import { z } from "zod";

// Zod is faster when it can build code from text, and tries it once to find out. The
// security policy rightly refuses, which Firefox reports as an error. Do not try.
z.config({ jitless: true });

const name = z
  .string()
  .trim()
  .min(2, "Please enter your full name.")
  .max(80, "Name must be 80 characters or fewer.");

const email = z
  .string()
  .trim()
  .min(1, "Please enter your email address.")
  .max(254, "Email address is too long.")
  .pipe(z.email("Please enter a valid email address."));

const message = z
  .string()
  .trim()
  .min(20, "Please write at least 20 characters so we can help.")
  .max(2000, "Message must be 2,000 characters or fewer.");

export const contactSchema = z.object({
  name,
  email,
  subject: z
    .string()
    .trim()
    .min(3, "Please add a short subject.")
    .max(120, "Subject must be 120 characters or fewer."),
  message,
});

export type ContactFormValues = z.infer<typeof contactSchema>;

const PHONE_PATTERN = /^\+?[0-9\s().-]{7,20}$/;

export const inquirySchema = z.object({
  name,
  email,
  phone: z
    .string()
    .trim()
    .max(20, "Phone number is too long.")
    .refine((value) => value === "" || PHONE_PATTERN.test(value), {
      message: "Please enter a valid phone number, or leave it empty.",
    }),
  property: z.string().trim().min(1, "Please select a property."),
  message,
});

export type InquiryFormValues = z.infer<typeof inquirySchema>;
