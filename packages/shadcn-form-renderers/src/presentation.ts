/**
 * C5b: how a control is presented on the canvas. The contract is docs/repositioning/d1-publication/v4/C5.md, rule 2
 * as corrected for this increment: a control that enters a value is operable only if that value is collected.
 * Canvas-local interaction (a tab list, a disclosure, a dialog opening, focus moving in a group) enters no value and
 * stays operable; nothing in this package changes it.
 *
 * - Operable: it takes focus and input, as it always has.
 * - Shown: drawn as the design system draws it, in the state the design gives it. It takes focus and is announced as
 *   read-only; it is never disabled or inert; nothing a person does changes it. A press says why (SHOWN_PRESS).
 */
export type Presentation = "operable" | "shown";

/** The value-entry controls this package presents. */
export type ValueEntry = "Select" | "Checkbox" | "Switch" | "RadioGroup" | "Textarea";

/**
 * A DOM event a shown control dispatches (bubbling) when a person tries to change it, so the workspace around the
 * canvas can say why nothing changed, where it says what a button would send. It carries the control's kind and its
 * label, never a value: nothing was entered.
 */
export const SHOWN_PRESS = "dspack:shown-press";
export interface ShownPress {
  component: ValueEntry;
  label: string | null;
}

/**
 * The Select's presentation (C5b, established on the existing render). Its value is collected only when it is bound
 * to the surface's data model, which the binder signals by giving it a setter (`onlyBoundSetters`): then what is
 * chosen is the surface's state, which an agent's action may carry, and today's bound behaviour is kept. Unbound, the
 * choice is kept by the render alone and goes nowhere, so the Select is shown. shadcn/ui v3's catalog gives a Select
 * no bindable value, so every Select in a Composer shadcn/ui project is shown.
 */
export function selectPresentation(props: Record<string, unknown> | null | undefined): Presentation {
  return typeof props?.setValue === "function" ? "operable" : "shown";
}

/**
 * Textarea, Checkbox, Switch and RadioGroup: shadcn/ui v3's catalog binds none of their values, and collecting a
 * boolean, a choice or long text is C5c's design, not authorized here. They are always shown.
 */
export function valueEntryPresentation(): Presentation {
  return "shown";
}

/**
 * What a shown control's value is, in words, for the workspace's note that says it is not sent ("whether it is on is
 * not sent by any action"). It names the kind of value, never the value.
 */
export function shownValueWords(component: ValueEntry): string {
  switch (component) {
    case "Checkbox":
      return "whether it is ticked";
    case "Switch":
      return "whether it is on";
    case "Textarea":
      return "what is typed in it";
    case "Select":
    case "RadioGroup":
      return "what is chosen in it";
  }
}

/** Say, from a shown control, that a person tried to change it. */
export function sayShown(from: EventTarget | null, detail: ShownPress): void {
  if (!from || typeof (from as Element).dispatchEvent !== "function") return;
  (from as Element).dispatchEvent(new CustomEvent<ShownPress>(SHOWN_PRESS, { bubbles: true, composed: true, detail }));
}

/** Keys that move focus or leave, and never change a value: a shown control lets them through. */
const PASS = new Set(["Tab", "Escape", "Shift", "Control", "Alt", "Meta", "CapsLock"]);

/** Whether a key, pressed on a shown native control, would change its value (or open its choices) by default. */
export function changesValue(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey">): boolean {
  if (PASS.has(e.key)) return false;
  // A browser or system shortcut (copy, find, reload): not the control's.
  if (e.ctrlKey || e.metaKey) return false;
  return true;
}

/** Whether a key, pressed in a read-only text field, is an attempt to type (reading and selecting are not). */
export function typesText(e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return e.key.length === 1 || e.key === "Enter" || e.key === "Backspace" || e.key === "Delete";
}
