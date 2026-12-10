"use client";

import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/client";

export const authClient = createAuthClient({ plugins: [twoFactorClient()] });

export const CONNECTION_ERROR = "Could not reach the server. Check your connection and try again.";

/** Signing in or out loads the page afresh, so nothing from before stays in memory. */
export function reloadAt(path: string): void {
  window.location.assign(path);
}
