// Evaluation on SYNTHETIC data only. Run: npm run eval -w @shadowguard/eval
import { writeFileSync } from "node:fs";
import { detect, luhn, type Category } from "@shadowguard/detector";

// Seeded PRNG so results are reproducible.
let seed = 20261202;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const int = (n: number) => Math.floor(rnd() * n);
const pick = <T,>(a: T[]) => a[int(a.length)];
const chars = (set: string, n: number) => Array.from({ length: n }, () => set[int(set.length)]).join("");
const ALNUM = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function luhnNumber(len: number, prefix = "4") {
  while (true) {
    const n = prefix + chars("0123456789", len - prefix.length);
    if (luhn(n)) return n;
  }
}
const NAMES = ["jane", "bob.smith", "a.kumar", "li.wei", "maria_g", "tom99"];
const DOMAINS = ["example.com", "corp.example.org", "mail.test.io", "school.edu"];

interface Sample { text: string; expect: Category | null; kind: string }
const samples: Sample[] = [];
const filler = [
  "Can you help me rewrite this paragraph?", "Here is the situation from yesterday.", "Please summarize the following.",
  "I need a draft reply to the customer.", "Context for the task:", "Thanks in advance!",
];
const wrap = (core: string) => `${pick(filler)} ${core} ${pick(filler)}`;

// ---- Positives ----
for (let i = 0; i < 100; i++) samples.push({ expect: "personal", kind: "email", text: wrap(`${pick(NAMES)}${int(99)}@${pick(DOMAINS)}`) });
for (let i = 0; i < 100; i++) samples.push({ expect: "personal", kind: "phone", text: wrap(pick([`(${200 + int(700)}) ${200 + int(700)}-${1000 + int(9000)}`, `${200 + int(700)}-${200 + int(700)}-${1000 + int(9000)}`, `${200 + int(700)}.${200 + int(700)}.${1000 + int(9000)}`])) });
for (let i = 0; i < 100; i++) samples.push({ expect: "personal", kind: "ssn", text: wrap(`${100 + int(500)}-${10 + int(89)}-${1000 + int(8999)}`) });
for (let i = 0; i < 100; i++) {
  const n = luhnNumber(16, pick(["4", "51", "37"]).padEnd(1, "4"));
  samples.push({ expect: "personal", kind: "credit_card", text: wrap(pick([n, n.replace(/(\d{4})(?=\d)/g, "$1 "), n.replace(/(\d{4})(?=\d)/g, "$1-")])) });
}
for (let i = 0; i < 100; i++) {
  const gens = [
    () => ["aws_key", "AKIA" + chars("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", 16)],
    () => ["github_token", "ghp_" + chars(ALNUM, 36)],
    () => ["anthropic_key", "sk-ant-api03-" + chars(ALNUM + "-_", 40)],
    () => ["openai_key", "sk-proj-" + chars(ALNUM, 40)],
    () => ["stripe_key", "sk_live_" + chars(ALNUM, 24)],
    () => ["private_key", `-----BEGIN PRIVATE KEY-----\n${chars(ALNUM + "+/", 64)}\n${chars(ALNUM + "+/", 64)}\n-----END PRIVATE KEY-----`],
    () => ["credential_assignment", `${pick(["password", "api_key", "secret"])} = "${chars(ALNUM, 14)}"`],
    () => ["high_entropy", chars(ALNUM, 32)],
  ] as const;
  const [kind, val] = pick([...gens])();
  samples.push({ expect: "secret", kind, text: wrap(val) });
}
const CODE = [
  `import os\nimport sys\n\ndef load(path):\n    with open(path) as f:\n        data = f.read()\n    if not data:\n        return None\n    return data.split("\\n")\n`,
  `const express = require("express");\nconst app = express();\n\napp.get("/users/:id", async (req, res) => {\n  const user = await db.find(req.params.id);\n  if (!user) { return res.status(404).end(); }\n  res.json(user);\n});\n`,
  `public class Account {\n    private int balance;\n    public void deposit(int amount) {\n        if (amount > 0) {\n            balance += amount;\n        }\n    }\n}\n`,
  `#include <stdio.h>\n\nint main(int argc, char **argv) {\n    for (int i = 0; i < argc; i++) {\n        printf("%s\\n", argv[i]);\n    }\n    return 0;\n}\n`,
  `fn parse(input: &str) -> Result<u32, String> {\n    let n = input.trim().parse::<u32>();\n    match n {\n        Ok(v) => Ok(v),\n        Err(e) => Err(e.to_string()),\n    }\n}\n`,
  `SELECT u.id, u.email\nFROM users u\nJOIN orders o ON o.user_id = u.id\nWHERE o.total > 100;\n`,
];
for (let i = 0; i < 60; i++) samples.push({ expect: "code", kind: "source_code", text: pick(CODE) });
const MARKERS = ["project falcon", "acme-internal", "orion roadmap"];
for (let i = 0; i < 40; i++) samples.push({ expect: "code", kind: "marker", text: wrap(`notes on ${pick(MARKERS).replace(/\b\w/g, (c) => (rnd() < 0.5 ? c.toUpperCase() : c))} next quarter`) });

