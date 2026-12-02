(() => {
  if (window.__sgHooked) return; window.__sgHooked = true;
  window.__bodies = [];
  const rec = (b) => { try { if (typeof b === "string") window.__bodies.push(b); else if (b instanceof URLSearchParams) window.__bodies.push(b.toString()); else if (b instanceof FormData) window.__bodies.push([...b.entries()].map(([k, v]) => k + "=" + v).join("&")); else if (b && b.byteLength !== undefined) window.__bodies.push(new TextDecoder().decode(b)); } catch {} };
  const f = window.fetch; window.fetch = function (input, init) { try { rec(init && init.body); if (input instanceof Request) input.clone().text().then((t) => window.__bodies.push(t)).catch(() => {}); } catch {} return f.apply(this, arguments); };
  const s = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (b) { rec(b); return s.apply(this, arguments); };
})();

// Records text that appears OUTSIDE editable fields (i.e. content the site itself rendered), before the extension restores it.
(() => {
  window.__seen = {};
  const MARKERS = ["[EMAIL_1]", "Say hello in three words"];
  const editable = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return !!(e && e.closest('textarea, input, [contenteditable="true"], [contenteditable=""], [role="textbox"], #shadowguard-banner-host')); };
  const scan = (n) => {
    if (n.nodeType === 3) { const v = n.nodeValue || ""; for (const m of MARKERS) if (v.includes(m) && !editable(n)) window.__seen[m] = true; return; }
    if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); let t; while ((t = w.nextNode())) scan(t); }
  };
  new MutationObserver((ms) => { for (const m of ms) { scan(m.target); m.addedNodes.forEach(scan); } }).observe(document, { subtree: true, childList: true, characterData: true });
})();
