import { aggregate } from "@shadowguard/policy";
import { eventsSince, loadPolicy } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Aggregates only. Buckets with fewer than k distinct users are suppressed; no per-user rows exist in the response. */
export async function GET(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get("days")) || 30, 1), 365);
  const events = await eventsSince(Date.now() - days * 86_400_000);
  return Response.json(aggregate(events, (await loadPolicy()).minGroupSize));
}
