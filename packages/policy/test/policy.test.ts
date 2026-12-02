import { describe, it, expect } from "vitest";
import { detect } from "@shadowguard/detector";
import { DEFAULT_POLICY, evaluate, parsePolicy, Redactor, validateEvent, aggregate, titleCase, type ShadowEvent } from "../src";

describe("evaluate", () => {
  it("returns null action with no findings", () => {
    expect(evaluate([], DEFAULT_POLICY).action).toBeNull();
  });
  it("takes the strictest action across categories", () => {
    const f = detect("mail a@b.co and AKIAIOSFODNN7EXAMPLE");
    expect(evaluate(f, DEFAULT_POLICY).action).toBe("block");
    const lenient = { ...DEFAULT_POLICY, actions: { personal: "warn", secret: "warn", code: "warn" } } as const;
    expect(evaluate(f, lenient as any).action).toBe("warn");
  });
  it("only marks redact-category findings for redaction", () => {
    const f = detect("mail a@b.co and AKIAIOSFODNN7EXAMPLE");
    const d = evaluate(f, { ...DEFAULT_POLICY, actions: { personal: "redact", secret: "warn", code: "warn" } });
    expect(d.toRedact.map((x) => x.subtype)).toEqual(["email"]);
  });
});

describe("parsePolicy", () => {
  it("accepts defaults and rejects junk", () => {
    expect(parsePolicy(DEFAULT_POLICY)).toEqual(DEFAULT_POLICY);
    expect(parsePolicy({})).toBeNull();
    expect(parsePolicy({ ...DEFAULT_POLICY, actions: { personal: "nuke", secret: "block", code: "warn" } })).toBeNull();
    expect(parsePolicy({ ...DEFAULT_POLICY, minGroupSize: 1 })).toBeNull();
  });
});

describe("Redactor", () => {
  it("round-trips and reuses placeholders for repeated values", () => {
    const text = "Contact jane@corp.com, cc jane@corp.com and bob@corp.com";
    const r = new Redactor();
    const out = r.redact(text, detect(text));
    expect(out.text).toBe("Contact [EMAIL_1], cc [EMAIL_1] and [EMAIL_2]");
    expect(out.text).not.toContain("jane");
    expect(r.restore("Sure, I will email [EMAIL_2] and [EMAIL_1]. [EMAIL_9] stays")).toBe(
      "Sure, I will email bob@corp.com and jane@corp.com. [EMAIL_9] stays");
  });
  it("keeps numbering across calls in one session", () => {
    const r = new Redactor();
    r.redact("a@x.io", detect("a@x.io"));
    expect(r.redact("b@x.io", detect("b@x.io")).text).toBe("[EMAIL_2]");
  });
  it("skips overlapping findings", () => {
    const text = "x";
    const r = new Redactor();
    const out = r.redact("0123456789", [
      { category: "code", subtype: "source_code", start: 0, end: 10, confidence: 1 },
      { category: "personal", subtype: "email", start: 2, end: 5, confidence: 1 },
    ]);
    expect(out.text).toBe("[CODE_1]");
    expect(text).toBe("x");
  });
  it("clear() forgets everything", () => {
    const r = new Redactor();
    r.redact("a@x.io", detect("a@x.io"));
    r.clear();
    expect(r.restore("[EMAIL_1]")).toBe("[EMAIL_1]");
    expect(r.size).toBe(0);
  });
});

const ev = (over: Partial<ShadowEvent> = {}): ShadowEvent => ({
  ts: 1_700_000_000_000, site: "chatgpt", category: "personal", subtype: "email",
  action: "redact", count: 1, userId: "a".repeat(32), ...over,
});

describe("validateEvent", () => {
  it("accepts a well-formed event", () => {
    expect(validateEvent(ev())).not.toBeNull();
  });
  it("rejects extra fields such as content", () => {
    expect(validateEvent({ ...ev(), content: "secret text" })).toBeNull();
    expect(validateEvent({ ...ev(), text: "x" })).toBeNull();
  });
  it("rejects missing fields and bad formats", () => {
    const { userId, ...rest } = ev();
    expect(validateEvent(rest)).toBeNull();
    expect(validateEvent(ev({ subtype: "jane@corp.com" }))).toBeNull();
    expect(validateEvent(ev({ site: "https://chat.openai.com/c/123" }))).toBeNull();
    expect(validateEvent(ev({ userId: "jane" }))).toBeNull();
    expect(validateEvent(ev({ action: "allow" as any }))).toBeNull();
    expect(validateEvent("nope")).toBeNull();
  });
});

describe("titleCase", () => {
  it("formats data values for display", () => {
    expect(titleCase("aws_key")).toBe("AWS Key");
    expect(titleCase("credit_card")).toBe("Credit Card");
    expect(titleCase("rare-tool")).toBe("Rare Tool");
    expect(titleCase("chatgpt")).toBe("ChatGPT");
    expect(titleCase("github_token")).toBe("GitHub Token");
    expect(titleCase("2026-11-04")).toBe("2026-11-04");
  });
});

describe("aggregate (k-anonymity)", () => {
  const many = (n: number, over: Partial<ShadowEvent> = {}) =>
    Array.from({ length: n }, (_, i) => ev({ userId: i.toString(16).padStart(32, "0"), ...over }));

  it("hides everything when fewer than k users exist", () => {
    const s = aggregate(many(3), 5);
    expect(s.totalEvents).toBeNull();
    expect(s.byDay).toEqual([]);
  });
  it("hides small buckets but shows large ones", () => {
    const events = [...many(6), ...many(2, { site: "gemini" })];
    const s = aggregate(events, 5);
    const chat = s.bySite.find((b) => b.key === "chatgpt")!;
    const gem = s.bySite.find((b) => b.key === "gemini")!;
    expect(chat).toMatchObject({ count: 6, suppressed: false });
    expect(gem).toMatchObject({ count: null, suppressed: true });
  });
  it("counts distinct users, not events, toward k", () => {
    const one = Array.from({ length: 50 }, () => ev());
    expect(aggregate([...one, ...many(5, { site: "claude" })], 5).bySite.find((b) => b.key === "chatgpt")!.suppressed).toBe(true);
  });
  it("never exposes user ids", () => {
    expect(JSON.stringify(aggregate(many(8), 5))).not.toMatch(/[a-f0-9]{32}/);
  });
});
