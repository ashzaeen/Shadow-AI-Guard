import { eventCount, storageKind } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Used by the Setup Guide to confirm the extension is connected. Returns only a total count, never any event data. */
export async function GET() {
  return Response.json({ ok: true, events: await eventCount(), storage: storageKind(), adminProtected: Boolean(process.env.ADMIN_TOKEN) });
}
