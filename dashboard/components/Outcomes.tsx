"use client";
import { useState, type ReactNode } from "react";
import { Icon, StateBadge } from "./icons";

type Row = { kind: "minus" | "plus" | "hold" | "plain"; who: string; body: ReactNode };
const OUTCOMES: Array<{ key: "redact" | "block" | "warn"; label: string; icon: ReactNode; title: string; best: string; note: string; rows: Row[] }> = [
  {
    key: "redact", label: "Redact", icon: <Icon.Redact />, title: "Replace It, Keep Working",
    best: "Best for personal data, and the default for it.",
    note: "The real value is held in memory on the device only and restored in the reply. It is never stored or logged.",
    rows: [
      { kind: "minus", who: "The Employee Types", body: "Email jane.doe@example.com about the invoice" },
      { kind: "plus", who: "The AI Receives", body: <>Email <span className="seal-bar">[EMAIL_1]</span> about the invoice</> },
      { kind: "plain", who: "The Employee Reads in the Answer", body: "Done. I will email jane.doe@example.com today." },
    ],
  },
  {
    key: "block", label: "Block", icon: <Icon.Block />, title: "Stop It, Say Why",
    best: "Best for secrets and credentials, and the default for them.",
    note: "Nothing is sent. The text stays in the box so the employee can fix it, and a count of one is logged.",
    rows: [
      { kind: "minus", who: "The Employee Types", body: "The key is AKIAIOSFODNN7EXAMPLE" },
      { kind: "plain", who: "The AI Receives", body: <span className="strike-tape">Message Held on This Device. Remove the Key and Try Again.</span> },
    ],
  },
  {
    key: "warn", label: "Warn", icon: <Icon.Warn />, title: "Hold It, Let Them Decide",
    best: "Best for source code, and the default for it.",
    note: "The choice is the employee's. Company code names you add as markers use the same rule.",
    rows: [
      { kind: "hold", who: "The Employee Sees", body: "This Looks Like Source Code. Check Before Sending." },
      { kind: "plain", who: "The Employee Chooses", body: <span className="row"><span className="btn small" aria-hidden="true">Send Anyway</span><span className="btn secondary small" aria-hidden="true">Go Back and Edit</span></span> },
    ],
  },
];

const GUT = { minus: "-", plus: "+", hold: "!", plain: "" } as const;

export default function Outcomes() {
  const [k, setK] = useState<"redact" | "block" | "warn">("redact");
  return (
    <div className="panel switcher">
      <div className="switcher-top">
        <div className="seg" role="tablist" aria-label="Outcome">
          {OUTCOMES.map((x) => (
            <button key={x.key} role="tab" id={`tab-${x.key}`} aria-controls={`outcome-${x.key}`} className={`is-${x.key}`} aria-selected={k === x.key} onClick={() => setK(x.key)}>{x.icon}{x.label}</button>
          ))}
        </div>
        <span className="small muted">One rule per kind of data, set by the company.</span>
      </div>
      {OUTCOMES.map((o) => (
        <div key={o.key} className="switcher-body" role="tabpanel" id={`outcome-${o.key}`} aria-labelledby={`tab-${o.key}`} hidden={k !== o.key}>
          <div className="switcher-copy">
            <StateBadge action={o.key} />
            <h3>{o.title}</h3>
            <p className="muted">{o.best}</p>
            <p className="muted small">{o.note}</p>
          </div>
          <div className="diff">
            {o.rows.map((r, i) => (
              <div key={i} className={`diff-row ${r.kind}`}>
                <span className="gut" aria-hidden="true">{GUT[r.kind]}</span>
                <div><span className="who">{r.who}</span>{r.body}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <noscript><style>{`.switcher-body[hidden]{display:grid!important}`}</style></noscript>
    </div>
  );
}
