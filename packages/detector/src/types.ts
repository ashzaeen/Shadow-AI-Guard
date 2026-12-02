export type Category = "personal" | "secret" | "code";

export interface Finding {
  category: Category;
  /** e.g. email, phone, ssn, credit_card, aws_key, private_key, high_entropy, source_code, marker */
  subtype: string;
  start: number;
  end: number;
  /** 0..1 */
  confidence: number;
}

export interface DetectOptions {
  /** Company-defined strings that mark proprietary code/documents (case-insensitive). */
  markers?: string[];
  /** Minimum confidence to report. Default 0.5 */
  minConfidence?: number;
}
