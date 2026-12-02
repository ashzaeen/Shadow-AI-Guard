import type { ReactNode } from "react";

/* ---------- Icons: one drawn set, 24px grid, 2px round stroke ---------- */
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const Icon = {
  Arrow: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  Check: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M5 12.5 10 17.5 19 7" /></svg>,
  Block: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>,
  Redact: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M4 7h9M4 17h12" /><rect x="4" y="10.5" width="16" height="3.5" rx="1" fill="currentColor" /></svg>,
  Warn: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M12 4 21 20H3L12 4Z" /><path d="M12 10v4.5M12 17.4v.1" /></svg>,
  Allow: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>,
  Download: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>,
  Device: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>,
  Cloud: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 8.5a4.75 4.75 0 0 1 .5 9.5H7Z" /></svg>,
  Lock: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>,
  Menu: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  External: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  Copy: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>,
  Github: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" /></svg>,
  Flag: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M5 21V4M5 5h12l-2 4 2 4H5" /></svg>,
  Eye: () => <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>,
};

export function StateBadge({ action }: { action: string }) {
  const map: Record<string, [string, ReactNode]> = {
    redact: ["Redact", <Icon.Redact key="i" />],
    block: ["Block", <Icon.Block key="i" />],
    warn: ["Warn", <Icon.Warn key="i" />],
    allow: ["Allow", <Icon.Allow key="i" />],
  };
  const [label, icon] = map[action] ?? ["None", null];
  return <span className={`state ${map[action] ? action : "none"}`}>{icon}{label}</span>;
}

/* ---------- Tamper tape band ---------- */
export function TapeBand({ words }: { words: string[] }) {
  const run = [...words, ...words, ...words, ...words];
  return (
    <div className="tape" role="presentation" aria-hidden="true">
      <div className="tape-text">
        {[0, 1].map((n) => (
          <div key={n} style={{ display: "flex", gap: "var(--s-6)" }}>
            {run.map((w, i) => <span key={i}>{w}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

