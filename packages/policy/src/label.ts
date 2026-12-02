const SPECIAL: Record<string, string> = {
  aws: "AWS", api: "API", ssn: "SSN", jwt: "JWT", ai: "AI", id: "ID", pem: "PEM",
  chatgpt: "ChatGPT", github: "GitHub", openai: "OpenAI",
};

/** Turns data values such as "aws_key" or "rare-tool" into display labels like "AWS Key" and "Rare Tool". */
export function titleCase(key: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return key; // dates stay as they are
  return key
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => SPECIAL[w.toLowerCase()] ?? w[0].toUpperCase() + w.slice(1))
    .join(" ");
}
