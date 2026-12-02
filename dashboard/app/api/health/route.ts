import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Used by the Setup Guide to confirm the extension is connected. Returns only a total count, never any event data. */
export async function GET() {
  const row = getDb().prepare("select count(*) as n from events").get() as { n: number };
  return Response.json({ ok: true, events: row.n, adminProtected: Boolean(process.env.ADMIN_TOKEN) });
}
