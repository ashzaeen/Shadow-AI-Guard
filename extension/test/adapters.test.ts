// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { chatgpt, claude, gemini, sandbox, pickAdapter } from "../src/adapters";

const realRect = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  // jsdom has no layout. Treat everything as visible unless marked.
  Element.prototype.getBoundingClientRect = function (this: Element) {
    if (this.hasAttribute("data-hidden")) return { width: 0, height: 0 } as DOMRect;
    if (this.hasAttribute("data-small")) return { width: 120, height: 20 } as DOMRect;
    return { width: 400, height: 60 } as DOMRect;
  };
});
afterEach(() => { Element.prototype.getBoundingClientRect = realRect; document.body.innerHTML = ""; });

const html = (s: string) => { document.body.innerHTML = s; };
const label = (el: Element | null) => el?.getAttribute("aria-label");

describe("hints match the pages as last inspected", () => {
  it("ChatGPT: textarea#mobile-composer-prompt + 'Send message' submit button", () => {
    html(`<form><textarea id="mobile-composer-prompt" aria-label="Chat with ChatGPT" placeholder="Ask ChatGPT"></textarea>
      <button type="button" aria-label="Add files and more"></button><button type="button" aria-label="Start dictation"></button>
      <button type="submit" aria-label="Send message"></button></form>`);
    const input = chatgpt.input(document)!;
    expect(input.id).toBe("mobile-composer-prompt");
    expect(label(chatgpt.sendButton(document, input))).toBe("Send message");
  });
  it("ChatGPT: the older #prompt-textarea layout", () => {
    html(`<form><div id="prompt-textarea" contenteditable="true"></div><button data-testid="send-button"></button></form>`);
    expect(chatgpt.input(document)!.id).toBe("prompt-textarea");
    expect(chatgpt.sendButton(document)!.getAttribute("data-testid")).toBe("send-button");
  });
  it("Gemini: .ql-editor textbox + 'Send message'", () => {
    html(`<rich-textarea><div class="ql-editor textarea" role="textbox" contenteditable="true" aria-label="Enter a prompt for Gemini"></div></rich-textarea>
      <button aria-label="Upload & tools"></button><button aria-label="Dictate"></button><button aria-label="Send message"></button>`);
    expect(gemini.input(document)!.classList.contains("ql-editor")).toBe(true);
    expect(label(gemini.sendButton(document))).toBe("Send message");
  });
  it("Claude: ProseMirror editor + 'Send message'", () => {
    html(`<fieldset><div class="ProseMirror" contenteditable="true" role="textbox"><p></p></div><button aria-label="Send message"></button></fieldset>`);
    expect(claude.input(document)!.classList.contains("ProseMirror")).toBe(true);
    expect(label(claude.sendButton(document))).toBe("Send message");
  });
  it("sandbox uses explicit selectors", () => {
    html(`<textarea id="prompt"></textarea><button id="send">Send</button>`);
    expect(sandbox.input(document)!.id).toBe("prompt");
    expect(sandbox.sendButton(document)!.id).toBe("send");
  });
});

describe("semantic fallback when a site renames everything", () => {
  const renamed = `<header><div contenteditable="true" role="textbox" aria-label="Search chats" data-small></div></header>
    <main><div class="x1a2b3"><div class="x9z" contenteditable="true" role="textbox" aria-label="Message the assistant"></div>
    <button class="y1" aria-label="Attach file"></button><button class="y2" aria-label="Send"></button></div></main>`;

  it("finds the chat box and its send button without any known selector", () => {
    html(renamed);
    const input = chatgpt.input(document)!;
    expect(label(input)).toBe("Message the assistant");
    expect(label(chatgpt.sendButton(document, input))).toBe("Send");
  });
  it("does not pair a search box with the chat's send button", () => {
    html(renamed);
    (document.querySelector('[aria-label="Search chats"]') as HTMLElement).focus();
    expect(label(chatgpt.input(document))).toBe("Message the assistant");
  });
  it("prefers the box the user is typing in when it has its own send button", () => {
    html(`<div><div contenteditable="true" role="textbox" aria-label="Message A"></div><button aria-label="Send"></button></div>`);
    const a = document.querySelector<HTMLElement>('[aria-label="Message A"]')!;
    a.focus();
    expect(chatgpt.input(document)).toBe(a);
  });
  it("ignores 'stop', 'dictate' and 'attach' buttons", () => {
    html(`<div><textarea aria-label="Ask me"></textarea><button aria-label="Stop generating"></button><button aria-label="Dictate"></button><button type="submit" aria-label="Send prompt"></button></div>`);
    const input = chatgpt.input(document)!;
    expect(label(chatgpt.sendButton(document, input))).toBe("Send prompt");
  });
  it("returns null on pages without a chat box", () => {
    html(`<p>Nothing here</p><input type="search">`);
    expect(chatgpt.input(document)).toBeNull();
  });
  it("skips hidden boxes (e.g. the unused mobile composer)", () => {
    html(`<div><textarea id="mobile-composer-prompt" data-hidden></textarea></div>
      <div><div id="prompt-textarea" contenteditable="true" aria-label="Ask ChatGPT"></div><button aria-label="Send message"></button></div>`);
    expect(chatgpt.input(document)!.id).toBe("prompt-textarea");
  });
});

describe("pickAdapter", () => {
  it("maps hosts", () => {
    expect(pickAdapter("chatgpt.com", "/")!.id).toBe("chatgpt");
    expect(pickAdapter("claude.ai", "/new")!.id).toBe("claude");
    expect(pickAdapter("gemini.google.com", "/app")!.id).toBe("gemini");
    expect(pickAdapter("localhost", "/sandbox/index.html")!.id).toBe("sandbox");
    expect(pickAdapter("example.com", "/")).toBeNull();
  });
  it("treats the built-for dashboard host as the sandbox, and only its /sandbox page", () => {
    expect(pickAdapter("my-app.vercel.app", "/sandbox/index.html", "my-app.vercel.app")!.id).toBe("sandbox");
    expect(pickAdapter("my-app.vercel.app", "/", "my-app.vercel.app")).toBeNull();
    expect(pickAdapter("other.vercel.app", "/sandbox/index.html", "my-app.vercel.app")).toBeNull();
  });
});
