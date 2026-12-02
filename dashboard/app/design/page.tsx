import { notFound } from "next/navigation";
import { AppBar, SiteFooter } from "@/components/ui";
import { Icon, StateBadge, TapeBand } from "@/components/icons";

export const metadata = { title: "Shadow AI Guard: Design System", robots: { index: false, follow: false } };
// Internal reference: served only in local development, never on the deployed site.
export const dynamic = "force-dynamic";

const COLORS: Array<[string, string, string, string]> = [
  ["Bag", "--bag", "#edf1f3", "Page ground. A clear evidence bag."],
  ["Label", "--label", "#ffffff", "Panels that carry information."],
  ["Ink", "--ink", "#12171c", "Text, rules, redaction bars, primary buttons."],
  ["Seal", "--seal", "#d4231b", "Tamper tape, the Block state, hover on primary actions."],
  ["Custody", "--custody", "#17613f", "Verified, saved, allowed. Never decoration."],
  ["Caution", "--caution", "#f5b800", "The Warn state and the Public Beta chip."],
  ["Ink 2", "--ink-2", "#48535e", "Secondary text. 7:1 on the bag."],
  ["Rule", "--rule", "#c5cfd6", "Hairlines between rows."],
];
const TYPE: Array<[string, string, string, string]> = [
  ["Display", "Archivo, 800, width 112", "display", "Stop Sensitive Data Before It Reaches the AI"],
  ["Heading 2", "Archivo, 800, width 108", "h2", "What Is Logged, and What Never Is"],
  ["Heading 3", "Archivo, 800", "h3", "Small Groups Are Hidden"],
  ["Lead", "Public Sans, 400, 20px", "lede", "Personal data is swapped for placeholders, secrets are blocked, and admins see counts, never messages."],
  ["Body", "Public Sans, 400, 16px", "", "The extension checks each message on the employee's own computer before it is sent."],
  ["Tag Field", "Chivo Mono, 13px", "mono", "site: chatgpt   action: redact   count: 2"],
];
const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96];

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      <AppBar title="Design System" current="design" />
      <main id="main" className="wrap ds">
        <nav className="rail" aria-label="Design system sections">
          {["Principles", "Voice", "Color", "Type", "Space and Depth", "Components", "States", "Motion"].map((s) => (
            <a key={s} href={`#${s.toLowerCase().replace(/ /g, "-")}`}>{s}</a>
          ))}
        </nav>
        <div>
          <div className="page-head"><div><h1>Design System: Chain of Custody</h1><p>Shadow AI Guard treats a sensitive message like evidence. It is sealed on the device, tagged, and logged by count. This page is the source for every token and component on the site.</p></div></div>

          <section id="principles">
            <h2>Principles</h2>
            <div className="limits" style={{ borderTop: "2px solid var(--ink)" }}>
              {[
                ["Seal, Never Expose", "Anything that could show a user's text is drawn as a black bar. Real values appear only where the employee already is."],
                ["Counts, Not Content", "Every number on the site is a count. If a figure could identify a person, it is hatched out instead of shown small."],
                ["Say the Limit", "Beta is a status, not a disclaimer. Limits live on the page next to the claims they qualify."],
                ["Color Means State", "Red means held. Amber means decide. Green means verified. Nothing else uses them, and no state is shown by color alone."],
                ["Own the Standard Controls", "Buttons, selects and tables behave exactly as people expect. The world lives in type, color, density and one signature object."],
                ["Title Case Everywhere", "All interface text is Title Case. The system never uses all caps transforms."],
              ].map(([t, d]) => (<div className="limit" key={t}><h3>{t}</h3><p>{d}</p></div>))}
            </div>
          </section>

          <section id="voice">
            <h2>Voice</h2>
            <div className="prose muted">
              <p>Plain, calm and specific. The reader is an IT or security lead, so we name the action and the consequence, never the mechanism. A forensic mood must never turn into an alarming one.</p>
            </div>
            <div className="work-2" style={{ marginTop: 16 }}>
              <div className="panel panel-pad"><h3 className="h4">Write This</h3><ul className="stack small" style={{ paddingLeft: 18 }}>
                <li>Save Policy</li><li>Message Held on This Device. Remove the Key and Try Again.</li><li>Fewer Than 5 People: Hidden to Protect Individuals</li></ul></div>
              <div className="panel panel-pad"><h3 className="h4">Not This</h3><ul className="stack small" style={{ paddingLeft: 18 }}>
                <li>Submit</li><li>Error 403: Violation Detected</li><li>Gain Unprecedented Visibility Into Employee AI Usage</li></ul></div>
            </div>
          </section>

          <section id="color">
            <h2>Color</h2>
            <p className="muted prose">A cool, sterile ground and graphite ink carry the page. Seal red appears as tape and as the Block state. Every pair below passes 4.5:1 for text.</p>
            <div className="swatches" style={{ marginTop: 16 }}>
              {COLORS.map(([n, v, hex, use]) => (
                <div className="swatch" key={n}><i style={{ background: `var(${v})` }} /><div><b>{n}</b><code>{v}</code> {hex}<br />{use}</div></div>
              ))}
            </div>
          </section>

          <section id="type">
            <h2>Type</h2>
            <p className="muted prose">Archivo with its width axis opened is the stamped label lettering. Public Sans is the reading face. Chivo Mono appears only in tag fields, logs and placeholders. Scale ratio 1.25, base 16px.</p>
            <div style={{ marginTop: 16 }}>
              {TYPE.map(([n, spec, cls, sample]) => (
                <div className="specimen" key={n}><div className="meta"><b>{n}</b><br />{spec}</div><div className={cls} style={cls === "display" ? { fontSize: "2.2rem" } : undefined}>{sample}</div></div>
              ))}
            </div>
          </section>

          <section id="space-and-depth">
            <h2>Space and Depth</h2>
            <p className="muted prose">A 4px base. Groups are tight, sections are generous. Depth is a one-pixel edge plus a soft offset shadow, used on panels and tags only.</p>
            <div style={{ marginTop: 16 }}>
              {SPACE.map((s) => (<div className="space-row" key={s}><i style={{ width: s }} />{s}px</div>))}
            </div>
            <div className="demo-box" style={{ marginTop: 16 }}>
              <div className="panel panel-pad small">Panel: 12px radius, ink edge, lift shadow</div>
              <div className="tag small" style={{ minWidth: 220 }}>Tag: 6px radius, punched hole</div>
              <div className="well small">Well: inset on the bag tint</div>
            </div>
          </section>

          <section id="components">
            <h2>Components</h2>
            <h3>Buttons</h3>
            <div className="demo-box">
              <a className="btn" href="#components">Primary <Icon.Arrow /></a>
              <a className="btn secondary" href="#components">Secondary</a>
              <a className="btn ghost" href="#components">Ghost</a>
              <button className="btn" disabled>Disabled</button>
              <a className="btn small" href="#components">Small</a>
            </div>
            <h3>State Badges</h3>
            <div className="demo-box"><StateBadge action="redact" /><StateBadge action="block" /><StateBadge action="warn" /><StateBadge action="allow" /><span className="chip beta">Public Beta</span><span className="chip">Chip</span></div>
            <h3>Segmented Control</h3>
            <div className="demo-box"><div className="seg"><button aria-pressed="true"><Icon.Redact />Redact</button><button className="is-block" aria-pressed="false"><Icon.Block />Block</button><button className="is-warn" aria-pressed="false"><Icon.Warn />Warn</button></div></div>
            <h3>Evidence Tag and Redaction Bar</h3>
            <div className="demo-box">
              <div className="tag" style={{ minWidth: 280 }}>
                <div className="tag-title"><span>Custody Log Entry</span><StateBadge action="redact" /></div>
                <dl><dt>Found</dt><dd>Email x1</dd><dt>Action</dt><dd>Redact</dd><dt>Text Logged</dt><dd>None</dd></dl>
              </div>
              <p>Reach <span className="seal-bar">[EMAIL_1]</span> by Friday.</p>
            </div>
            <h3>Form Controls</h3>
            <div className="demo-box">
              <label className="field" style={{ width: 220 }}>Admin Token<input type="password" placeholder="Admin Token" /></label>
              <label className="field" style={{ width: 200 }}>When Found<select defaultValue="redact"><option>Redact</option><option>Block</option><option>Warn</option></select></label>
            </div>
            <h3>Notices</h3>
            <div className="work">
              <p className="notice"><Icon.Warn />Caution: this changes rules for every install.</p>
              <p className="notice bad"><Icon.Block />Could not save: the rules are not valid.</p>
              <p className="notice good"><Icon.Check />Rules saved. Extensions pick them up within seconds.</p>
            </div>
            <h3>Ledger Table</h3>
            <div className="panel panel-pad">
              <table className="ledger"><thead><tr><th>Data Type</th><th>When Found</th><th className="num">Count</th></tr></thead>
                <tbody><tr><td>Personal Data</td><td><StateBadge action="redact" /></td><td className="num">212</td></tr><tr><td>Secrets and Credentials</td><td><StateBadge action="block" /></td><td className="num">48</td></tr></tbody></table>
            </div>
            <h3>Tamper Tape</h3>
            <div style={{ border: "1px solid var(--ink)" }}><TapeBand words={["Sealed on Device", "Counted, Never Read"]} /></div>
          </section>

          <section id="states">
            <h2>States</h2>
            <div className="limits" style={{ borderTop: "2px solid var(--ink)" }}>
              {[
                ["Hover", "Primary buttons turn seal red and rise one pixel. Secondary buttons fill with ink."],
                ["Focus", "A 2px ink ring with a 3px offset on every control, white on dark and red surfaces."],
                ["Disabled", "45% opacity, no shadow, not-allowed cursor, and a sentence nearby saying why."],
                ["Empty", "Say what is missing and the next action: no events yet, open the live demo."],
                ["Hidden Group", "Under the minimum group size, a bar is hatched and labeled, never shown as a small number."],
                ["Error", "Name the problem and the recovery, in the same place the user acted."],
              ].map(([t, d]) => (<div className="limit" key={t}><h3>{t}</h3><p>{d}</p></div>))}
            </div>
          </section>

          <section id="motion">
            <h2>Motion</h2>
            <p className="muted prose">One authored moment: a redaction bar is stamped in from the left when a value is sealed. The tamper tape drifts slowly in the header. Everything else answers a click. One curve, cubic-bezier(0.16, 1, 0.3, 1), and all of it stops under reduced motion.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
