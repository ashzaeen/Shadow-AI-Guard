/**
 * Site adapters. Third-party chat pages change their markup (and increasingly use obfuscated class names),
 * so each adapter tries, in order:
 *   1. the selectors we last saw on that site (hints), then
 *   2. semantic detection: the focused chat box, or the best visible multi-line editable on the page,
 *      and the nearest button whose label says "send".
 * Only site-specific hints live here; the heuristics are shared.
 */
export interface Adapter {
  id: string; // goes into events as `site`
  input(doc: Document): HTMLElement | null;
  /** The send button belonging to `input` (or the page's chat box when omitted). */
  sendButton(doc: Document, input?: HTMLElement | null): HTMLElement | null;
}

export interface SiteHints {
  id: string;
  inputs: string[];
  sends: string[];
  /** Use semantic detection when the hints find nothing. Default true. */
  heuristics?: boolean;
}

const EDITABLE = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"], [role="textbox"]';
const SEND_LABEL = /\b(send|submit)\b/i;
const NOT_SEND = /\b(stop|cancel|attach|upload|dictat|voice|record|microphone|mic|search|settings|scroll|dismiss)\b/i;
const CHATTY = /\b(ask|message|prompt|chat|reply|type)\b/i;

export function isVisible(el: Element): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function firstVisible(doc: Document, selectors: string[]): HTMLElement | null {
  let any: HTMLElement | null = null;
  for (const s of selectors) {
    for (const el of Array.from(doc.querySelectorAll<HTMLElement>(s))) {
      if (isVisible(el)) return el;
      any ??= el;
    }
  }
  return any; // not laid out (e.g. in tests): still usable
}

function editableRoot(el: Element | null): HTMLElement | null {
  const e = el?.closest<HTMLElement>(EDITABLE) ?? null;
  if (!e) return null;
  if (e.tagName === "INPUT") return null;
  // for nested contenteditables, prefer the outermost editable host
  let root = e;
  for (let p = e.parentElement?.closest<HTMLElement>(EDITABLE); p; p = p.parentElement?.closest<HTMLElement>(EDITABLE)) root = p;
  return root;
}

function labelOf(b: Element): string {
  return [b.getAttribute("aria-label"), b.getAttribute("title"), b.getAttribute("data-testid"), b.getAttribute("data-test-id")]
    .filter(Boolean).join(" ");
}

/** Nearest send-like button to the chat box: climbs a few ancestors and takes the first match. */
function findSendNear(input: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = input;
  for (let i = 0; node && i < 8; i++, node = node.parentElement) {
    // Once an ancestor holds more than one visible editable, a button inside it could belong to another box.
    if (Array.from(node.querySelectorAll<HTMLElement>(EDITABLE)).filter(isVisible).length > 1) return null;
    const buttons = Array.from(node.querySelectorAll<HTMLElement>('button, [role="button"], input[type="submit"]'));
    const hit = buttons.find((b) => {
      if (b.closest("#shadowguard-banner-host")) return false;
      const l = labelOf(b);
      return (SEND_LABEL.test(l) && !NOT_SEND.test(l)) || (b.tagName === "BUTTON" && b.getAttribute("type") === "submit" && !NOT_SEND.test(l));
    });
    if (hit) return hit;
  }
  return null;
}

function score(el: HTMLElement): number {
  const r = el.getBoundingClientRect();
  const hint = [el.getAttribute("aria-label"), el.getAttribute("placeholder"), el.getAttribute("data-placeholder")].join(" ");
  return r.width * r.height + (CHATTY.test(hint) ? 50_000 : 0) + (el.tagName === "TEXTAREA" || el.isContentEditable ? 5_000 : 0);
}

export function createAdapter(h: SiteHints): Adapter {
  const heuristics = h.heuristics !== false;
  const adapter: Adapter = {
    id: h.id,
    input(doc) {
      const byHint = firstVisible(doc, h.inputs);
      if (byHint && isVisible(byHint)) {
        // If the user is typing in a different obvious chat box, prefer what has focus.
        const active = editableRoot(doc.activeElement);
        if (!heuristics || !active || active === byHint || active.contains(byHint) || byHint.contains(active)) return byHint;
      }
      if (!heuristics) return byHint;
      const active = editableRoot(doc.activeElement);
      if (active && isVisible(active)) {
        const r = active.getBoundingClientRect();
        if (findSendNear(active) || (r.width >= 300 && r.height >= 24)) return active;
      }
      if (byHint) return byHint;
      const candidates = Array.from(doc.querySelectorAll<HTMLElement>(EDITABLE))
        .filter((e) => e.tagName !== "INPUT" && isVisible(e) && !e.closest("#shadowguard-banner-host") && editableRoot(e) === e && findSendNear(e))
        .sort((a, b) => score(b) - score(a));
      return candidates[0] ?? null;
    },
    sendButton(doc, input) {
      const box = input ?? adapter.input(doc);
      const byHint = firstVisible(doc, h.sends);
      if (byHint && isVisible(byHint)) return byHint;
      if (box && heuristics) {
        const near = findSendNear(box);
        if (near) return near;
      }
      return byHint;
    },
  };
  return adapter;
}

// Hints reflect what each site looked like when last checked (see README, "Site adapters").
export const chatgpt = createAdapter({
  id: "chatgpt",
  inputs: ["#prompt-textarea", "textarea#mobile-composer-prompt", 'textarea[aria-label*="ChatGPT"]'],
  sends: ['button[data-testid="send-button"]', 'button[aria-label="Send message"]', 'button[aria-label="Send prompt"]'],
});

export const claude = createAdapter({
  id: "claude",
  inputs: ['div.ProseMirror[contenteditable="true"]', '[contenteditable="true"][role="textbox"]'],
  sends: ['button[aria-label="Send message"]', 'button[aria-label="Send Message"]'],
});

export const gemini = createAdapter({
  id: "gemini",
  inputs: ["rich-textarea .ql-editor", 'div.ql-editor[contenteditable="true"]', '[role="textbox"][aria-label*="Gemini"]'],
  sends: ['button[aria-label="Send message"]', "button.send-button"],
});

export const sandbox = createAdapter({ id: "sandbox", inputs: ["#prompt"], sends: ["#send"], heuristics: false });

// The dashboard this build reports to (set at build time); its /sandbox page is the test chat.
declare const __DASHBOARD_URL__: string | undefined;
const DASHBOARD_HOST = typeof __DASHBOARD_URL__ === "string" ? new URL(__DASHBOARD_URL__).hostname : "localhost";

export function pickAdapter(host: string, path: string, dashboardHost: string = DASHBOARD_HOST): Adapter | null {
  if (host === "chatgpt.com" || host === "chat.openai.com") return chatgpt;
  if (host === "claude.ai") return claude;
  if (host === "gemini.google.com") return gemini;
  if ((host === "localhost" || host === dashboardHost) && (path.startsWith("/sandbox") || path.startsWith("/demo"))) return sandbox;
  return null;
}
