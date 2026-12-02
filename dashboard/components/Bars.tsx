import { titleCase, type Bucket } from "@shadowguard/policy";

export const CAT_LABEL: Record<string, string> = { personal: "Personal Data", secret: "Secrets & Credentials", code: "Source Code", chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", sandbox: "Demo Chat" };
export const label = (k: string) => CAT_LABEL[k] ?? titleCase(k);

/** A report block. Buckets under k people are drawn as hatched, never as zero, so the gap is visible and honest. */
export function Bars({ title, buckets, k }: { title: string; buckets: Bucket[]; k: number }) {
  const max = Math.max(1, ...buckets.map((b) => b.count ?? 0));
  return (
    <section className="panel panel-pad">
      <h3 className="card-title">{title}</h3>
      {buckets.length === 0 && <p className="muted small">No Data</p>}
      <div className="bars">
        {buckets.map((b) => (
          <div className="bar-row" key={b.key}>
            <span>{label(b.key)}</span>
            <div className="bar-track">
              {b.suppressed
                ? <div className="bar-hidden" title={`Hidden: Fewer Than ${k} People`}>Hidden (&lt;{k} People)</div>
                : <div className="bar-fill" style={{ width: `${(100 * (b.count ?? 0)) / max}%` }} />}
            </div>
            <span className="bar-n">{b.suppressed ? "-" : b.count}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
