import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { contactSchema, inquirySchema } from "@/lib/validation";

const message = "I would like to know more about this home.";
const contact = { name: "Ada Example", email: "ada@estora.example", subject: "Viewing", message };
const inquiry = { name: "Ada Example", email: "ada@estora.example", phone: "", property: "villa-a", message };

function errorFields(schema: z.ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : [...new Set(result.error.issues.map((issue) => String(issue.path[0])))].sort();
}

describe("contact form", () => {
  it("accepts and trims valid input", () => {
    expect(contactSchema.parse({ ...contact, name: "  Ada Example  " })).toEqual(contact);
  });

  it("reports every empty field", () => {
    expect(errorFields(contactSchema, { name: "", email: "", subject: "", message: "" })).toEqual(["email", "message", "name", "subject"]);
  });

  it.each([
    ["name", "A"], ["name", "   "], ["name", "x".repeat(81)],
    ["email", "nope"], ["email", "a@b"], ["email", "a b@c.com"],
    ["subject", "Hi"], ["subject", "x".repeat(121)],
    ["message", "Too short"], ["message", " ".repeat(40)], ["message", "x".repeat(2001)],
  ])("rejects %s = %j", (field, value) => {
    expect(errorFields(contactSchema, { ...contact, [field]: value })).toEqual([field]);
  });

  it("gives one clear message for an empty email", () => {
    const result = contactSchema.safeParse({ ...contact, email: "" });
    expect(result.error?.issues[0].message).toBe("Please enter your email address.");
  });
});

describe("inquiry form", () => {
  it.each(["", "+1 (202) 555-0142", "020 7946 0000"])("accepts phone %j", (phone) => {
    expect(errorFields(inquirySchema, { ...inquiry, phone })).toEqual([]);
  });

  it.each(["abc", "12", "+1 555 <script>"])("rejects phone %j", (phone) => {
    expect(errorFields(inquirySchema, { ...inquiry, phone })).toEqual(["phone"]);
  });

  it("requires a property", () => {
    expect(errorFields(inquirySchema, { ...inquiry, property: " " })).toEqual(["property"]);
  });
});
