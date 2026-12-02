// Seeds SYNTHETIC events through the real ingest API. Start the dashboard first (npm run dev).
const base = process.env.BASE_URL ?? "http://localhost:3000";
const hex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const users = Array.from({ length: 14 }, () => hex(32));
const sites = [["chatgpt", 0.55], ["claude", 0.3], ["gemini", 0.1], ["sandbox", 0.05]];
const kinds = [
  ["personal", "email", "redact", 0.3], ["personal", "phone", "redact", 0.1], ["personal", "credit_card", "redact", 0.04],
  ["secret", "aws_key", "block", 0.06], ["secret", "high_entropy", "block", 0.08], ["secret", "credential_assignment", "block", 0.07],
  ["code", "source_code", "warn", 0.25], ["code", "marker", "warn", 0.1],
];
const pick = (list) => { let r = Math.random(), s = 0; for (const it of list) { s += it.at(-1); if (r <= s) return it; } return list.at(-1); };
const now = Date.now();
const events = [];
for (let i = 0; i < 400; i++) {
  const [cat, sub, action] = pick(kinds);
  events.push({
    ts: now - Math.floor(Math.random() * 28 * 86_400_000),
    site: pick(sites)[0], category: cat, subtype: sub, action,
    count: 1 + Math.floor(Math.random() * 3),
    userId: users[Math.floor(Math.random() * users.length)],
  });
}
// A rare tool used by only two people, to demonstrate small-group suppression.
for (const u of users.slice(0, 2)) events.push({ ts: now - 86_400_000, site: "rare-tool", category: "secret", subtype: "jwt", action: "block", count: 1, userId: u });
for (let i = 0; i < events.length; i += 100) {
  const res = await fetch(base + "/api/events", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(events.slice(i, i + 100)) });
  if (!res.ok) throw new Error("seed failed: " + res.status + " " + (await res.text()));
}
console.log(`Seeded ${events.length} synthetic events from ${users.length} fake users.`);
