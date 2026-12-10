import { connection } from "next/server";
import { env } from "@/server/env";
import { deleteOldInquiries } from "@/server/inquiries";

/** Called once a day by the host's scheduler (vercel.json), which proves itself with CRON_SECRET. */
export async function GET(request: Request) {
  await connection();
  const secret = env().CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed", { status: 401 });
  return Response.json({ deleted: await deleteOldInquiries() }, { headers: { "Cache-Control": "no-store" } });
}
