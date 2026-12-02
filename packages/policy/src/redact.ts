import type { Finding } from "@shadowguard/detector";

const LABELS: Record<string, string> = {
  email: "EMAIL", phone: "PHONE", ssn: "SSN", credit_card: "CARD",
  private_key: "PRIVATE_KEY", aws_key: "AWS_KEY", github_token: "GITHUB_TOKEN",
  anthropic_key: "API_KEY", openai_key: "API_KEY", google_api_key: "API_KEY",
  slack_token: "TOKEN", stripe_key: "API_KEY", jwt: "JWT",
  credential_assignment: "CREDENTIAL", high_entropy: "SECRET",
  source_code: "CODE", marker: "INTERNAL",
};

function labelFor(f: Finding): string {
  return LABELS[f.subtype] ?? f.category.toUpperCase();
}

const PLACEHOLDER = /\[[A-Z_]+_\d+\]/g;

/**
 * Replaces sensitive values with placeholders like [EMAIL_1] and remembers the
 * mapping IN MEMORY ONLY, so replies from the AI can be restored locally.
 * Never serialise or log `map`.
 */
export class Redactor {
  private byPlaceholder = new Map<string, string>();
  private byValue = new Map<string, string>();
  private counters = new Map<string, number>();

  get size() { return this.byPlaceholder.size; }

  redact(text: string, findings: Finding[]): { text: string; replaced: number } {
    const sorted = [...findings].sort((a, b) => a.start - b.start || b.end - a.end);
    let out = "";
    let pos = 0;
    let replaced = 0;
    for (const f of sorted) {
      if (f.start < pos) continue; // overlaps something already redacted
      const value = text.slice(f.start, f.end);
      const key = f.subtype + "\u0000" + value;
      let ph = this.byValue.get(key);
      if (!ph) {
        const label = labelFor(f);
        const n = (this.counters.get(label) ?? 0) + 1;
        this.counters.set(label, n);
        ph = `[${label}_${n}]`;
        this.byValue.set(key, ph);
        this.byPlaceholder.set(ph, value);
      }
      out += text.slice(pos, f.start) + ph;
      pos = f.end;
      replaced++;
    }
    return { text: out + text.slice(pos), replaced };
  }

  /** Puts original values back into text (e.g. the AI's reply). Unknown placeholders are left alone. */
  restore(text: string): string {
    if (!this.byPlaceholder.size) return text;
    return text.replace(PLACEHOLDER, (p) => this.byPlaceholder.get(p) ?? p);
  }

  clear() {
    this.byPlaceholder.clear();
    this.byValue.clear();
    this.counters.clear();
  }
}