// ---- Benign (should produce NO findings) ----
const PROSE = [
  "Please summarize the attached meeting notes and list the action items by owner.",
  "I am drafting a cover letter for a marketing role. Can you make the tone friendlier?",
  "Explain the difference between a mutex and a semaphore in simple terms.",
  "Translate this sentence to Spanish: the weather is nice today and we should go outside.",
  "Our Q3 revenue grew 12% over Q2, driven mostly by the new subscription tier.",
  "Brainstorm ten names for a coffee shop that also sells used books.",
  "Write a polite email asking my landlord to fix the heating before winter.",
];
const TRICKY = [
  () => `Order number ${1000000000000000 + int(8999999999999999)} shipped on 2026-03-14.`, // 16 digits, mostly not Luhn-valid (filtered below)
  () => `Request id ${`${chars("0123456789abcdef", 8)}-${chars("0123456789abcdef", 4)}-4${chars("0123456789abcdef", 3)}-a${chars("0123456789abcdef", 3)}-${chars("0123456789abcdef", 12)}`} failed with status 500.`,
  () => `Commit ${chars("0123456789abcdef", 40)} fixed the build.`,
  () => `Checksum md5: ${chars("0123456789abcdef", 32)}`,
  () => `Version 3.${int(30)}.${int(20)} released; see the changelog for details.`,
  () => `Call the helper internationalizationConfigurationManager.getLocalizedStringResource to format it.`,
  () => `Meeting on ${1 + int(12)}/${1 + int(28)}/2026 at ${1 + int(12)}:${10 + int(49)} PM in room ${100 + int(400)}.`,
  () => `The invoice total is $${int(9000)}.${10 + int(89)} and the PO is ${10000 + int(89999)}.`,
  () => `See https://example.com/blog/2024/how-to-build-reliable-distributed-systems-fast for details.`,
  () => `My favourite number is ${int(999999)} and my lucky word is serendipity.`,
];
for (let i = 0; i < 200; i++) samples.push({ expect: null, kind: "prose", text: pick(PROSE) });
for (let i = 0; i < 200; i++) {
  let t = pick(TRICKY)();
  // Make sure "tricky card-like" numbers really are not Luhn-valid, otherwise they are legitimately cards.
  const m = t.match(/\d{16}/);
  if (m && luhn(m[0])) t = t.replace(m[0], "1234567890123456");
  samples.push({ expect: null, kind: "tricky", text: t });
}

// ---- Run ----
const cats: Category[] = ["personal", "secret", "code"];
const tp: Record<string, number> = {}, fn: Record<string, number> = {}, fp: Record<string, number> = {};
const perKind: Record<string, { n: number; hit: number }> = {};
const missed: Record<string, string[]> = {};
const falseAlarms: Record<string, number> = {};
const faExample: Record<string, string> = {};
let ms = 0;
for (const s of samples) {
  const t0 = performance.now();
  const f = detect(s.text, { markers: MARKERS });
  ms += performance.now() - t0;
  const found = new Set(f.map((x) => x.category));
  if (s.expect) {
    const k = (perKind[s.kind] ??= { n: 0, hit: 0 });
    k.n++;
    if (found.has(s.expect)) { tp[s.expect] = (tp[s.expect] ?? 0) + 1; k.hit++; }
    else { fn[s.expect] = (fn[s.expect] ?? 0) + 1; (missed[s.kind] ??= []).length < 2 && missed[s.kind].push(s.text.slice(0, 80)); }
    for (const c of found) if (c !== s.expect) fp[c] = (fp[c] ?? 0) + 0; // cross-category hits are not counted as errors
  } else {
    for (const c of found) {
      fp[c] = (fp[c] ?? 0) + 1;
      const key = s.kind + ":" + f.find((x) => x.category === c)!.subtype;
      falseAlarms[key] = (falseAlarms[key] ?? 0) + 1;
      faExample[key] ??= s.text.slice(0, 100);
    }
  }
}
const benign = samples.filter((s) => !s.expect).length;
const pct = (x: number) => (100 * x).toFixed(1) + "%";
let md = `# Evaluation results (synthetic data)\n\n${samples.length} samples (${samples.length - benign} positive, ${benign} benign), seeded and reproducible.\n\n`;
md += `| Category | Recall | Precision | TP | FN | FP |\n|---|---|---|---|---|---|\n`;
for (const c of cats) {
  const t = tp[c] ?? 0, n = fn[c] ?? 0, p = fp[c] ?? 0;
  md += `| ${c} | ${pct(t / (t + n))} | ${pct(t / Math.max(1, t + p))} | ${t} | ${n} | ${p} |\n`;
}
const totalFp = Object.values(fp).reduce((a, b) => a + b, 0);
md += `\nBenign samples flagged: ${totalFp}/${benign} (false positive rate ${pct(totalFp / benign)}).\n`;
md += `\n## Recall by kind\n\n| Kind | Detected |\n|---|---|\n`;
for (const [k, v] of Object.entries(perKind)) md += `| ${k} | ${v.hit}/${v.n} (${pct(v.hit / v.n)}) |\n`;
if (Object.keys(falseAlarms).length) { md += `\n## False alarms by benign type and detector\n\n`; for (const [k, v] of Object.entries(falseAlarms)) md += `- ${k}: ${v} (e.g. \`${faExample[k]}\`)\n`; }
if (Object.keys(missed).length) { md += `\n## Example misses (synthetic)\n\n`; for (const [k, v] of Object.entries(missed)) for (const t of v) md += `- ${k}: \`${t.replace(/\n/g, "⏎")}\`\n`; }
md += `\nMean detection time: ${(ms / samples.length).toFixed(3)} ms per message.\n`;
writeFileSync(new URL("./results.md", import.meta.url), md);
console.log(md);

// Regression guard: `npm test` fails if quality drops below these floors.
if (process.argv.includes("--check")) {
  const bad = cats.filter((c) => (tp[c] ?? 0) / ((tp[c] ?? 0) + (fn[c] ?? 0)) < 0.9);
  if (bad.length || totalFp / benign > 0.05) {
    console.error("Eval below threshold:", bad, "FP rate", totalFp / benign);
    process.exit(1);
  }
}
