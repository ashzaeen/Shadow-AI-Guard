"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { detect } from "@shadowguard/detector";
import { evaluate, parsePolicy, Redactor, titleCase, CATEGORIES, ACTIONS, type Policy, type Stats } from "@shadowguard/policy";
import { Bars, CAT_LABEL } from "./Bars";
import { Icon, StateBadge } from "./ui";
import { sampleStats } from "@/lib/sample";

function useToken() {
  const [token, setToken] = useState("");
  useEffect(() => setToken(sessionStorage.getItem("sg-token") ?? ""), []);
  const set = (t: string) => { setToken(t); sessionStorage.setItem("sg-token", t); };
  return [token, set] as const;
}

function Rules({ token, locked }: { token: string; locked: boolean }) {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [markers, setMarkers] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    fetch("/api/policy").then((r) => r.json()).then((p) => {
      const parsed = parsePolicy(p);
      if (parsed) { setPolicy(parsed); setMarkers(parsed.markers.join("\n")); }
    });
  }, []);

  const draft = useMemo<Policy | null>(
    () => (policy ? { ...policy, markers: markers.split("\n").map((s) => s.trim()).filter(Boolean) } : null),
    [policy, markers],
  );

  async function save() {
    if (!draft) return;
    if (locked) {
      localStorage.setItem("sg-sample-policy", JSON.stringify(draft));
      setMsg({ ok: true, t: "Sample Rules Saved in This Browser. The live demo chat now uses them." });
      return;
    }
    const r = await fetch("/api/policy", { method: "PUT", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(draft) });
    if (r.ok) { setPolicy(await r.json()); setMsg({ ok: true, t: "Rules Saved. Extensions and the demo pick them up within seconds." }); }
    else setMsg({ ok: false, t: r.status === 401 ? "Enter the admin token above to save rules." : "Could not save: the rules are not valid." });
  }

  if (!policy || !draft) return <section className="panel panel-pad"><h2 className="card-title">Rules</h2><p className="muted small">Loading the Current Rules…</p></section>;
  return (
    <>
      <section className="panel panel-pad" id="rules">
        <h2 className="card-title">Rules <span className="small muted" style={{ fontFamily: "var(--font-body)", fontWeight: 400 }}>Apply to every install</span></h2>
        <table className="ledger">
          <thead><tr><th>Data Type</th><th>When Found</th><th>Result</th></tr></thead>
          <tbody>
            {CATEGORIES.map((c) => (
              <tr key={c}>
                <td><b>{CAT_LABEL[c]}</b></td>
                <td>
                  <select aria-label={`Action for ${CAT_LABEL[c]}`} className="input-sm" value={policy.actions[c]} onChange={(e) => setPolicy({ ...policy, actions: { ...policy.actions, [c]: e.target.value as Policy["actions"][typeof c] } })}>
                    {ACTIONS.map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
                  </select>
                </td>
                <td><StateBadge action={policy.actions[c]} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="work-2" style={{ marginTop: 20 }}>
          <label className="field">Company Markers
            <span className="hint">One code name or phrase per line. Found text is treated as source code.</span>
            <textarea rows={4} value={markers} onChange={(e) => setMarkers(e.target.value)} />
          </label>
          <label className="field">Smallest Group Shown in Reports
            <span className="hint">Breakdowns with fewer people than this are hidden.</span>
            <input type="number" min={2} max={1000} value={policy.minGroupSize} onChange={(e) => setPolicy({ ...policy, minGroupSize: Number(e.target.value) })} />
          </label>
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn" onClick={save}>Save Policy</button>
          {locked && <button className="btn secondary" type="button" onClick={() => { localStorage.removeItem("sg-sample-policy"); location.reload(); }}>Reset to Company Rules</button>}
          {locked && <span className="small muted">Sample mode: saved only in this browser, and the live demo chat uses it. The company rules are not changed.</span>}
          {msg && <span className="small" role="status" style={{ color: msg.ok ? "var(--custody)" : "var(--seal-deep)", fontWeight: 600 }}>{msg.t}</span>}
        </div>
      </section>
      <Preview policy={draft} />
    </>
  );
}

function Preview({ policy }: { policy: Policy }) {
  const [text, setText] = useState("Hi, email me at jane.doe@example.com. Key: AKIAIOSFODNN7EXAMPLE");
  const result = useMemo(() => {
    const findings = detect(text, { markers: policy.markers });
    const dec = evaluate(findings, policy);
    const redacted = dec.toRedact.length ? new Redactor().redact(text, dec.toRedact).text : text;
    return { dec, redacted };
  }, [text, policy]);
  return (
    <section className="panel panel-pad">
      <h2 className="card-title">Test This Text</h2>
      <p className="muted small" style={{ marginBottom: 12 }}>Runs in this tab only. Nothing you type here is sent anywhere. Use fake data.</p>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to test" />
      <p style={{ marginTop: 12 }} className="row">
        <span>Outcome:</span> <StateBadge action={result.dec.action ?? "allow"} />
        {result.dec.findings.length > 0 && <span className="muted small">{[...new Set(result.dec.findings.map((f) => titleCase(f.subtype)))].join(", ")}</span>}
      </p>
      {result.dec.action === "block" && <p className="muted small" style={{ marginTop: 8 }}>The message would not be sent.</p>}
      {result.dec.toRedact.length > 0 && result.dec.action !== "block" && (
        <div style={{ marginTop: 12 }}>
          <p className="muted small">What the AI Would Receive</p>
          <div className="bag-out" style={{ minHeight: 0, marginTop: 4 }}>{result.redacted}</div>
        </div>
      )}
    </section>
  );
}

export default function Console() {
  const [token, setToken] = useToken();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "locked" | "error">("loading");
  const [sample, setSample] = useState<boolean | null>(null);

  useEffect(() => { setSample(new URLSearchParams(location.search).get("sample") === "1"); }, []);

  const load = useCallback(async () => {
    if (sample === null) return;
    if (sample) { setStats(sampleStats()); setState("ok"); return; }
    const r = await fetch(`/api/stats?days=${days}`, { headers: { "x-admin-token": token } });
    if (!r.ok) { setStats(null); setState(r.status === 401 ? "locked" : "error"); return; }
    setStats(await r.json()); setState("ok");
  }, [days, token, sample]);
  useEffect(() => { load(); }, [load]);

  const tokenField = (
    <label className="field" style={{ maxWidth: 260 }}>
      <span className="sr-only">Admin Token</span>
      <input type="password" placeholder="Admin Token" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
    </label>
  );

  if (state === "locked" && !sample) {
    return (
      <div className="gate">
        <div>
          <h1 className="h2">This Console Is Locked</h1>
          <p className="muted" style={{ marginTop: 8 }}>Reports and rules are for the company admin. Enter the admin token, or look around with a week of made-up data first.</p>
        </div>
        <div className="gate-doors">
          <div className="panel panel-pad stack">
            <h2 className="h4">I Have the Token</h2>
            {tokenField}
            <p className="small muted">Kept in this browser tab only.</p>
          </div>
          <div className="panel panel-pad stack">
            <h2 className="h4">Just Looking</h2>
            <p className="small muted">Opens a read-only week of synthetic events from 16 made-up people. No sign-in.</p>
            <a className="btn" href="/admin?sample=1">Open the Sample Week <Icon.Arrow /></a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="console">
      <nav className="rail" aria-label="Console sections">
        <a href="#reports" aria-current="true">Reports</a>
        <a href="#rules">Rules</a>
        <hr />
        <a href="/demo">Live Demo</a>
        <a href="/setup">Setup Guide</a>
      </nav>
      <div className="work">
        <div className="page-head">
          <div>
            <h1>{sample ? "Admin Console: Sample Week" : "Admin Console"}</h1>
            <p>Monitors the data, not the person. Reports hold counts only: no content, no names, and small groups are hidden.</p>
          </div>
          <div className="row">
            {!sample && (
              <label className="field"><span className="sr-only">Report Period</span>
                <select className="input-sm" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                  <option value={7}>Last 7 Days</option><option value={30}>Last 30 Days</option><option value={90}>Last 90 Days</option>
                </select>
              </label>
            )}
            {!sample && tokenField}
          </div>
        </div>

        {sample && (
          <p className="notice"><Icon.Eye />You are viewing synthetic sample data from 16 made-up people. <a href="/admin">Switch to the real console</a>.</p>
        )}
        {state === "error" && <p className="notice bad" role="alert"><Icon.Block />The reports could not be loaded. Check that the dashboard server is running, then reload.</p>}

        <div id="reports" className="work">
          {state === "loading" && <p className="muted">Loading Reports…</p>}
          {stats && stats.totalEvents === null && (
            <p className="notice"><Icon.Eye />Fewer than {stats.k} people have events in this period, so every breakdown is hidden to protect individuals. Try a longer period.</p>
          )}
          {stats && stats.totalEvents !== null && (
            <>
              <div className="totals">
                <div><b>{stats.totalEvents}</b><span>Flagged Items</span></div>
                <div><b>{stats.distinctUsers}</b><span>People Involved</span></div>
                <div><b>{stats.k}</b><span>Smallest Group Shown</span></div>
              </div>
              <div className="work-2">
                <Bars title="By Day (Last 14)" buckets={stats.byDay.slice(-14)} k={stats.k} />
                <Bars title="By AI Tool" buckets={stats.bySite} k={stats.k} />
                <Bars title="By Data Type" buckets={stats.byCategory} k={stats.k} />
                <Bars title="By Kind" buckets={stats.bySubtype} k={stats.k} />
                <Bars title="By Action Taken" buckets={stats.byAction} k={stats.k} />
              </div>
            </>
          )}
          {state === "ok" && stats && stats.totalEvents === 0 && <p className="muted">No events yet. Open the <a href="/demo">live demo</a> and send a message with a fake email address.</p>}
        </div>

        <Rules token={token} locked={!!sample} />
      </div>
    </div>
  );
}
