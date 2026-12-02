import { describe, it, expect } from "vitest";
import { detect, luhn } from "../src";

const sub = (t: string, o = {}) => detect(t, o).map((f) => f.subtype);

describe("personal", () => {
  it("finds emails and phones", () => {
    expect(sub("mail jane.doe@example.com or call (555) 123-4567")).toEqual(["email", "phone"]);
  });
  it("finds SSN-style numbers, rejects invalid ranges", () => {
    expect(sub("ssn 123-45-6789")).toContain("ssn");
    expect(sub("id 000-12-3456")).not.toContain("ssn");
    expect(sub("id 666-12-3456")).not.toContain("ssn");
  });
  it("validates credit cards with Luhn", () => {
    expect(luhn("4111111111111111")).toBe(true);
    expect(sub("card 4111 1111 1111 1111")).toContain("credit_card");
    expect(sub("card 4111 1111 1111 1112")).not.toContain("credit_card");
  });
  it("finds international phone numbers", () => {
    expect(sub("call +44 20 7946 0958")).toContain("phone");
    expect(sub("growth was +12 percent")).toEqual([]);
  });
  it("ignores plain text", () => {
    expect(detect("Please summarize this meeting about quarterly goals.")).toEqual([]);
  });
});

describe("secrets", () => {
  it("finds known key formats", () => {
    expect(sub("AKIAIOSFODNN7EXAMPLE")).toContain("aws_key");
    expect(sub("ghp_" + "a1B2".repeat(9))).toContain("github_token");
    expect(sub("sk-ant-" + "abcDEF123_".repeat(3))).toContain("anthropic_key");
  });
  it("finds private key blocks", () => {
    const pem = "-----BEGIN RSA PRIVATE KEY-----\nMIIEow\nabc\n-----END RSA PRIVATE KEY-----";
    const f = detect(pem);
    expect(f[0].subtype).toBe("private_key");
    expect(f[0].end).toBe(pem.length);
  });
  it("finds credential assignments", () => {
    expect(sub('password = "hunter2hunter2"')).toContain("credential_assignment");
    expect(sub("password: hunter2")).toContain("credential_assignment");
  });
  it("finds high-entropy strings but not UUIDs, hashes or words", () => {
    expect(sub("token Xk9fQ2mZ7pLw3RtY8vNb1cHd")).toContain("high_entropy");
    expect(sub("id 123e4567-e89b-12d3-a456-426614174000")).toEqual([]);
    expect(sub("sha 0123456789abcdef0123456789abcdef")).not.toContain("high_entropy");
    expect(sub("internationalizationConfigurationManager")).toEqual([]);
  });
});

describe("code", () => {
  const snippet = [
    'import { db } from "./db";',
    "",
    "export async function getUser(id: string) {",
    '  const row = await db.query("select * from users where id = $1", [id]);',
    "  if (!row) { return null; }",
    "  return row;",
    "}",
  ].join("\n");
  it("detects source code by heuristics", () => {
    expect(sub(snippet)).toContain("source_code");
  });
  it("does not flag prose", () => {
    const prose = "Hello team,\nThanks for the update.\nLet's meet on Tuesday.\nPlease send notes after.\nBest,\nSam";
    expect(sub(prose)).toEqual([]);
  });
  it("detects company markers case-insensitively", () => {
    const f = detect("this is from Project-Falcon internals", { markers: ["project-falcon"] });
    expect(f[0]).toMatchObject({ subtype: "marker", start: 13, end: 27 });
  });
});

describe("misc", () => {
  it("returns offsets only, no matched text", () => {
    const f = detect("a@b.co")[0];
    expect(Object.keys(f).sort()).toEqual(["category", "confidence", "end", "start", "subtype"]);
  });
  it("handles large input quickly", () => {
    const big = "lorem ipsum dolor sit amet ".repeat(40000);
    const t = performance.now();
    detect(big);
    expect(performance.now() - t).toBeLessThan(1500);
  });
});
