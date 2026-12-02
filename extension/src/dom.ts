type TextEl = HTMLTextAreaElement | HTMLInputElement;

const isTextControl = (el: Element): el is TextEl =>
  el.tagName === "TEXTAREA" || el.tagName === "INPUT";

function fireInput(el: Element, data: string | null, type: string) {
  const win = el.ownerDocument.defaultView!;
  el.dispatchEvent(new win.InputEvent("input", { bubbles: true, inputType: type, data }));
}

export function getText(el: HTMLElement): string {
  if (isTextControl(el)) return el.value;
  return (el as any).innerText ?? el.textContent ?? "";
}

/** Replace the whole contents of the input (works for textareas and contenteditable editors). */
export function setText(el: HTMLElement, text: string) {
  const doc = el.ownerDocument;
  el.focus();
  if (isTextControl(el)) {
    const proto = Object.getPrototypeOf(el);
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, text); else el.value = text;
    fireInput(el, text, "insertReplacementText");
    return;
  }
  const sel = doc.defaultView!.getSelection();
  const range = doc.createRange();
  range.selectNodeContents(el);
  sel?.removeAllRanges();
  sel?.addRange(range);
  const ok = typeof doc.execCommand === "function" && doc.execCommand("insertText", false, text);
  if (!ok) {
    el.textContent = text;
    fireInput(el, text, "insertReplacementText");
  }
}

/** Insert text at the caret / over the selection (used for redacted pastes). */
export function insertAtSelection(el: HTMLElement, text: string) {
  const doc = el.ownerDocument;
  el.focus();
  if (isTextControl(el)) {
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    el.setRangeText(text, s, e, "end");
    fireInput(el, text, "insertFromPaste");
    return;
  }
  const ok = typeof doc.execCommand === "function" && doc.execCommand("insertText", false, text);
  if (!ok) {
    el.append(text);
    fireInput(el, text, "insertFromPaste");
  }
}
