/**
 * V6 close, A1: a deferred focus move yields to anything more recent (focus-later.ts). Vitest runs in node, with no DOM:
 * a small fake document and a frame queue the test runs by hand stand in for the browser's.
 */
import { describe, expect, it } from "vitest";
import { makeFocusLater, type FocusDocument } from "./focus-later";

class FakeElement {
  isConnected = true;
  constructor(
    private readonly doc: FakeDocument,
    readonly name: string,
  ) {}
  focus() {
    this.doc.activeElement = this;
  }
}

class FakeDocument implements FocusDocument {
  body = { name: "body" };
  activeElement: unknown = this.body;
  private readonly listeners: Record<string, Array<() => void>> = {};
  addEventListener(type: "keydown" | "pointerdown" | "wheel", listener: () => void) {
    (this.listeners[type] ??= []).push(listener);
  }
  press(type: "keydown" | "pointerdown" | "wheel") {
    for (const l of this.listeners[type] ?? []) l();
  }
  element(name: string) {
    return new FakeElement(this, name);
  }
}

function setup() {
  const doc = new FakeDocument();
  let queue: Array<() => void> = [];
  const frame = (run: () => void) => {
    queue.push(run);
  };
  /** Run every frame callback queued so far, then those they queued, as the browser draws frame after frame. */
  const draw = () => {
    for (let i = 0; i < 4 && queue.length; i++) {
      const now = queue;
      queue = [];
      for (const run of now) run();
    }
  };
  const focusLater = makeFocusLater(() => doc, frame);
  return { doc, draw, focusLater };
}

const el = (x: unknown) => x as unknown as HTMLElement;

describe("A1: a deferred focus move yields", () => {
  it("moves focus once its frames have drawn, when nothing happened in between", () => {
    const { doc, draw, focusLater } = setup();
    const button = doc.element("switch");
    const heading = doc.element("heading");
    button.focus();
    focusLater(() => el(heading));
    expect(doc.activeElement).toBe(button);
    draw();
    expect(doc.activeElement).toBe(heading);
  });

  it("moves focus when focus was lost on the way (on the body, or on an element that has left the page)", () => {
    const { doc, draw, focusLater } = setup();
    const heading = doc.element("heading");
    const button = doc.element("switch");
    button.focus();
    focusLater(() => el(heading));
    button.isConnected = false;
    draw();
    expect(doc.activeElement).toBe(heading);

    const next = doc.element("next heading");
    doc.activeElement = doc.body;
    focusLater(() => el(next));
    draw();
    expect(doc.activeElement).toBe(next);
  });

  it("does not take focus back from a control focused after it was asked for", () => {
    const { doc, draw, focusLater } = setup();
    const button = doc.element("switch");
    const heading = doc.element("heading");
    const strip = doc.element("strip");
    button.focus();
    focusLater(() => el(heading));
    strip.focus();
    draw();
    expect(doc.activeElement).toBe(strip);
  });

  it("does not move after a key or a pointer was pressed, even one that left focus where it was", () => {
    for (const type of ["keydown", "pointerdown"] as const) {
      const { doc, draw, focusLater } = setup();
      const field = doc.element("name field");
      const heading = doc.element("heading");
      field.focus();
      focusLater(() => el(heading));
      doc.press(type);
      draw();
      expect(doc.activeElement, type).toBe(field);
    }
  });

  it("a key pressed before the move was asked for (the one that asked for it) does not cancel it", () => {
    const { doc, draw, focusLater } = setup();
    const button = doc.element("switch");
    const heading = doc.element("heading");
    button.focus();
    doc.press("keydown");
    focusLater(() => el(heading));
    draw();
    expect(doc.activeElement).toBe(heading);
  });

  it("the newest move wins; an older one is dropped", () => {
    const { doc, draw, focusLater } = setup();
    const first = doc.element("first");
    const second = doc.element("second");
    focusLater(() => el(first));
    focusLater(() => el(second), { frames: 1 });
    draw();
    expect(doc.activeElement).toBe(second);
  });

  it("waits one frame or two, as asked; nothing found, nothing focused; `before` runs only when the move is made", () => {
    const { doc, draw, focusLater } = setup();
    const heading = doc.element("heading");
    const seen: string[] = [];
    focusLater(() => null, { before: () => seen.push("missing") });
    draw();
    expect(doc.activeElement).toBe(doc.body);
    focusLater(() => el(heading), { frames: 1, before: (t) => seen.push((t as unknown as FakeElement).name) });
    draw();
    expect(doc.activeElement).toBe(heading);
    const other = doc.element("other");
    focusLater(() => el(other), { before: () => seen.push("other") });
    doc.press("pointerdown");
    draw();
    expect(seen).toEqual(["heading"]);
  });
});

describe("mark and actedSince (A2)", () => {
  it("say whether a key, a press or a turn of the wheel happened since the mark", () => {
    const d = new FakeDocument();
    const later = makeFocusLater(() => d, () => undefined);
    const m = later.mark();
    expect(later.actedSince(m)).toBe(false);
    d.press("wheel");
    expect(later.actedSince(m)).toBe(true);
    const n = later.mark();
    expect(later.actedSince(n)).toBe(false);
    d.press("keydown");
    expect(later.actedSince(n)).toBe(true);
    const o = later.mark();
    d.press("pointerdown");
    expect(later.actedSince(o)).toBe(true);
  });

  it("a turn of the wheel since a move was asked for stands too", () => {
    const { doc, draw, focusLater } = setup();
    const target = doc.element("target");
    focusLater(() => target as unknown as HTMLElement, { frames: 1 });
    doc.press("wheel");
    draw();
    expect(doc.activeElement).not.toBe(target);
  });

  it("a fallback never displaces another move, asked for before it or after it", () => {
    const { doc, draw, focusLater } = setup();
    const link = doc.element("link");
    const title = doc.element("title");
    // Asked for first, then a fallback: the first one is made, and the fallback, finding focus moved, is not.
    focusLater(() => el(link));
    focusLater(() => el(title), { fallback: true });
    draw();
    expect(doc.activeElement).toBe(link);
    // A fallback, then a move asked for after it: the later one is made.
    doc.activeElement = doc.body;
    focusLater(() => el(title), { fallback: true });
    focusLater(() => el(link));
    draw();
    expect(doc.activeElement).toBe(link);
    // A fallback alone is made, as any move.
    doc.activeElement = doc.body;
    focusLater(() => el(title), { fallback: true });
    draw();
    expect(doc.activeElement).toBe(title);
  });
});
