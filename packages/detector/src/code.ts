import type { Finding } from "./types";

const KEYWORDS = /\b(?:SELECT|FROM|WHERE|JOIN|INSERT|UPDATE|DELETE|GROUP BY|ORDER BY|function|const|let|var|class|def|import|from|return|public|private|static|void|int|struct|interface|async|await|if|else|for|while|try|catch|#include|package|fn|impl)\b/g;

/** Score 0..1 that a block of text is source code. Exported for tests/eval. */
export function codeScore(block: string): number {
  const lines = block.split("\n").filter((l) => l.trim());
  if (lines.length < 3) return 0;
  let score = 0;
  const kw = (block.match(KEYWORDS) ?? []).length;
  score += Math.min(kw / lines.length, 1) * 0.35;
  const syntax = lines.filter((l) => /[{};]\s*$|=>|\)\s*{|^\s*(?:import|from|#include|def|class)\b|^\s*(?:SELECT|FROM|WHERE|JOIN|INSERT INTO|UPDATE|GROUP BY|ORDER BY)\b|\w+\(.*\)\s*[:{;]?$/.test(l)).length;
  score += (syntax / lines.length) * 0.4;
  const indented = lines.filter((l) => /^(?:\s{2,}|\t)\S/.test(l)).length;
  score += (indented / lines.length) * 0.15;
  if (/```/.test(block)) score += 0.1;
  const symbols = (block.match(/[{}()[\];=<>]/g) ?? []).length;
  score += Math.min(symbols / block.length / 0.08, 1) * 0.1;
  return Math.min(score, 1);
}

export function detectCode(text: string, markers: string[] = []): Finding[] {
  const out: Finding[] = [];
  const lower = text.toLowerCase();
  for (const mk of markers) {
    const needle = mk.trim().toLowerCase();
    if (!needle) continue;
    let i = lower.indexOf(needle);
    while (i !== -1) {
      out.push({ category: "code", subtype: "marker", start: i, end: i + needle.length, confidence: 0.95 });
      i = lower.indexOf(needle, i + needle.length);
    }
  }
  // Score each run of non-blank lines (blank-line-separated blocks).
  const re = /[^\n]+(?:\n[^\n]+)*/g;
  for (const m of text.matchAll(re)) {
    const block = m[0];
    if (block.split("\n").filter((l) => l.trim()).length < 4) continue;
    const s = codeScore(block);
    if (s >= 0.5)
      out.push({ category: "code", subtype: "source_code", start: m.index!, end: m.index! + block.length, confidence: Math.min(s, 0.9) });
  }
  return out;
}
