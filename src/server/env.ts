import "server-only";
import { z } from "zod";

const optional = z.string().trim().transform((value) => value || undefined).optional();

const schema = z
  .object({
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a PostgreSQL address"),
    BETTER_AUTH_SECRET: z.string().min(32, "must have at least 32 characters"),
    BETTER_AUTH_URL: z.url(),
    STORAGE_DRIVER: z.enum(["local", "blob"]).default("local"),
    UPLOAD_DIR: z.string().default(".data/uploads"),
    BLOB_READ_WRITE_TOKEN: optional,
    RESEND_API_KEY: optional,
    EMAIL_FROM: optional,
    EMAIL_TO: optional,
    VERCEL: optional,
    CRON_SECRET: optional.refine((value) => value === undefined || value.length >= 32, "must have at least 32 characters"),
    CLIENT_IP_HEADER: optional,
    INQUIRY_KEEP_DAYS: optional.refine((value) => value === undefined || (/^\d{1,4}$/.test(value) && Number(value) >= 7), "must be a whole number of days, at least 7"),
  })
  .superRefine((env, context) => {
    const fail = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });
    const { protocol, hostname } = new URL(env.BETTER_AUTH_URL);
    if (protocol !== "https:" && hostname !== "localhost") fail("BETTER_AUTH_URL", "must start with https:// outside your own computer");
    if (env.VERCEL && env.STORAGE_DRIVER === "local") fail("STORAGE_DRIVER", "must be blob on Vercel, which does not keep uploaded files");
    if (env.STORAGE_DRIVER === "blob" && !env.BLOB_READ_WRITE_TOKEN) fail("BLOB_READ_WRITE_TOKEN", "is required when STORAGE_DRIVER is blob");
    if (env.INQUIRY_KEEP_DAYS && !env.CRON_SECRET) fail("INQUIRY_KEEP_DAYS", "also needs CRON_SECRET");
    if (env.RESEND_API_KEY && !(env.EMAIL_FROM && env.EMAIL_TO)) fail("RESEND_API_KEY", "also needs EMAIL_FROM and EMAIL_TO");
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  // Names and reasons only: never print the values.
  const problems = result.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`);
  throw new Error(`ESTORA cannot start. Check .env.local against .env.example:\n${problems.join("\n")}`);
}

let cached: Env | undefined;
export const env = (): Env => (cached ??= parseEnv(process.env));
