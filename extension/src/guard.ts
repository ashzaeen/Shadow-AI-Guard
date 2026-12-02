import { detect } from "@shadowguard/detector";
import { evaluate, Redactor, type Action, type Policy } from "@shadowguard/policy";
import type { Category } from "@shadowguard/detector";
import type { Adapter } from "./adapters";
import { getText, insertAtSelection, setText } from "./dom";
import { showBanner } from "./banner";

export interface ReportItem {
  category: Category;
  subtype: string;
  action: Action;
  count: number;
}

export interface GuardDeps {
  doc: Document;
  adapter: Adapter;
  getPolicy: () => Policy;
  /** Receives metadata only: types and counts, never text. */
  report: (items: ReportItem[]) => void;
}

type Decision = ReturnType<typeof evaluate>;

const NO_RESTORE = 'textarea, input, script, style, [contenteditable="true"], [contenteditable=""], [role="textbox"], #shadowguard-banner-host, [data-shadowguard-ignore]';

function toItems(dec: Decision): ReportItem[] {
  const m = new Map<string, ReportItem>();
  for (const f of dec.findings) {
    const key = f.category + "|" + f.subtype;
    const it = m.get(key) ?? { category: f.category, subtype: f.subtype, action: dec.action!, count: 0 };
    it.count++;
    m.set(key, it);
  }
  return [...m.values()];
}

function describe(dec: Decision): string {
  const c = new Map<string, number>();
  for (const f of dec.findings) c.set(f.category, (c.get(f.category) ?? 0) + 1);
  const names: Record<string, string> = { personal: "personal data", secret: "secrets or credentials", code: "source code" };
  return [...c.entries()].map(([k, n]) => `${n} ${names[k] ?? k}`).join(", ");
}

/** Wires paste/submit interception and reply restoration. Returns an uninstall function. */
export function installGuard(d: GuardDeps) {
  const { doc, adapter } = d;
  const redactor = new Redactor();
  let bypass = false;

  const within = (el: HTMLElement | null, t: EventTarget | null) =>
    !!el && t instanceof Node && (el === t || el.contains(t));
  const inInput = (t: EventTarget | null) => within(adapter.input(doc), t);
  const inSend = (t: EventTarget | null) => within(adapter.sendButton(doc, adapter.input(doc)), t);

  function scan(text: string): Decision {
    const p = d.getPolicy();
    return evaluate(detect(text, { markers: p.markers }), p);
  }

  function submitNow() {
    bypass = true;
    try {
      const b = adapter.sendButton(doc, adapter.input(doc));
      if (b) b.click();
      else adapter.input(doc)?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    } finally {
      bypass = false;
    }
  }

  /** Returns true if the submission may proceed right now. */
  function gate(): boolean {
    if (bypass) return true;
    const input = adapter.input(doc);
    if (!input) return true;
    const text = getText(input);
    if (!text.trim()) return true;
    const dec = scan(text);
    if (!dec.action) return true;
    d.report(toItems(dec));

    if (dec.action === "block") {
      showBanner(doc, {
        kind: "block",
        title: "Message Blocked",
        detail: `Your message contains ${describe(dec)}. Remove it and try again. Your company's policy does not allow sending this to AI tools.`,
      });
      return false;
    }
    if (dec.action === "redact") {
      const r = redactor.redact(text, dec.toRedact);
      setText(input, r.text);
      showBanner(doc, {
        kind: "redact",
        title: "Sensitive Data Replaced",
        detail: `${r.replaced} item(s) were swapped for placeholders before sending. The AI never sees the real values, and answers are restored for you here.`,
      });
      setTimeout(submitNow, 30);
      return false;
    }
    showBanner(doc, {
      kind: "warn",
      title: "Check Before Sending",
      detail: `Your message appears to contain ${describe(dec)}.`,
      actions: [{ label: "Send Anyway", onClick: submitNow }, { label: "Go Back and Edit", onClick: () => {} }],
    });
    return false;
  }

  const stop = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || bypass || !inInput(e.target)) return;
    if (!gate()) stop(e);
  };
  const onClick = (e: Event) => {
    if (bypass || !inSend(e.target)) return;
    if (!gate()) stop(e);
  };
  const onPaste = (e: ClipboardEvent) => {
    if (!inInput(e.target)) return;
    const text = e.clipboardData?.getData("text/plain");
    if (!text) return;
    const dec = scan(text);
    if (!dec.action) return;
    const input = adapter.input(doc)!;
    if (dec.action === "block") {
      stop(e);
      d.report(toItems(dec));
      showBanner(doc, { kind: "block", title: "Paste Blocked", detail: `The pasted text contains ${describe(dec)}, which your company's policy does not allow in AI tools.` });
    } else if (dec.action === "redact") {
      stop(e);
      d.report(toItems(dec));
      const r = redactor.redact(text, dec.toRedact);
      insertAtSelection(input, r.text);
      showBanner(doc, { kind: "redact", title: "Pasted With Redaction", detail: `${r.replaced} sensitive item(s) were replaced with placeholders.` });
    } else {
      showBanner(doc, { kind: "warn", title: "Heads Up", detail: `The pasted text appears to contain ${describe(dec)}.` });
    }
  };

  const onSubmit = (e: Event) => {
    if (bypass) return;
    const input = adapter.input(doc);
    if (!input || !(e.target instanceof Node) || !e.target.contains(input)) return;
    if (!gate()) stop(e);
  };

  const restoreNode = (n: Node) => {
    if (!redactor.size) return;
    if (n.nodeType === 3) {
      // Restore anywhere on the page except inside editable fields, so it does not depend on a site's reply markup.
      const el = n.parentElement;
      const v = n.nodeValue ?? "";
      if (el && v.includes("[") && !el.closest(NO_RESTORE)) {
        const r = redactor.restore(v);
        if (r !== v) n.nodeValue = r;
      }
    } else if (n.nodeType === 1) {
      const w = doc.createTreeWalker(n, 4);
      let t: Node | null;
      while ((t = w.nextNode())) restoreNode(t);
    }
  };
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") restoreNode(m.target);
      else m.addedNodes.forEach(restoreNode);
    }
  });
  mo.observe(doc.body, { childList: true, subtree: true, characterData: true });

  doc.addEventListener("keydown", onKey, true);
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("paste", onPaste, true);
  doc.addEventListener("submit", onSubmit, true);

  return {
    redactor,
    uninstall() {
      doc.removeEventListener("keydown", onKey, true);
      doc.removeEventListener("click", onClick, true);
      doc.removeEventListener("paste", onPaste, true);
      doc.removeEventListener("submit", onSubmit, true);
      mo.disconnect();
    },
  };
}
