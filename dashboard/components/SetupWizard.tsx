"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { parsePolicy, titleCase, type Policy } from "@shadowguard/policy";
import { CopyButton, Icon } from "./ui";

const STEPS = ["Install the Extension", "Choose Your Rules", "Protect Admin Access", "Try It Out"];

const PRESETS: Array<{ name: string; blurb: string; actions: Policy["actions"] }> = [
  { name: "Balanced", blurb: "Personal data is redacted, secrets are blocked, code gets a warning. Recommended.", actions: { personal: "redact", secret: "block", code: "warn" } },
  { name: "Strict", blurb: "Everything sensitive is blocked.", actions: { personal: "block", secret: "block", code: "block" } },
  { name: "Gentle", blurb: "Everything only shows a warning, and the employee decides.", actions: { personal: "warn", secret: "warn", code: "warn" } },
];

export default function SetupWizard() {
  const [step, setStep] = useState(0);
  const [health, setHealth] = useState<{ events: number; adminProtected: boolean } | null>(null);
  const baseline = useRef<number | null>(null);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [applied, setApplied] = useState("");
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => { setToken(sessionStorage.getItem("sg-token") ?? ""); }, []);

  const poll = useCallback(async () => {
    try {
      const h = await (await fetch("/api/health")).json();
      baseline.current ??= h.events;
      setHealth(h);
    } catch { /* server restarting */ }
  }, []);
  useEffect(() => { poll(); const t = setInterval(poll, 2500); return () => clearInterval(t); }, [poll]);
  useEffect(() => { fetch("/api/policy").then((r) => r.json()).then((p) => setPolicy(parsePolicy(p))); }, []);

  const connected = health && baseline.current !== null && health.events > baseline.current;

  async function apply(p: (typeof PRESETS)[number]) {
    if (!policy) return;
    sessionStorage.setItem("sg-token", token);
    const r = await fetch("/api/policy", { method: "PUT", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify({ ...policy, actions: p.actions }) });
    if (r.ok) { setPolicy(await r.json()); setApplied(p.name); setMsg({ ok: true, t: `${p.name} Rules Saved. Employees' extensions pick them up within a minute.` }); }
    else setMsg({ ok: false, t: r.status === 401 ? "This dashboard is password protected. Enter the admin password in step 3 first, then choose again." : "Could not save the rules." });
  }

  const origin = typeof window === "undefined" ? "http://localhost:3000" : window.location.origin;

  return (
    <div className="wiz-wrap">
      <div className="page-head">
        <div>
          <h1>Setup Guide</h1>
          <p>Four short steps. You can come back to this page any time.</p>
        </div>
      </div>

      <ol className="stepper">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? "on" : i < step ? "done" : ""}>
            <button onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}><span>{i < step ? <Icon.Check /> : i + 1}</span>{s}</button>
          </li>
        ))}
      </ol>

      <section className="panel panel-pad wiz-card">
        {step === 0 && (
          <>
            <h2>Install the Extension</h2>
            <p className="muted">The extension runs in each employee&apos;s Chrome. It checks messages on the employee&apos;s own computer before they reach an AI tool.</p>
            <p style={{ marginTop: 16 }}><a className="btn" href="/downloads/shadow-ai-guard-extension.zip" download><Icon.Download /> Download the Extension (.zip)</a></p>
            <ol className="how">
              <li><b>Unzip</b> the file. You will get a folder named <code>shadow-ai-guard-extension</code>. Keep it somewhere permanent.</li>
              <li>Open Chrome&apos;s extensions page: <code>chrome://extensions</code> <CopyButton text="chrome://extensions" label="Copy Address" /> and paste it into a new tab. Chrome does not allow websites to open this page for you.</li>
              <li>Turn on <b>Developer Mode</b> (top right).</li>
              <li>Click <b>Load Unpacked</b> and choose the <code>shadow-ai-guard-extension</code> folder.</li>
              <li>Optional: click the puzzle icon and <b>Pin</b> Shadow AI Guard, so employees can find its transparency page.</li>
            </ol>
            <p className="muted small">The extension reports to <code>{origin}</code>. To roll it out to many computers, host this dashboard on a company server and ask your IT team to deploy the extension by policy.</p>
          </>
        )}

        {step === 1 && (
          <>
            <h2>Choose Your Rules</h2>
            <p className="muted">Pick a starting point. You can fine-tune everything later in the admin console, including company code names.</p>
            <div className="presets">
              {PRESETS.map((p) => (
                <button key={p.name} className={`preset ${applied === p.name ? "chosen" : ""}`} onClick={() => apply(p)}>
                  <b>{p.name}</b><span>{p.blurb}</span>
                </button>
              ))}
            </div>
            {policy && (
              <p className="muted small">Current Rules: Personal Data: <b>{titleCase(policy.actions.personal)}</b>. Secrets: <b>{titleCase(policy.actions.secret)}</b>. Source Code: <b>{titleCase(policy.actions.code)}</b>.</p>
            )}
            {msg && <p role="status" className={`notice ${msg.ok ? "good" : "bad"}`} style={{ marginTop: 12 }}>{msg.ok ? <Icon.Check /> : <Icon.Block />}{msg.t}</p>}
            <p style={{ marginTop: 12 }}><a href="/admin#rules">Open the Full Rules Editor</a></p>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Protect Admin Access</h2>
            {health?.adminProtected ? (
              <p className="notice good"><Icon.Lock />This dashboard is password protected. Admin pages ask for the password.</p>
            ) : (
              <p className="notice"><Icon.Warn />This dashboard is open to anyone who can reach it. That is fine on your own computer for a demo, but set a password before sharing it.</p>
            )}
            <label className="field" style={{ marginTop: 16, maxWidth: 420 }}>Admin Password
              <span className="hint">Used only to save rules in this browser session.</span>
              <input type="password" value={token} onChange={(e) => { setToken(e.target.value); sessionStorage.setItem("sg-token", e.target.value); }} placeholder="Admin Password" />
            </label>
            <p className="muted small" style={{ marginTop: 12 }}>To set or change the password, stop the dashboard and run <code>npm run setup</code> again, or add <code>ADMIN_TOKEN=your-password</code> to <code>dashboard/.env.local</code> and restart. On Vercel, set the <code>ADMIN_TOKEN</code> environment variable.</p>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Try It Out</h2>
            <p className="muted">Use the practice chat. It is a fake AI, so nothing leaves your computer. With the extension installed, the extension guards it. Without it, the built-in demo guard does.</p>
            <p style={{ marginTop: 16 }}><a className="btn" href="/demo" target="_blank" rel="noreferrer">Open the Practice Chat <Icon.External /></a></p>
            <p style={{ marginTop: 16 }}>Then send this fake message: <code>Email jane.doe@example.com about card 4111 1111 1111 1111</code> <CopyButton text="Email jane.doe@example.com about card 4111 1111 1111 1111" /></p>
            <div className={`status ${connected ? "good" : ""}`} role="status">
              {connected ? "✓ Event Received. The Guard Is Connected and Working." : "Waiting for the First Event…"}
              <span className="muted"> {health ? `(${health.events} events recorded)` : ""}</span>
            </div>
            <p className="muted small">You should see a notice in the chat, and the right-hand panel will show the message with placeholders instead of the real values.</p>
          </>
        )}

        <div className="wiz-nav">
          <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          {step < STEPS.length - 1 ? <button className="btn" onClick={() => setStep(step + 1)}>Next</button> : <a className="btn" href="/admin">Finish and Open Admin Console</a>}
        </div>
      </section>
    </div>
  );
}
