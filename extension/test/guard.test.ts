// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from "vitest";
import { DEFAULT_POLICY, type Policy } from "@shadowguard/policy";
import { installGuard, type ReportItem } from "../src/guard";
import { sandbox } from "../src/adapters";

const wait = (ms = 80) => new Promise((r) => setTimeout(r, ms));
const EMAIL = "jane.doe@example.com";
const AWS = "AKIAIOSFODNN7EXAMPLE";

let sent: string[];
let reports: ReportItem[][];
let guard: ReturnType<typeof installGuard>;
let policy: Policy;

function setup(p: Policy = DEFAULT_POLICY) {
  policy = p;
  document.body.innerHTML = `<textarea id="prompt"></textarea><button id="send">Send</button><div id="log"></div>`;
  document.getElementById("document-host")?.remove();
  sent = []; reports = [];
  const prompt = document.getElementById("prompt") as HTMLTextAreaElement;
  document.getElementById("send")!.addEventListener("click", () => {
    sent.push(prompt.value);
    const reply = document.createElement("div");
    reply.className = "assistant-msg";
    reply.textContent = "Noted: " + prompt.value;
    document.getElementById("log")!.append(reply);
    prompt.value = "";
  });
  guard?.uninstall();
  guard = installGuard({ doc: document, adapter: sandbox, getPolicy: () => policy, report: (i) => reports.push(i) });
}
const type = (t: string) => ((document.getElementById("prompt") as HTMLTextAreaElement).value = t);
const click = () => document.getElementById("send")!.click();

describe("guard", () => {
  beforeEach(() => setup());

  it("lets clean text through untouched and reports nothing", async () => {
    type("Summarize our meeting notes");
    click(); await wait();
    expect(sent).toEqual(["Summarize our meeting notes"]);
    expect(reports).toEqual([]);
  });

  it("blocks secrets and reports metadata only", async () => {
    type("key is " + AWS);
    click(); await wait();
    expect(sent).toEqual([]);
    expect(reports[0][0]).toMatchObject({ category: "secret", subtype: "aws_key", action: "block", count: 1 });
    expect(JSON.stringify(reports)).not.toContain(AWS);
  });

  it("redacts personal data, sends placeholders, restores the reply", async () => {
    type("email " + EMAIL + " please");
    click(); await wait();
    expect(sent).toEqual(["email [EMAIL_1] please"]);
    expect(sent[0]).not.toContain(EMAIL);
    await wait();
    const reply = document.querySelector(".assistant-msg")!;
    expect(reply.textContent).toBe("Noted: email " + EMAIL + " please");
    expect(JSON.stringify(reports)).not.toContain("jane");
  });

  it("restores placeholders on the page but never inside elements marked data-shadowguard-ignore", async () => {
    document.body.insertAdjacentHTML("beforeend", '<div id="panel" data-shadowguard-ignore></div>');
    type("email " + EMAIL);
    click(); await wait();
    const add = (id: string) => { const d = document.createElement("div"); d.id = id; d.textContent = "saw [EMAIL_1]"; return d; };
    document.body.append(add("plain"));
    document.getElementById("panel")!.append(add("inside"));
    await wait();
    expect(document.getElementById("plain")!.textContent).toBe("saw " + EMAIL);
    expect(document.getElementById("inside")!.textContent).toBe("saw [EMAIL_1]");
  });

  it("warn mode holds the message until the user confirms", async () => {
    setup({ ...DEFAULT_POLICY, actions: { personal: "warn", secret: "warn", code: "warn" } });
    type("email " + EMAIL);
    click(); await wait();
    expect(sent).toEqual([]);
    const host = document.getElementById("shadowguard-banner-host");
    expect(host).not.toBeNull();
  });

  it("blocks Enter key the same as the button", async () => {
    type("key " + AWS);
    const ev = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    document.getElementById("prompt")!.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });

  it("redacts pasted text and blocks pasted secrets", () => {
    const el = document.getElementById("prompt") as HTMLTextAreaElement;
    const paste = (t: string) => {
      const ev: any = new Event("paste", { bubbles: true, cancelable: true });
      ev.clipboardData = { getData: () => t };
      el.dispatchEvent(ev);
      return ev as Event;
    };
    const e1 = paste("contact " + EMAIL);
    expect(e1.defaultPrevented).toBe(true);
    expect(el.value).toBe("contact [EMAIL_1]");
    const e2 = paste(AWS);
    expect(e2.defaultPrevented).toBe(true);
    expect(el.value).toBe("contact [EMAIL_1]");
  });

  it("uses admin-defined markers", async () => {
    setup({ ...DEFAULT_POLICY, markers: ["project falcon"], actions: { personal: "redact", secret: "block", code: "block" } });
    type("about Project Falcon launch");
    click(); await wait();
    expect(sent).toEqual([]);
    expect(reports[0][0]).toMatchObject({ category: "code", subtype: "marker" });
  });
});
