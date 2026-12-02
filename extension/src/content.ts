import { DEFAULT_POLICY, parsePolicy, type Policy } from "@shadowguard/policy";
import { pickAdapter } from "./adapters";
import { installGuard } from "./guard";

const adapter = pickAdapter(location.hostname, location.pathname);

if (adapter) {
  // Lets the hosted sandbox know the real extension is here, so its built-in demo guard stays off.
  document.documentElement.dataset.shadowguardExtension = "1";
  // Until the admin policy arrives (or if the backend is down) we fall back to the safe default.
  let policy: Policy = DEFAULT_POLICY;
  const refresh = () =>
    chrome.runtime
      .sendMessage({ type: "getPolicy" })
      .then((p) => { const x = parsePolicy(p); if (x) policy = x; })
      .catch(() => {});
  refresh();
  setInterval(refresh, 10_000); // dashboard rule changes reach open pages within seconds
  document.addEventListener("focusin", () => void refresh(), true);

  installGuard({
    doc: document,
    adapter,
    getPolicy: () => policy,
    report: (items) => {
      chrome.runtime.sendMessage({ type: "event", site: adapter.id, items }).catch(() => {});
    },
  });
}
