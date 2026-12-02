import { validateEvent, type ShadowEvent } from "@shadowguard/policy";
import { insertEvents } from "@/lib/db";
import { rateLimited } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * Ingest. Accepts one event or an array. Every event must match the strict
 * metadata-only schema exactly; a single bad event rejects the whole batch,
 * and nothing from a rejected payload is stored or echoed back.
 */
export async function POST(req: Request) {
  if (rateLimited(req)) return Response.json({ error: "too many requests" }, { status: 429 });
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ error: "invalid json" }, { status: 400 }); }
  const list = Array.isArray(body) ? body : [body];
  if (list.length === 0 || list.length > 200) return Response.json({ error: "bad batch size" }, { status: 400 });
  const ok: ShadowEvent[] = [];
  for (const raw of list) {
    const ev = validateEvent(raw);
    if (!ev) return Response.json({ error: "event does not match schema" }, { status: 400 });
    ok.push(ev);
  }
  await insertEvents(ok);
  return Response.json({ stored: ok.length });
}
