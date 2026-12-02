import type { DetectOptions, Finding } from "./types";
import { detectPersonal } from "./personal";
import { detectSecrets } from "./secrets";
import { detectCode } from "./code";

export * from "./types";
export { luhn } from "./personal";
export { entropy } from "./secrets";
export { codeScore } from "./code";

/** Runs all detectors locally. Findings carry offsets only; callers decide what to do with the text. */
export function detect(text: string, opts: DetectOptions = {}): Finding[] {
  const min = opts.minConfidence ?? 0.5;
  return [...detectPersonal(text), ...detectSecrets(text), ...detectCode(text, opts.markers)]
    .filter((f) => f.confidence >= min)
    .sort((a, b) => a.start - b.start || b.end - a.end);
}
