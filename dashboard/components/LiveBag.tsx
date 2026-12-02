"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { detect } from "@shadowguard/detector";
import { evaluate, Redactor, titleCase, type Action, type Policy } from "@shadowguard/policy";
import { Icon, StateBadge } from "./icons";

type Mode = "redact" | "block" | "warn";
const SAMPLE = "Email jane.doe@example.com about the unpaid invoice. Card on file: 4111 1111 1111 1111.";
const ADD: Array<[string, string]> = [
  ["Add a Key", " Our key is AKIAIOSFODNN7EXAMPLE."],
  ["Add Code", "\nfunction total(items) {\n  const sum = items.reduce((a, b) => a + b.price, 0);\n  return sum;\n}"],
];

const policyFor = (m: Mode): Policy => ({ version: 1, actions: { personal: m, secret: m, code: m }, markers: [], minGroupSize: 5 });

/** Splits redacted text so placeholders render as sealed bars. */
function Sealed({ text, fresh }: { text: string; fresh: number }) {
  const parts = text.split(/(\[[A-Z_]+_\d+\])/g);
  let n = 0;
  return (
    <>
      {parts.map((p, i) =>
        /^\[[A-Z_]+_\d+\]$/.test(p)
          ? <span key={i} className={`seal-bar ${n++ >= fresh ? "fresh" : ""}`}>{p}</span>
          : <Fragment key={i}>{p}</Fragment>)}
    </>
  );
}

/** The signature: a message travelling from the employee, through the guard on the device, to the AI, with only counts branching off to the dashboard. */
export default function LiveBag() {
  const [text, setText] = useState(SAMPLE);
  const [mode, setMode] = useState<Mode>("redact");
  const [sentAnyway, setSentAnyway] = useState(false);
  const [now, setNow] = useState("");
  const prevBars = useRef(0);

  const result = useMemo(() => {
    const findings = detect(text, { markers: [] });
    const dec = evaluate(findings, policyFor(mode));
    const redacted = dec.toRedact.length ? new Redactor().redact(text, dec.toRedact).text : text;
    const groups = new Map<string, number>();
    for (const f of dec.findings) groups.set(f.subtype, (groups.get(f.subtype) ?? 0) + 1);
    return { dec, redacted, groups: [...groups.entries()] };
  }, [text, mode]);

  useEffect(() => { setSentAnyway(false); }, [text, mode]);
  useEffect(() => { setNow(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })); }, [text, mode]);

  const bars = (result.redacted.match(/\[[A-Z_]+_\d+\]/g) ?? []).length;
  const fresh = prevBars.current;
  useEffect(() => { prevBars.current = bars; }, [bars]);

  const action: Action | null = result.dec.action;
  const clean = result.dec.findings.length === 0;

  return (
    <div className="map" aria-label="Live demo: a message travelling through the guard">
      <section className="node">
        <h3>What the Employee Types</h3>
        <label className="sr-only" htmlFor="bag-input">Message to check</label>
        <textarea id="bag-input" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        <div className="row">
          {ADD.map(([label, add]) => (
            <button key={label} type="button" className="btn ghost small" onClick={() => setText((t) => t + add)}>{label}</button>
          ))}
          <button type="button" className="btn ghost small" onClick={() => setText(SAMPLE)}>Reset</button>
        </div>
      </section>

      <div className="edge" aria-hidden="true" />

      <section className="node guard">
        <h3>The Guard, on This Device</h3>
        <div className="guard-modes">
          <div className="seg" role="group" aria-label="Rule for everything found">
            {([["redact", "Redact", <Icon.Redact key="r" />], ["block", "Block", <Icon.Block key="b" />], ["warn", "Warn", <Icon.Warn key="w" />]] as const).map(([m, label, icon]) => (
              <button key={m} type="button" className={`is-${m}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{icon}{label}</button>
            ))}
          </div>
        </div>
        {clean ? (
          <p className="tag-empty">Nothing sensitive found. The message passes untouched.</p>
        ) : (
          <div className="guard-found">
            {result.groups.map(([k, n]) => (<div key={k}><span>{titleCase(k)}</span><span>x{n}</span></div>))}
          </div>
        )}
      </section>

      <div className="edge" aria-hidden="true" />

      <section className="node" aria-live="polite">
        <h3>What the AI Receives</h3>
        {clean && <div className="bag-out">{text || <span className="muted">Nothing to send yet.</span>}</div>}
        {!clean && action === "redact" && <div className="bag-out"><Sealed text={result.redacted} fresh={fresh} /></div>}
        {!clean && action === "block" && (
          <div className="bag-held bag-out">
            <span className="strike-tape">Held on This Device</span>
            <span>Nothing was sent. The employee is told what to remove and can edit the message.</span>
          </div>
        )}
        {!clean && action === "warn" && !sentAnyway && (
          <div className="bag-held bag-out">
            <span className="notice"><Icon.Warn />Held for the Employee&apos;s Decision</span>
            <div className="row">
              <button type="button" className="btn small" onClick={() => setSentAnyway(true)}>Send Anyway</button>
              <button type="button" className="btn ghost small" onClick={() => document.getElementById("bag-input")?.focus()}>Go Back and Edit</button>
            </div>
          </div>
        )}
        {!clean && action === "warn" && sentAnyway && <div className="bag-out">{text}</div>}
      </section>

      <p className="map-note">The real detector and policy code, running in this page. Nothing you type here is sent anywhere.</p>
      <div className="edge-down" aria-hidden="true"><span>counts only</span></div>
      <section className="node dash tag" aria-label="Custody log entry">
        <div className="tag-title"><span>What the Dashboard Receives</span>{action ? <StateBadge action={action} /> : <StateBadge action="allow" />}</div>
        {clean ? (
          <p className="tag-empty">Nothing is logged for a clean message.</p>
        ) : (
          <dl>
            {result.groups.map(([k, n]) => (<Fragment key={k}><dt>Found</dt><dd>{titleCase(k)} x{n}</dd></Fragment>))}
            <dt>Action</dt><dd>{titleCase(action ?? "allow")}</dd>
            <dt>Sealed At</dt><dd className="when">{now || "-"}</dd>
            <dt>Text Logged</dt><dd>None</dd>
          </dl>
        )}
      </section>
    </div>
  );
}
