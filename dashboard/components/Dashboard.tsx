"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { detect } from "@shadowguard/detector";
import { evaluate, parsePolicy, Redactor, titleCase, CATEGORIES, ACTIONS, type Policy, type Stats, type Bucket } from "@shadowguard/policy";

const CAT_LABEL: Record<string, string> = { personal: "Personal Data", secret: "Secrets & Credentials", code: "Source Code" };

function useToken() {
  const [token, setToken] = useState("");
  useEffect(() => setToken(sessionStorage.getItem("sg-token") ?? ""), []);
  const set = (t: string) => { setToken(t); sessionStorage.setItem("sg-token", t); };
  return [token, set] as const;
}

function Bars({ title, buckets, k }: { title: string; buckets: Bucket[]; k: number }) {
  const max = Math.max(1, ...buckets.map((b) => b.count ?? 0));
  return (
    <section className="card">
      <h3>{title}</h3>
      {buckets.length === 0 && <p className="muted">No Data</p>}
      {buckets.map((b) => (
        <div className="bar-row" key={b.key}>
          <span className="bar-label">{CAT_LABEL[b.key] ?? titleCase(b.key)}</span>
          <div className="bar-track">
            {b.suppressed ? (
              <div className="bar hidden" title={`Hidden: Fewer Than ${k} People`}>Hidden (&lt;{k} People)</div>
            ) : (
              <div className="bar" style={{ width: `${(100 * (b.count ?? 0)) / max}%` }} />
            )}
          </div>
          <span className="bar-n">{b.suppressed ? "–" : b.count}</span>
        </div>
      ))}
    </section>
  );
}

function PolicyEditor({ token }: { token: string }) {
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [markers, setMarkers] = useState("");
  const [msg, setMsg] = useState("");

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
    const r = await fetch("/api/policy", { method: "PUT", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(draft) });
    if (r.ok) { setPolicy(await r.json()); setMsg("Saved. Employees' extensions pick it up within a minute."); }
    else setMsg(r.status === 401 ? "Admin token required." : "Could not save: invalid policy.");
  }

  if (!policy || !draft) return <section className="card"><h3>Policy</h3><p className="muted">Loading…</p></section>;
  return (
    <>
      <section className="card">
        <h3>Policy</h3>
        <table>
          <thead><tr><th>Data Type</th><th>When Found</th></tr></thead>
          <tbody>
            {CATEGORIES.map((c) => (
              <tr key={c}>
                <td>{CAT_LABEL[c]}</td>
                <td>
                  <select value={policy.actions[c]} onChange={(e) => setPolicy({ ...policy, actions: { ...policy.actions, [c]: e.target.value as Policy["actions"][typeof c] } })}>
                    {ACTIONS.map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <label className="field">Company Markers (One Per Line)
          <textarea rows={4} value={markers} onChange={(e) => setMarkers(e.target.value)} />
        </label>
        <label className="field">Smallest Group Shown in Reports
          <input type="number" min={2} max={1000} value={policy.minGroupSize} onChange={(e) => setPolicy({ ...policy, minGroupSize: Number(e.target.value) })} />
        </label>
        <button onClick={save}>Save Policy</button> <span className="muted">{msg}</span>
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
    <section className="card">
      <h3>Test This Text</h3>
      <p className="muted">Runs in this browser tab only. Nothing you type here is sent anywhere. Use fake data.</p>
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      <p>
        Outcome: <b className={`pill ${result.dec.action ?? "none"}`}>{titleCase(result.dec.action ?? "allowed")}</b>{" "}
        {result.dec.findings.length > 0 && <span className="muted">({[...new Set(result.dec.findings.map((f) => titleCase(f.subtype)))].join(", ")})</span>}
      </p>
      {result.dec.action === "block" && <p className="muted">The message would not be sent.</p>}
      {result.dec.toRedact.length > 0 && result.dec.action !== "block" && (
        <>
          <p className="muted">What the AI Would Receive:</p>
          <pre>{result.redacted}</pre>
        </>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [token, setToken] = useToken();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/stats?days=${days}`, { headers: { "x-admin-token": token } });
    if (!r.ok) { setStats(null); setError(r.status === 401 ? "Enter the admin token to view reports." : "Failed to load."); return; }
    setError(""); setStats(await r.json());
  }, [days, token]);
  useEffect(() => { load(); }, [load]);

  return (
    <main>
      <header>
        <div>
          <h1 className="brand"><img src="/logo.svg" alt="" width={38} height={38} />Shadow AI Guard</h1>
          <p className="muted">Monitors the data, not the person. Reports contain counts only: no content, no names, and small groups are hidden.</p>
        </div>
        <div className="controls">
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 Days</option><option value={30}>Last 30 Days</option><option value={90}>Last 90 Days</option>
          </select>
          <input type="password" placeholder="Admin Token" value={token} onChange={(e) => setToken(e.target.value)} />
          <a href="/setup">Setup Guide</a>
          <a href="/sandbox/index.html">Test Sandbox ↗</a>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {stats && stats.totalEvents === null && (
        <p className="notice">Fewer than {stats.k} people have events in this period, so all breakdowns are hidden to protect individuals.</p>
      )}
      {stats && stats.totalEvents !== null && (
        <div className="kpis">
          <div className="kpi"><b>{stats.totalEvents}</b><span>Flagged Items</span></div>
          <div className="kpi"><b>{stats.distinctUsers}</b><span>People Involved</span></div>
          <div className="kpi"><b>{stats.k}</b><span>Smallest Group Shown</span></div>
        </div>
      )}
      {stats && stats.totalEvents !== null && (
        <div className="grid">
          <Bars title="By Day" buckets={stats.byDay} k={stats.k} />
          <Bars title="By AI Tool" buckets={stats.bySite} k={stats.k} />
          <Bars title="By Data Type" buckets={stats.byCategory} k={stats.k} />
          <Bars title="By Kind" buckets={stats.bySubtype} k={stats.k} />
          <Bars title="By Action Taken" buckets={stats.byAction} k={stats.k} />
        </div>
      )}
      <div className="grid"><PolicyEditor token={token} /></div>
    </main>
  );
}
