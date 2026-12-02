import { DEFAULT_POLICY, parsePolicy, titleCase, type ShadowEvent } from "@shadowguard/policy";

const WHAT: Record<string, string> = {
  warn: "Warn You, You Decide",
  redact: "Replace With Placeholders",
  block: "Block the Message",
};
const LABEL: Record<string, string> = { personal: "Personal Data", secret: "Secrets & Credentials", code: "Source Code" };

function cell(text: string, tag = "td") {
  const c = document.createElement(tag);
  c.textContent = text;
  return c;
}
function row(cells: string[], head = false) {
  const tr = document.createElement("tr");
  for (const c of cells) tr.append(cell(c, head ? "th" : "td"));
  return tr;
}

async function render() {
  const { policy, recent = [] } = (await chrome.storage.local.get(["policy", "recent"])) as {
    policy?: unknown; recent?: ShadowEvent[];
  };
  const p = parsePolicy(policy) ?? DEFAULT_POLICY;

  const pt = document.getElementById("policy")!;
  pt.replaceChildren(row(["Data Type", "What Happens"], true));
  for (const c of ["personal", "secret", "code"] as const) pt.append(row([LABEL[c], WHAT[p.actions[c]]]));
  pt.append(row(["Smallest Group Shown to Admins", String(p.minGroupSize) + " people"]));

  const rt = document.getElementById("recent")!;
  rt.replaceChildren(row(["When", "Tool", "Type", "Action", "Items"], true));
  if (!recent.length) rt.append(row(["No Events Yet", "", "", "", ""]));
  for (const e of recent)
    rt.append(row([new Date(e.ts).toLocaleString(), titleCase(e.site), `${titleCase(e.category)} / ${titleCase(e.subtype)}`, titleCase(e.action), String(e.count)]));
}

document.getElementById("clear")!.addEventListener("click", async () => {
  await chrome.storage.local.set({ recent: [] });
  render();
});
render();
