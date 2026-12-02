"use client";
import { useState } from "react";
import { Icon, StateBadge } from "./icons";
export { Icon, StateBadge };

export function Logo() {
  return (
    <a className="brand" href="/" aria-label="Shadow AI Guard home">
      <img src="/logo.svg" alt="" width={32} height={32} />
      <span>Shadow AI Guard</span>
    </a>
  );
}

/** Masthead nav: the wordmark centred over the page, destinations to its left, the job's action to its right. */
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const links: Array<[string, string]> = [["#how", "How It Works"], ["#outcomes", "Three Outcomes"], ["#logged", "What Is Logged"], ["#limits", "Known Limits"]];
  return (
    <header className="nav">
      <div className="container nav-in">
        <Logo />
        <div className="nav-left">
          <span className="chip beta" title="Works end to end. Known limits are listed on this page.">Public Beta</span>
          {links.slice(0, 3).map(([h, t]) => <a key={h} href={h}>{t}</a>)}
        </div>
        <div className="nav-right">
          <a className="nav-link" href="/admin?sample=1">Admin Console</a>
          <a className="btn small" href="/demo">Try the Live Demo</a>
          <button className="btn ghost small nav-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>Menu</button>
        </div>
        <nav id="site-menu" className={`nav-menu ${open ? "open" : ""}`} aria-label="Main">
          {links.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
          <a href="/admin?sample=1">Admin Console</a>
        </nav>
      </div>
    </header>
  );
}

export function AppBar({ title, current }: { title: string; current: "demo" | "admin" | "setup" | "design" }) {
  const links: Array<[string, string, string]> = [
    ["demo", "/demo", "Live Demo"], ["admin", "/admin", "Admin Console"], ["setup", "/setup", "Setup Guide"],
  ];
  return (
    <header className="appbar">
      <div className="container appbar-in">
        <Logo />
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

/** Statement footer: one closing sentence set large, the links beneath. */
export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-statement">
          <p>Monitor the Data, Not the Person.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="/demo">Live Demo</a>
          <a href="/admin?sample=1">Admin Console (Sample Week)</a>
          <a href="/setup">Setup Guide</a>
          <a href="/downloads/shadow-ai-guard-extension.zip" download>Download the Extension</a>
          <a href="https://github.com/ashzaeen/Shadow-AI-Guard">Source on GitHub</a>
          <a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/docs/threat-model.md">Threat Model and Known Limits</a>
          <a href="https://github.com/ashzaeen/Shadow-AI-Guard/blob/main/LICENSE">MIT License</a>
        </nav>
        <div className="footer-base">
          <span>Built by Ashzaeen Fatmi Khan and Mushtahir Kabir as an Honors project. Public Beta.</span>
          <span>Demo data is synthetic. Your demo messages are checked in your browser, and only counts are logged.</span>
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
