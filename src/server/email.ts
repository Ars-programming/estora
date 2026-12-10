import "server-only";
import { env } from "./env";

/** Does nothing until RESEND_API_KEY is set, and never throws. */
async function tellTeam(subject: string, text: string): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM, EMAIL_TO } = env();
  if (!RESEND_API_KEY) return;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: EMAIL_TO, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error(`An email was refused (${response.status}).`);
  } catch (error) {
    console.error("An email could not be sent:", error instanceof Error ? error.name : "unknown");
  }
}

/** Says a new inquiry is waiting, without the customer's details. It is already saved, so a failure loses nothing. */
export const announceInquiry = () => tellTeam("New ESTORA inquiry", `A new inquiry is waiting: ${env().BETTER_AUTH_URL}/admin/inquiries`);

const HOUR = 60 * 60 * 1000;
let lastError = -Infinity;

/** Says a page is broken, at most once an hour. `route` is a pattern such as /properties/[slug], never what a visitor typed. */
export async function announceError(route: string): Promise<void> {
  if (Date.now() - lastError < HOUR) return;
  lastError = Date.now();
  await tellTeam("ESTORA: a page is not working", `Something went wrong on ${route}. The host's logs have the details.`);
}
