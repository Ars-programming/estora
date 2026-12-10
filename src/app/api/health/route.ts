import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

/** For uptime monitors: is the site up, and can it reach its database? */
export async function GET() {
  await connection();
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "database unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
