import { SiteFooter, SiteNav } from "@/components/ui";
import { Icon, StateBadge, TapeBand } from "@/components/icons";
import LiveBag from "@/components/LiveBag";
import { Bars } from "@/components/Bars";

const CHAIN: Array<{ n: string; title: string; body: string; where: string; out?: boolean }> = [
  { n: "1", title: "Detect", body: "Patterns, checksums and code shapes find personal data, secrets and source code as the employee types or pastes.", where: "On the Employee's Device" },
  { n: "2", title: "Decide", body: "The company's rule for that kind of data applies: redact, block or warn. When a message holds several kinds, the strictest rule wins.", where: "On the Employee's Device" },
  { n: "3", title: "Seal", body: "Matches become placeholders like [EMAIL_1], or the whole message is held. The AI never receives the real value.", where: "On the Employee's Device" },
  { n: "4", title: "Restore", body: "When the AI answers, placeholders are swapped back on screen, so the employee reads a useful answer with their own details.", where: "On the Employee's Device" },
  { n: "5", title: "Count", body: "Seven fields are reported: time, tool, kind of data, action, how many, and a random install ID. Never any text.", where: "Sent to the Dashboard", out: true },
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
      <TapeBand words={["Sealed on Device", "Counted, Never Read", "Public Beta"]} />
      <main id="main">
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1 className="display">Stop Sensitive Data Before It Reaches the AI</h1>
              <p className="lede">
                Shadow AI Guard checks what your staff type into ChatGPT, Claude and Gemini, on their own computer. Personal data is swapped for placeholders, secrets are blocked, and admins see counts, never messages.
              </p>
              <div className="hero-actions">
                <a className="btn" href="/demo">Try the Live Demo <Icon.Arrow /></a>
                <a className="btn secondary" href="/setup"><Icon.Download /> Install the Extension</a>
              </div>
              <p className="hero-note">The demo needs no install and no account. Public Beta: it works end to end, and the limits are listed below.</p>
            </div>
            <LiveBag />
          </div>
        </section>

        <section className="section" id="how" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-head">
              <h2 className="h2">Five Steps. Four Never Leave the Employee&apos;s Computer.</h2>
              <p className="prose">Nothing is sent to an AI until it has been checked. What reaches the company afterwards is a count, not the message.</p>
            </div>
            <div className="chain">
              {CHAIN.map((c) => (
                <div className="chain-row" key={c.n}>
                  <span className="chain-n" aria-hidden="true">{c.n}</span>
                  <h3>{c.title}</h3>
                  <p className="muted">{c.body}</p>
                  <span className={`chain-where ${c.out ? "out" : ""}`}>{c.out ? <Icon.Cloud /> : <Icon.Device />}{c.where}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="outcomes">
          <div className="wrap">
            <div className="section-head">
              <h2 className="h2">Your Company Decides What Happens</h2>
              <p className="prose">Set one rule for each kind of data. The extension follows it within seconds of a change, and the demo does the same.</p>
            </div>
            <div className="outcomes">
              <article className="outcome">
                <div><StateBadge action="redact" /><h3>Replace It, Keep Working</h3><p className="muted">Best for personal data, and the default for it.</p></div>
                <div className="outcome-demo">
                  <span className="lbl">The Employee Types</span><span className="line">Email jane.doe@example.com about the invoice</span>
                  <span className="lbl">The AI Receives</span><span className="line">Email <span className="seal-bar">[EMAIL_1]</span> about the invoice</span>
                  <span className="lbl">The Employee Reads in the Answer</span><span className="line">Done. I will email jane.doe@example.com today.</span>
                </div>
                <p className="muted small">The real value is held in memory on the device only and restored in the reply. It is never stored or logged.</p>
              </article>
              <article className="outcome is-block">
                <div><StateBadge action="block" /><h3>Stop It, Say Why</h3><p className="muted">Best for secrets and credentials, and the default for them.</p></div>
                <div className="outcome-demo">
                  <span className="lbl">The Employee Types</span><span className="line">The key is AKIAIOSFODNN7EXAMPLE</span>
                  <span className="strike-tape" style={{ marginTop: 12 }}>Message Held on This Device. Remove the Key and Try Again.</span>
                </div>
                <p className="muted small">Nothing is sent. The text stays in the box so the employee can fix it, and a count of one is logged.</p>
              </article>
              <article className="outcome is-warn">
                <div><StateBadge action="warn" /><h3>Hold It, Let Them Decide</h3><p className="muted">Best for source code, and the default for it.</p></div>
                <div className="outcome-demo">
                  <span className="notice"><Icon.Warn />This Looks Like Source Code. Check Before Sending.</span>
                  <div className="row" style={{ marginTop: 12 }}>
                    <span className="btn small" aria-hidden="true">Send Anyway</span>
                    <span className="btn secondary small" aria-hidden="true">Go Back and Edit</span>
                  </div>
                </div>
                <p className="muted small">The choice is the employee&apos;s. Company code names you add as markers use the same rule.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="section" id="logged">
          <div className="wrap">
            <div className="section-head">
              <h2 className="h2">What Is Logged, and What Never Is</h2>
              <p className="prose">The log has exactly seven fields. The server rejects anything else, so message text cannot be stored by mistake. Monitor the data, not the person.</p>
            </div>
            <div className="twin">
              <div className="tag">
                <div className="tag-title"><span>One Custody Log Entry</span><StateBadge action="redact" /></div>
                <dl>
                  <dt>Time</dt><dd>2026-12-02 14:02</dd>
                  <dt>Tool</dt><dd>ChatGPT</dd>
                  <dt>Kind</dt><dd>Personal Data, Email</dd>
                  <dt>Action</dt><dd>Redact</dd>
                  <dt>Count</dt><dd>1</dd>
                  <dt>Install ID</dt><dd>7f3a...e1c9 (Random)</dd>
                  <dt>Text</dt><dd>Never Stored</dd>
                </dl>
                <p className="small muted" style={{ marginTop: 10 }}>Synthetic example.</p>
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
            <div className="work-2" style={{ marginTop: "var(--s-7)", alignItems: "center" }}>
              <div className="prose">
                <h3 className="h3" style={{ marginBottom: 8 }}>Small Groups Are Hidden</h3>
                <p className="muted">Any breakdown with fewer than five distinct people is hatched out, never shown as a small number. So an admin cannot work out who flagged what.</p>
                <div className="row" style={{ marginTop: 16 }}>
                  <a className="btn" href="/admin?sample=1">Open the Admin Console <Icon.Arrow /></a>
                </div>
                <p className="small muted" style={{ marginTop: 8 }}>Opens a sample week of synthetic data. No sign-in.</p>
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
          <div className="wrap">
            <div className="section-head">
              <h2 className="h2">Public Beta: What Works and What Doesn&apos;t Yet</h2>
              <p className="prose">It works end to end and is deployed here. These are the limits we know about, written down so you do not have to find them yourself. <a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/docs/threat-model.md">Read the full threat model</a>.</p>
            </div>
            <div className="limits">
              {LIMITS.map(([t, d]) => (<div className="limit" key={t}><h3>{t}</h3><p>{d}</p></div>))}
            </div>
          </div>
        </section>
      </main>

      <section className="band-seal on-dark">
        <div className="wrap in">
          <div>
            <h2 className="display" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.4rem)", marginBottom: 16 }}>Try It Before You Install It</h2>
            <p className="lede" style={{ color: "#fff" }}>The demo chat runs the same guard in your browser. Change the rules and watch the next message follow them.</p>
          </div>
          <div className="actions">
            <a className="btn" href="/demo">Open the Live Demo <Icon.Arrow /></a>
            <a className="btn secondary" href="/downloads/shadow-ai-guard-extension.zip" download><Icon.Download /> Download the Extension</a>
            <a className="btn secondary" href="https://github.com/ashzaeen/Shadow-AI-Guard"><Icon.Github /> View the Source</a>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
