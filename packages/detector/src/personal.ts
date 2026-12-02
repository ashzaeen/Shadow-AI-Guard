import type { Finding } from "./types";

export function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g;
const PHONE = /(?<![\w.])(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}(?![\w])/g;
const PHONE_INTL = /(?<![\w.])\+\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,4}(?![\w])/g;
const SSN = /(?<![\d-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\d-])/g;
const CARD = /(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g;

function scan(text: string, re: RegExp, subtype: string, confidence: number,
              accept?: (m: string) => boolean): Finding[] {
  const out: Finding[] = [];
  for (const m of text.matchAll(re)) {
    if (accept && !accept(m[0])) continue;
    out.push({ category: "personal", subtype, start: m.index!, end: m.index! + m[0].length, confidence });
  }
  return out;
}

export function detectPersonal(text: string): Finding[] {
  const cards = scan(text, CARD, "credit_card", 0.95, (m) => {
    const d = m.replace(/[ -]/g, "");
    return d.length >= 13 && d.length <= 19 && luhn(d);
  });
  return [
    ...scan(text, EMAIL, "email", 0.95),
    ...scan(text, PHONE, "phone", 0.8),
    ...scan(text, PHONE_INTL, "phone", 0.75, (m) => m.replace(/\D/g, "").length >= 9),
    ...scan(text, SSN, "ssn", 0.85),
    ...cards,
  ];
}
