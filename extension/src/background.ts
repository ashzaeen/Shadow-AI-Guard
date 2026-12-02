import { DEFAULT_POLICY, parsePolicy, validateEvent, type Policy, type ShadowEvent } from "@shadowguard/policy";

// Set at build time (DASHBOARD_URL); local builds talk to the local dashboard.
declare const __DASHBOARD_URL__: string | undefined;
const DEFAULT_BACKEND = typeof __DASHBOARD_URL__ === "string" ? __DASHBOARD_URL__ : "http://localhost:3000";
const RECENT_MAX = 50;
const OUTBOX_MAX = 200;

async function backend(): Promise<string> {
  const { backendUrl } = await chrome.storage.local.get("backendUrl");
  return typeof backendUrl === "string" ? backendUrl : DEFAULT_BACKEND;
}

async function userId(): Promise<string> {
  const { userId } = await chrome.storage.local.get("userId");
  if (typeof userId === "string") return userId;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  await chrome.storage.local.set({ userId: id });
  return id;
}

async function getPolicy(): Promise<Policy> {
  try {
    const res = await fetch((await backend()) + "/api/policy", { signal: AbortSignal.timeout(3000) });
    const p = res.ok ? parsePolicy(await res.json()) : null;
    if (p) {
      await chrome.storage.local.set({ policy: p });
      return p;
    }
  } catch { /* offline: fall through */ }
  const { policy } = await chrome.storage.local.get("policy");
  return parsePolicy(policy) ?? DEFAULT_POLICY;
}

async function flushOutbox() {
  const { outbox = [] } = (await chrome.storage.local.get("outbox")) as { outbox?: ShadowEvent[] };
  if (!outbox.length) return;
  try {
    const res = await fetch((await backend()) + "/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(outbox),
      signal: AbortSignal.timeout(5000),
    });
    // 4xx means the server will never accept these; drop them. Otherwise keep for retry.
    if (res.ok || (res.status >= 400 && res.status < 500)) await chrome.storage.local.set({ outbox: [] });
  } catch { /* try again later */ }
}

async function handleEvent(msg: { site: string; items: Array<Record<string, unknown>> }) {
  const uid = await userId();
  const events: ShadowEvent[] = [];
  for (const it of msg.items ?? []) {
    const ev = validateEvent({
      ts: Date.now(), site: msg.site, category: it.category, subtype: it.subtype,
      action: it.action, count: it.count, userId: uid,
    });
    if (ev) events.push(ev);
  }
  if (!events.length) return;
  const { recent = [], outbox = [] } = (await chrome.storage.local.get(["recent", "outbox"])) as {
    recent?: ShadowEvent[]; outbox?: ShadowEvent[];
  };
  await chrome.storage.local.set({
    recent: [...events, ...recent].slice(0, RECENT_MAX), // local copy for the transparency page
    outbox: [...outbox, ...events].slice(-OUTBOX_MAX),
  });
  await flushOutbox();
}

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (msg?.type === "getPolicy") { getPolicy().then(send); return true; }
  if (msg?.type === "event") { handleEvent(msg).then(() => send(true)); return true; }
  return false;
});

chrome.runtime.onInstalled.addListener(() => { void userId(); });
chrome.runtime.onStartup.addListener(() => { void flushOutbox(); });
