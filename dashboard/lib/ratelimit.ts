/**
 * Best-effort per-IP limiter for the public intake endpoint. On serverless each instance keeps its own
 * counters, so this blunts floods but is not a guarantee; for a real deployment add Vercel Firewall rate-limit rules.
 */
const hits = new Map<string, { n: number; reset: number }>();

export function rateLimited(req: Request, max = 60, windowMs = 60_000): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + windowMs }); return false; }
  h.n += 1;
  return h.n > max;
}
