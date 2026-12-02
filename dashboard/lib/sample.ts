import { aggregate, type ShadowEvent } from "@shadowguard/policy";

/** A deterministic week of SYNTHETIC events for the sample admin console. Never touches the database. */
function rng(seed: number) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function sampleStats(k = 5) {
  const r = rng(20261202);
  const users = Array.from({ length: 16 }, (_, i) => `sample-${i}`);
  const sites: Array<[string, number]> = [["chatgpt", 0.55], ["claude", 0.3], ["gemini", 0.15]];
  const kinds: Array<[string, string, string, number]> = [
    ["personal", "email", "redact", 0.3], ["personal", "phone", "redact", 0.1], ["personal", "credit_card", "redact", 0.05],
    ["secret", "aws_key", "block", 0.07], ["secret", "high_entropy", "block", 0.08], ["secret", "credential_assignment", "block", 0.07],
    ["code", "source_code", "warn", 0.23], ["code", "marker", "warn", 0.1],
  ];
  const pick = <T extends unknown[]>(list: T[]): T => { let x = r(), s = 0; for (const it of list) { s += it.at(-1) as number; if (x <= s) return it; } return list[list.length - 1]; };
  const now = Date.now();
  const events: ShadowEvent[] = [];
  for (let i = 0; i < 360; i++) {
    const [category, subtype, action] = pick(kinds) as unknown as [string, string, string];
    events.push({ ts: now - Math.floor(r() * 28 * 86_400_000), site: pick(sites)[0] as string, category, subtype, action, count: 1 + Math.floor(r() * 3), userId: users[Math.floor(r() * users.length)] } as ShadowEvent);
  }
  for (const u of users.slice(0, 2)) events.push({ ts: now - 86_400_000, site: "rare-tool", category: "secret", subtype: "jwt", action: "block", count: 1, userId: u } as ShadowEvent);
  return aggregate(events, k);
}
