import { SiteFooter, SiteNav } from "@/components/ui";
import { Icon, StateBadge } from "@/components/icons";
import LiveBag from "@/components/LiveBag";
import Outcomes from "@/components/Outcomes";
import { Bars } from "@/components/Bars";

const CHAIN: Array<{ title: string; body: string; where: string; out?: boolean }> = [
  { title: "Detect", body: "Patterns, checksums and code shapes find personal data, secrets and source code as the employee types or pastes.", where: "On the Employee's Device" },
  { title: "Decide", body: "The company's rule for that kind of data applies: redact, block or warn. When a message holds several kinds, the strictest rule wins.", where: "On the Employee's Device" },
  { title: "Seal", body: "Matches become placeholders like [EMAIL_1], or the whole message is held. The AI never receives the real value.", where: "On the Employee's Device" },
  { title: "Restore", body: "When the AI answers, placeholders are swapped back on screen, so the employee reads a useful answer with their own details.", where: "On the Employee's Device" },
  { title: "Count", body: "Seven fields are reported: time, tool, kind of data, action, how many, and a random install ID. Never any text.", where: "Sent to the Dashboard", out: true },
];

const LIMITS: Array<[string, string]> = [
  ["It Misses Some Things", "Detection uses patterns and checksums, not machine learning. Obfuscated emails, names and street addresses can slip through, and we list the misses we know about."],
  ["It Sometimes Flags Too Much", "Long random-looking IDs and prose that resembles code can trigger a warning or a block."],
  ["Staff Can Turn It Off", "The extension is visible and is not tamper-proof by design. There is no covert enforcement."],
  ["Tested on Synthetic Data", "Our evaluation data was written by the authors, so the scores catch regressions. They do not prove real-world accuracy."],
  ["Chat Sites Change", "The guard finds the chat box by meaning, not by fixed selectors, and was checked on live ChatGPT, Gemini and Claude. A site redesign can still break it until it is re-tested."],
  ["Small Teams Are Easier to Read", "Groups under five people are hidden, but timing can still hint at behavior on a very small team."],
  ["Reference Setup Is Basic", "There is a shared admin token and a best-effort rate limit. Per-install authentication is not built yet."],
  ["Chrome Only", "No Firefox, Safari, phones or desktop apps. Those remain ways around the guard."],
];

export default function Home() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <section className="hero">
          <div className="container hero-grid">
            <h1>Stop Sensitive Data Reaching the AI</h1>
            <div className="hero-side">
              <p className="lead">Checked on the employee&apos;s own computer. Admins see counts, never messages.</p>
              <div className="hero-actions">
                <a className="btn" href="/demo">Try the Live Demo <Icon.Arrow /></a>
                <a className="btn secondary" href="/setup"><Icon.Download /> Install the Extension</a>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Live demo">
          <div className="container"><LiveBag /></div>
        </section>

        <section className="section" id="how">
          <div className="container">
            <div className="section-head">
              <h2>Five Steps. Four Never Leave the Employee&apos;s Computer.</h2>
              <p>Nothing is sent to an AI until it has been checked. What reaches the company afterwards is a count, not the message.</p>
            </div>
            <ol className="trail" style={{ listStyle: "none", padding: 0 }}>
              {CHAIN.map((c) => (
                <li className={`trail-row ${c.out ? "out" : ""}`} key={c.title}>
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                  <span className="trail-where">{c.out ? <Icon.Cloud /> : <Icon.Device />}{c.where}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="outcomes">
          <div className="container">
            <div className="section-head">
              <h2>Your Company Decides What Happens</h2>
              <p>Set one rule for each kind of data. The extension follows it within seconds of a change, and the demo does the same.</p>
            </div>
            <Outcomes />
          </div>
        </section>

        <section className="section" id="logged">
          <div className="container">
            <div className="section-head">
              <h2>What Is Logged, and What Never Is</h2>
              <p>The log has exactly seven fields. The server rejects anything else, so message text cannot be stored by mistake. Monitor the data, not the person.</p>
            </div>
            <div className="record">
              <div className="tag">
                <div className="tag-title"><span>One Custody Log Entry</span><StateBadge action="redact" /></div>
                <dl>
                  <dt>Time</dt><dd className="when">2026-12-02 14:02</dd>
                  <dt>Tool</dt><dd>ChatGPT</dd>
                  <dt>Kind</dt><dd>Personal Data, Email</dd>
                  <dt>Action</dt><dd>Redact</dd>
                  <dt>Count</dt><dd>1</dd>
                  <dt>Install ID</dt><dd>7f3a...e1c9 (Random)</dd>
                  <dt>Text</dt><dd>Never Stored</dd>
                </dl>
                <p className="small muted" style={{ padding: "var(--space-sm) 0" }}>Synthetic example.</p>
              </div>
              <ul className="never" aria-label="Never logged">
                {[
                  ["[MESSAGE]", "What the employee typed or pasted"],
                  ["[ANSWER]", "What the AI replied"],
                  ["[NAME]", "Names, emails or any identity"],
                  ["[PAGE]", "Page addresses and chat titles"],
                  ["[KEYS]", "Keystrokes or anything else on the page"],
                ].map(([bar, what]) => (
                  <li key={bar}><span className="seal-bar">{bar}</span><span>{what}</span></li>
                ))}
              </ul>
            </div>
            <div className="work-2 groups">
              <div className="stack">
                <h3 className="h4">Small Groups Are Hidden</h3>
                <p className="muted">Any breakdown with fewer than five distinct people is hatched out, never shown as a small number. So an admin cannot work out who flagged what.</p>
                <div className="row">
                  <a className="btn" href="/admin?sample=1">Open the Admin Console <Icon.Arrow /></a>
                  <span className="small muted">A sample week of synthetic data. No sign-in.</span>
                </div>
              </div>
              <Bars title="By AI Tool (Synthetic Example)" k={5} buckets={[
                { key: "chatgpt", count: 212, suppressed: false },
                { key: "claude", count: 96, suppressed: false },
                { key: "gemini", count: 41, suppressed: false },
                { key: "other-tool", count: null, suppressed: true },
              ]} />
            </div>
          </div>
        </section>

        <section className="section" id="limits">
          <div className="container">
            <div className="section-head">
              <h2>Public Beta: What Works and What Doesn&apos;t Yet</h2>
              <p>It works end to end and is deployed here. These are the limits we know about, written down so you do not have to find them yourself. <a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/docs/threat-model.md">Read the full threat model</a>.</p>
            </div>
            <div className="limits-cols">
              {[LIMITS.slice(0, 4), LIMITS.slice(4)].map((col, i) => (
                <div className="limits" key={i}>
                  {col.map(([t, d]) => (<details key={t}><summary><h3>{t}</h3></summary><p>{d}</p></details>))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="start">
          <div className="container">
            <div className="panel panel-pad row" style={{ justifyContent: "space-between", gap: "var(--space-xl)", padding: "var(--space-xl)" }}>
              <div>
                <h2 className="h2" style={{ maxWidth: "16ch" }}>Try It Before You Install It</h2>
                <p className="lead muted" style={{ marginTop: "var(--space-sm)" }}>The demo chat runs the same guard in your browser. It works in Chrome with ChatGPT, Claude and Gemini.</p>
              </div>
              <div className="row">
                <a className="btn" href="/demo">Open the Live Demo <Icon.Arrow /></a>
                <a className="btn secondary" href="/downloads/shadow-ai-guard-extension.zip" download><Icon.Download /> Download the Extension</a>
                <a className="btn secondary" href="https://github.com/ashzaeen/Shadow-AI-Guard"><Icon.Github /> View the Source</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
