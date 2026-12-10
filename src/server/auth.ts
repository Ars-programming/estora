import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin-rules";
import { record } from "./audit";
import { clientIpHeader } from "./client-ip";
import { env } from "./env";
import { withinLimit } from "./limit";

/** What the activity log says about each of these. */
const LOGGED: Record<string, string> = {
  "/sign-in/email": "Signed in",
  "/two-factor/verify-totp": "Signed in with a code",
  "/two-factor/verify-backup-code": "Signed in with a backup code",
  "/two-factor/generate-backup-codes": "Made new backup codes",
  "/change-password": "Changed their password",
  "/revoke-other-sessions": "Signed out their other devices",
};

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** Protects one account however many addresses the guesses come from, and ends temporary passwords on time. */
async function checkSignIn(rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  if (!(await withinLimit(`sign-in:${email}`, 30, 15))) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many attempts." });
  const [row] = await db.select({ until: schema.user.temporaryUntil }).from(schema.user).where(eq(schema.user.email, email));
  // The same answer as for a wrong password.
  if (row?.until && row.until < new Date()) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
}

function create() {
  const ipHeader = clientIpHeader();
  return betterAuth({
    appName: "ESTORA",
    baseURL: env().BETTER_AUTH_URL,
    secret: env().BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: MIN_PASSWORD_LENGTH, maxPasswordLength: 128 },
    user: { additionalFields: { role: { type: ["owner", "editor"], required: true, input: false }, temporaryUntil: { type: "date", required: false, input: false } } },
    session: { expiresIn: 24 * HOUR, updateAge: HOUR },
    // Admins are added by a command or by an owner, and two-step login cannot be switched off.
    disabledPaths: ["/sign-up/email", "/update-user", "/change-email", "/delete-user", "/request-password-reset", "/reset-password", "/two-factor/disable", "/two-factor/send-otp", "/two-factor/verify-otp"],
    rateLimit: {
      enabled: true,
      // Shared by every server, unlike memory.
      storage: "database",
      window: MINUTE,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 15 * MINUTE, max: 10 },
        "/two-factor/*": { window: 5 * MINUTE, max: 10 },
        "/change-password": { window: 15 * MINUTE, max: 10 },
      },
    },
    plugins: [twoFactor({ issuer: "ESTORA" })],
    // The defaults, stated so that automated tests check them too.
    advanced: {
      disableOriginCheck: false,
      disableCSRFCheck: false,
      // An empty list means one shared limit. (disableIpTracking would switch the limits off.)
      ipAddress: { ipAddressHeaders: ipHeader ? [ipHeader] : [] },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-in/email") await checkSignIn(String(ctx.body?.email ?? ""));
        if (ctx.path === "/change-password" && ctx.body?.newPassword === ctx.body?.currentPassword) throw new APIError("BAD_REQUEST", { message: "Choose a different password." });
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.context.returned instanceof Error) return;
        const person = (ctx.context.newSession ?? ctx.context.session)?.user;
        if (!person) return;
        if (ctx.path === "/change-password") await db.update(schema.user).set({ temporaryUntil: null }).where(eq(schema.user.id, person.id));
        // With two-step login, the password alone is not yet a sign-in.
        const isHalfway = ctx.path === "/sign-in/email" && person.twoFactorEnabled === true;
        // Setting it up uses the same step, but by someone already signed in.
        const isSetup = ctx.path === "/two-factor/verify-totp" && ctx.context.session != null;
        const action = isSetup ? "Turned on two-step login" : LOGGED[ctx.path];
        if (action && !isHalfway) await record(person, action);
      }),
    },
    telemetry: { enabled: false },
  });
}

let instance: ReturnType<typeof create> | undefined;
/** Created on first use, so building the site never needs the secret. */
export const auth = () => (instance ??= create());
