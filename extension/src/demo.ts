/**
 * Built-in guard for the hosted test sandbox, so the demo works for visitors who have not installed the extension.
 * It is the same guard code and policy as the extension, running inside the page. If the extension is active,
 * this does nothing. Rules are re-read from the dashboard every few seconds, so changes show up in the demo right away.
 */
import { DEFAULT_POLICY, parsePolicy, titleCase, type Policy } from "@shadowguard/policy";
import { sandbox } from "./adapters";
import { installGuard, type ReportItem } from "./guard";

function sessionId(): string {
  try {
    const have = sessionStorage.getItem("sg-demo-user");
    if (have) return have;
  } catch { /* storage blocked */ }
  const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  try { sessionStorage.setItem("sg-demo-user", id); } catch { /* ignore */ }
  return id;
}

function start() {
  const status = document.getElementById("guard-status");
  const say = (t: string) => { if (status) status.textContent = t; };
  if (document.documentElement.dataset.shadowguardExtension) {
    say("Shadow AI Guard Extension Is Active on This Page. Rules come from the dashboard.");
    return;
  }

  let policy: Policy = DEFAULT_POLICY;
  // Rules saved from the sample console live in this browser only; they never touch the company policy.
  const local = (): Policy | null => {
    try { const raw = localStorage.getItem("sg-sample-policy"); return raw ? parsePolicy(JSON.parse(raw)) : null; } catch { return null; }
  };
  let usingLocal = false;
  const describe = () => {
    const a = policy.actions;
    const markers = policy.markers.length ? `, ${policy.markers.length} Company Marker${policy.markers.length === 1 ? "" : "s"}` : "";
    say(`Demo Guard Active (No Extension Needed). Current Rules: Personal Data: ${titleCase(a.personal)}, Secrets: ${titleCase(a.secret)}, Source Code: ${titleCase(a.code)}${markers}.${usingLocal ? " (Your Sample Rules, This Browser Only)" : ""}`);
  };
  const refresh = async () => {
    const mine = local();
    if (mine) { policy = mine; usingLocal = true; describe(); return; }
    usingLocal = false;
    try {
      const res = await fetch("/api/policy", { cache: "no-store" });
      const p = res.ok ? parsePolicy(await res.json()) : null;
      if (p) { policy = p; describe(); }
    } catch { /* keep the last known rules */ }
  };
  describe();
  void refresh();
  setInterval(refresh, 5_000);
  document.getElementById("prompt")?.addEventListener("focus", () => void refresh());

  installGuard({
    doc: document,
    adapter: sandbox,
    getPolicy: () => policy,
    // Metadata only, same strict shape the extension sends.
    report: (items: ReportItem[]) => {
      const userId = sessionId();
      const events = items.map((it) => ({ ts: Date.now(), site: "sandbox", category: it.category, subtype: it.subtype, action: it.action, count: it.count, userId }));
      if (events.length) void fetch("/api/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(events) }).catch(() => {});
    },
  });
}

// Give the extension (if installed) time to announce itself first.
if (document.readyState === "complete") setTimeout(start, 1200);
else window.addEventListener("load", () => setTimeout(start, 1200));
