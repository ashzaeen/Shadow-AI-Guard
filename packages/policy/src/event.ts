import type { Category } from "@shadowguard/detector";
import { ACTIONS, CATEGORIES, type Action } from "./policy";

/**
 * The ONLY thing that ever leaves the employee's machine.
 * There is deliberately no field for content, URLs, page titles, or names.
 */
export interface ShadowEvent {
  ts: number;          // epoch ms
  site: string;        // e.g. "chatgpt", "claude", "gemini", "sandbox"
  category: Category;
  subtype: string;     // e.g. "email"
  action: Action;
  count: number;       // number of findings of this subtype in the submission
  userId: string;      // random per-install pseudonym (32 hex chars), not an identity
}

const KEYS = ["ts", "site", "category", "subtype", "action", "count", "userId"] as const;

/** Strict validation: exact keys, tight formats. Anything else is rejected, so content cannot be smuggled in. */
export function validateEvent(x: unknown): ShadowEvent | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const keys = Object.keys(o);
  if (keys.length !== KEYS.length || !KEYS.every((k) => k in o)) return null;
  if (!Number.isInteger(o.ts) || (o.ts as number) < 0 || (o.ts as number) > Date.now() + 86_400_000) return null;
  if (typeof o.site !== "string" || !/^[a-z0-9_-]{1,24}$/.test(o.site)) return null;
  if (!CATEGORIES.includes(o.category as Category)) return null;
  if (typeof o.subtype !== "string" || !/^[a-z0-9_]{1,32}$/.test(o.subtype)) return null;
  if (!ACTIONS.includes(o.action as Action)) return null;
  if (!Number.isInteger(o.count) || (o.count as number) < 1 || (o.count as number) > 10_000) return null;
  if (typeof o.userId !== "string" || !/^[a-f0-9]{32}$/.test(o.userId)) return null;
  return o as unknown as ShadowEvent;
}
