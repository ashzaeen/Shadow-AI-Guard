export type BannerKind = "block" | "redact" | "warn";

export interface BannerOptions {
  kind: BannerKind;
  title: string;
  detail: string;
  actions?: Array<{ label: string; onClick: () => void }>;
  /** ms before auto-dismiss; 0 = stay until dismissed. */
  autoHideMs?: number;
}

const COLORS: Record<BannerKind, string> = { block: "#b3261e", redact: "#1a6b3c", warn: "#8a5a00" };
const HOST_ID = "shadowguard-banner-host";

/** Shows a small notice in a shadow root so the page's CSS can't break it. It never shows detected values. */
export function showBanner(doc: Document, o: BannerOptions): () => void {
  doc.getElementById(HOST_ID)?.remove();
  const host = doc.createElement("div");
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: "closed" });
  const style = doc.createElement("style");
  style.textContent = `
    :host{color-scheme:light}
    .box{color-scheme:light;position:fixed;top:16px;right:16px;z-index:2147483647;max-width:360px;font:14px/1.4 system-ui,sans-serif;
      background:#fff;color:#1c1b1f;border:1px solid #ddd;border-left:6px solid ${COLORS[o.kind]};
      border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.2);padding:12px 14px}
    .t{font-weight:600;margin-bottom:4px}.d{margin-bottom:8px}.f{font-size:11px;color:#666;margin-top:6px}
    button{font:inherit;margin-right:8px;padding:4px 10px;border-radius:6px;border:1px solid #888;background:#f4f4f4;color:#1c1b1f;cursor:pointer}
    button.p{background:${COLORS[o.kind]};color:#fff;border-color:${COLORS[o.kind]}}`;
  const box = doc.createElement("div");
  box.className = "box";
  box.setAttribute("role", "alert");
  const t = doc.createElement("div"); t.className = "t"; t.textContent = "Shadow AI Guard: " + o.title;
  const d = doc.createElement("div"); d.className = "d"; d.textContent = o.detail;
  box.append(t, d);
  const close = () => host.remove();
  for (const a of o.actions ?? []) {
    const b = doc.createElement("button");
    b.textContent = a.label;
    if (a.label.toLowerCase().includes("send")) b.className = "p";
    b.addEventListener("click", () => { close(); a.onClick(); });
    box.append(b);
  }
  const dismiss = doc.createElement("button");
  dismiss.textContent = "Dismiss";
  dismiss.addEventListener("click", close);
  box.append(dismiss);
  const f = doc.createElement("div"); f.className = "f";
  f.textContent = "Checked on your device. Only the type and count are logged, never the content.";
  box.append(f);
  root.append(style, box);
  doc.documentElement.append(host);
  const ms = o.autoHideMs ?? (o.actions?.length ? 0 : 7000);
  if (ms) setTimeout(close, ms);
  return close;
}
