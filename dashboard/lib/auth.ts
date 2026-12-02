/**
 * Admin check. If ADMIN_TOKEN is set, admin routes require header `x-admin-token`.
 * If it is unset (local demo), admin routes are open. Set it for any real deployment.
 */
export function isAdmin(req: Request): boolean {
  const t = process.env.ADMIN_TOKEN;
  if (!t) return true;
  return req.headers.get("x-admin-token") === t;
}

export const unauthorized = () => Response.json({ error: "unauthorized" }, { status: 401 });
