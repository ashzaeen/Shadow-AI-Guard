import type { Category, Finding } from "@shadowguard/detector";

export type Action = "warn" | "redact" | "block";
export const ACTIONS: Action[] = ["warn", "redact", "block"];
export const CATEGORIES: Category[] = ["personal", "secret", "code"];

export interface Policy {
  version: number;
  actions: Record<Category, Action>;
  /** Company-defined markers that flag proprietary code/documents. */
  markers: string[];
  /** Dashboard breakdowns with fewer distinct users than this are hidden. */
  minGroupSize: number;
}

export const DEFAULT_POLICY: Policy = {
  version: 1,
  actions: { personal: "redact", secret: "block", code: "warn" },
  markers: [],
  minGroupSize: 5,
};

const SEVERITY: Record<Action, number> = { warn: 1, redact: 2, block: 3 };

export interface Decision {
  /** Strictest action across all findings, or null when nothing was found. */
  action: Action | null;
  findings: Finding[];
  /** Findings that should be rewritten when action === "redact". */
  toRedact: Finding[];
}

export function evaluate(findings: Finding[], policy: Policy): Decision {
  let action: Action | null = null;
  for (const f of findings) {
    const a = policy.actions[f.category];
    if (!action || SEVERITY[a] > SEVERITY[action]) action = a;
  }
  const toRedact = findings.filter((f) => policy.actions[f.category] === "redact");
  return { action, findings, toRedact };
}

/** Returns a clean Policy or null if the input is malformed. */
export function parsePolicy(x: unknown): Policy | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, any>;
  const actions = o.actions;
  if (!actions || typeof actions !== "object") return null;
  const out: Policy = { ...DEFAULT_POLICY, actions: { ...DEFAULT_POLICY.actions }, markers: [] };
  for (const c of CATEGORIES) {
    if (!ACTIONS.includes(actions[c])) return null;
    out.actions[c] = actions[c];
  }
  if (!Array.isArray(o.markers) || o.markers.length > 200) return null;
  for (const m of o.markers) {
    if (typeof m !== "string" || m.length > 100) return null;
    if (m.trim()) out.markers.push(m.trim());
  }
  const k = o.minGroupSize;
  if (!Number.isInteger(k) || k < 2 || k > 1000) return null;
  out.minGroupSize = k;
  out.version = Number.isInteger(o.version) ? o.version : 1;
  return out;
}
