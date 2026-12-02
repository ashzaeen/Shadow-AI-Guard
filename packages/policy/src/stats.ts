import type { ShadowEvent } from "./event";

export interface Bucket {
  key: string;
  /** null when hidden because fewer than k distinct users contributed. */
  count: number | null;
  suppressed: boolean;
}

export interface Stats {
  k: number;
  totalEvents: number | null;
  distinctUsers: number | null;
  byDay: Bucket[];
  bySite: Bucket[];
  byCategory: Bucket[];
  bySubtype: Bucket[];
  byAction: Bucket[];
}

const DAY = 86_400_000;

function group(events: ShadowEvent[], keyOf: (e: ShadowEvent) => string, k: number): Bucket[] {
  const m = new Map<string, { n: number; users: Set<string> }>();
  for (const e of events) {
    const key = keyOf(e);
    const g = m.get(key) ?? { n: 0, users: new Set<string>() };
    g.n += e.count;
    g.users.add(e.userId);
    m.set(key, g);
  }
  return [...m.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([key, g]) =>
      g.users.size >= k
        ? { key, count: g.n, suppressed: false }
        : { key, count: null, suppressed: true });
}

/**
 * Aggregates events into breakdowns. Any bucket reached by fewer than k distinct
 * users is hidden, so an individual cannot be singled out. Per-user data is never returned.
 */
export function aggregate(events: ShadowEvent[], k: number): Stats {
  const users = new Set(events.map((e) => e.userId));
  const enough = users.size >= k;
  const empty: Bucket[] = [];
  if (!enough) {
    return { k, totalEvents: null, distinctUsers: null, byDay: empty, bySite: empty, byCategory: empty, bySubtype: empty, byAction: empty };
  }
  return {
    k,
    totalEvents: events.reduce((s, e) => s + e.count, 0),
    distinctUsers: users.size,
    byDay: group(events, (e) => new Date(Math.floor(e.ts / DAY) * DAY).toISOString().slice(0, 10), k),
    bySite: group(events, (e) => e.site, k),
    byCategory: group(events, (e) => e.category, k),
    bySubtype: group(events, (e) => e.subtype, k),
    byAction: group(events, (e) => e.action, k),
  };
}
