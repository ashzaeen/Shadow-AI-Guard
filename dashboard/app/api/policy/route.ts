import { parsePolicy } from "@shadowguard/policy";
import { loadPolicy, savePolicy } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Employees' extensions read the policy; it contains no personal data.
export async function GET() {
  return Response.json(await loadPolicy());
}

export async function PUT(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ error: "invalid json" }, { status: 400 }); }
  const p = parsePolicy(body);
  if (!p) return Response.json({ error: "invalid policy" }, { status: 400 });
  p.version = (await loadPolicy()).version + 1;
  await savePolicy(p);
  return Response.json(p);
}
