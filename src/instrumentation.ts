import type { Instrumentation } from "next";

/** Runs once when the server starts: missing settings stop it at once, with a clear message. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("@/server/env");
  env();
}

/** Next.js already logs the error itself; this tells the team, if email is set up. */
export const onRequestError: Instrumentation.onRequestError = async (_error, _request, { routePath }) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { announceError } = await import("@/server/email");
  await announceError(routePath);
};
