"use client";
import { useState } from "react";
import { Icon, StateBadge, TapeBand } from "./icons";
export { Icon, StateBadge, TapeBand };

/* ---------- Site chrome ---------- */
export function Logo({ small }: { small?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="Shadow AI Guard home">
      <img src="/logo.svg" alt="" width={small ? 30 : 34} height={small ? 30 : 34} />
      <span>Shadow AI Guard</span>
    </a>
  );
}

const LINKS: Array<[string, string]> = [
  ["#how", "How It Works"],
  ["#outcomes", "Three Outcomes"],
  ["#logged", "What Is Logged"],
  ["#limits", "Public Beta"],
];

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Logo />
        <span className="chip beta" title="Works end to end. Known limits are listed on this page.">Public Beta</span>
        <button className="btn ghost small nav-toggle" aria-expanded={open} aria-controls="site-links" onClick={() => setOpen(!open)}>
          <Icon.Menu /> Menu
        </button>
        <nav id="site-links" className={`nav-links ${open ? "open" : ""}`} aria-label="Main">
          {LINKS.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
          <a href="/admin?sample=1">Admin Console</a>
          <a className="btn small" href="/demo">Try the Demo <Icon.Arrow /></a>
        </nav>
      </div>
    </header>
  );
}

export function AppBar({ title, current }: { title: string; current: "demo" | "admin" | "setup" | "design" }) {
  const links: Array<[string, string, string]> = [
    ["demo", "/demo", "Live Demo"], ["admin", "/admin", "Admin Console"], ["setup", "/setup", "Setup Guide"], ["design", "/design", "Design System"],
  ];
  return (
    <header className="appbar on-dark">
      <div className="wrap appbar-in">
        <Logo small />
        <span className="appbar-title">{title}</span>
        <span className="chip beta">Public Beta</span>
        <nav className="appbar-links" aria-label="Product">
          {links.map(([k, h, t]) => <a key={k} href={h} aria-current={current === k ? "page" : undefined}>{t}</a>)}
          <a href="/">Home</a>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-in">
          <div>
            <a className="brand" href="/" style={{ color: "#fff" }}><img src="/logo.svg" alt="" width={34} height={34} /><span>Shadow AI Guard</span></a>
            <p style={{ marginTop: 12, maxWidth: "40ch" }}>Monitor the Data, Not the Person. Built by Ashzaeen Fatmi Khan and Mushtahir Kabir as an Honors project. Public Beta.</p>
          </div>
          <div>
            <h4>Product</h4>
            <ul>
              <li><a href="/demo">Live Demo</a></li>
              <li><a href="/admin?sample=1">Admin Console (Sample Week)</a></li>
              <li><a href="/setup">Setup Guide</a></li>
              <li><a href="/downloads/shadow-ai-guard-extension.zip" download>Download the Extension</a></li>
            </ul>
          </div>
          <div>
            <h4>Project</h4>
            <ul>
              <li><a href="https://github.com/ashzaeen/Shadow-AI-Guard">Source on GitHub</a></li>
              <li><a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/docs/threat-model.md">Threat Model and Known Limits</a></li>
              <li><a href="/design">Design System</a></li>
              <li><a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/LICENSE">MIT License</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-base">
          <span>Demo data is synthetic. No customer, user or usage figures are claimed anywhere on this site.</span>
          <span>Your demo messages are checked in your browser. Only counts are logged.</span>
        </div>
      </div>
    </footer>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button className="btn ghost small" type="button" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      <Icon.Copy /> {done ? "Copied" : label}
    </button>
  );
}
