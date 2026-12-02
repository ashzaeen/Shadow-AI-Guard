import type { Finding } from "./types";

const KNOWN: Array<[string, RegExp]> = [
  ["aws_key", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ["github_token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g],
  ["anthropic_key", /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g],
  ["openai_key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/g],
  ["google_api_key", /\bAIza[0-9A-Za-z_-]{35}\b/g],
  ["slack_token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g],
  ["stripe_key", /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}\b/g],
  ["jwt", /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g],
];
const PEM = /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g;
// key=value style assignments of secrets
const ASSIGN = /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\b\s*[:=]\s*["']?([^\s"']{6,})["']?/gi;
const CANDIDATE = /[A-Za-z0-9+/_=-]{20,}/g;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_HASH_LEN = new Set([32, 40, 64]);

export function entropy(s: string): number {
  const freq = new Map<string, number>();
  for (const c of s) freq.set(c, (freq.get(c) ?? 0) + 1);
  let h = 0;
  for (const n of freq.values()) { const p = n / s.length; h -= p * Math.log2(p); }
  return h;
}

function overlaps(a: Finding[], s: number, e: number) {
  return a.some((f) => s < f.end && e > f.start);
}

export function detectSecrets(text: string): Finding[] {
  const out: Finding[] = [];
  for (const m of text.matchAll(PEM))
    out.push({ category: "secret", subtype: "private_key", start: m.index!, end: m.index! + m[0].length, confidence: 0.99 });
  for (const [subtype, re] of KNOWN)
    for (const m of text.matchAll(re))
      if (!overlaps(out, m.index!, m.index! + m[0].length))
        out.push({ category: "secret", subtype, start: m.index!, end: m.index! + m[0].length, confidence: 0.95 });
  for (const m of text.matchAll(ASSIGN)) {
    const v = m[1];
    const start = m.index! + m[0].indexOf(v);
    if (!overlaps(out, start, start + v.length))
      out.push({ category: "secret", subtype: "credential_assignment", start, end: start + v.length, confidence: 0.8 });
  }
  for (const m of text.matchAll(CANDIDATE)) {
    const s = m[0], start = m.index!, end = start + s.length;
    if (overlaps(out, start, end) || UUID.test(s)) continue;
    if (/^[0-9a-f]+$/i.test(s) && HEX_HASH_LEN.has(s.length)) continue; // likely a checksum
    if (/^[A-Za-z]+$/.test(s)) continue; // plain words / camelCase identifiers
    // Slugs and URL paths (e.g. "blog/2024/how-to-build-things") are words and numbers split by separators.
    const parts = s.split(/[-_/]/);
    if (parts.length >= 3 && parts.every((p) => /^[a-z]+$|^\d+$/.test(p))) continue;
    const classes = [/[a-z]/, /[A-Z]/, /\d/].filter((r) => r.test(s)).length;
    if (classes >= 2 && entropy(s) >= 4.0)
      out.push({ category: "secret", subtype: "high_entropy", start, end, confidence: 0.6 });
  }
  return out;
}
