"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { Icon } from "./ui";

const TRIES: Array<[string, string]> = [
  ["Personal Data", "Email jane.doe@example.com about invoice 4111 1111 1111 1111"],
  ["A Secret", "Our AWS key is AKIAIOSFODNN7EXAMPLE, please check it"],
  ["Source Code", "function total(items) {\n  const sum = items.reduce((a, b) => a + b.price, 0);\n  return sum;\n}"],
];

/**
 * The practice chat. Element ids (#prompt, #send, #log, #received, #guard-status) are the contract with the guard,
 * both the browser extension and the built-in demo guard, so they must not change.
 */
export default function DemoChat() {
  const prompt = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const received = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const [sent, setSent] = useState(0);

  function send() {
    const el = prompt.current, lg = log.current, rc = received.current;
    if (!el || !lg || !rc) return;
    const text = el.value;
    if (!text.trim()) return;
    el.value = "";
    if (first.current) { rc.textContent = ""; first.current = false; }
    setSent((n) => n + 1);
    const u = document.createElement("div"); u.className = "user-msg"; u.textContent = text; lg.append(u);
    const r = document.createElement("pre"); r.textContent = text; rc.append(r);
    // A fake assistant that echoes the message, including any placeholders it received.
    const a = document.createElement("div"); a.className = "assistant-msg"; lg.append(a);
    const reply = "Got it. You wrote: \"" + text + "\". Let me know if you want me to draft a response.";
    let i = 0;
    const node = document.createTextNode("");
    a.append(node);
    const t = setInterval(() => {
      node.data += reply.slice(i, i + 4); i += 4; lg.scrollTop = lg.scrollHeight;
      if (i >= reply.length) clearInterval(t);
    }, 25);
  }

  useEffect(() => {
    const el = prompt.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, []);

  function fill(text: string) {
    const el = prompt.current; if (!el) return;
    el.value = text; el.focus();
  }

  return (
    <div className="demo">
      <section className="panel chat" aria-label="Practice chat">
        <div className="chat-head">
          <h1>Practice Chat <span className="muted small" style={{ fontWeight: 400 }}>A fake AI. Nothing leaves your browser except counts.</span></h1>
          <p id="guard-status" data-shadowguard-ignore className="chip" style={{ whiteSpace: "normal" }}>Loading Guard…</p>
        </div>
        <div id="log" ref={log} aria-live="polite">
          {sent === 0 && <p className="chat-empty">No messages yet. Pick a sample below or type your own. Use fake data only.</p>}
        </div>
        <div className="chat-form">
          <div className="try" role="group" aria-label="Sample messages">
            <span className="muted">Try:</span>
            {TRIES.map(([label, text]) => (
              <button key={label} type="button" className="btn ghost small" onClick={() => fill(text)}>{label}</button>
            ))}
          </div>
          <label className="sr-only" htmlFor="prompt">Message</label>
          <textarea id="prompt" ref={prompt} rows={3} placeholder="Type or paste a message. Enter sends, Shift+Enter adds a line." />
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="small muted">Enter sends. Shift+Enter adds a line.</span>
            <button id="send" type="button" className="btn" onClick={send}>Send <Icon.Arrow /></button>
          </div>
        </div>
      </section>

      <aside className="side">
        <section className="tag" aria-label="What the AI provider received">
          <div className="tag-title"><span>What the AI Provider Received</span></div>
          <div id="received" className="received" ref={received} data-shadowguard-ignore><span className="tag-empty">Nothing yet. This is exactly what the AI would see.</span></div>
        </section>
        <section className="panel panel-pad">
          <h2 className="card-title">Change the Rules</h2>
          <p className="small muted">The guard reads the rules every few seconds. Edit them in the sample console: no token needed, and your changes stay in this browser. Switch Personal Data to Block, then send the same message again.</p>
          <div className="row" style={{ marginTop: 12 }}>
            <a className="btn small" href="/admin?sample=1">Open the Console <Icon.Arrow /></a>
            <a className="btn ghost small" href="/setup">Install the Extension</a>
          </div>
        </section>
      </aside>
      <Script src="/sandbox/demo-guard.js" strategy="afterInteractive" />
    </div>
  );
}
