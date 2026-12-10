/** Login rules shared by the browser, the server and the command line. */
export const MIN_PASSWORD_LENGTH = 14;
export const ROLES = ["owner", "editor"] as const;
export type Role = (typeof ROLES)[number];
