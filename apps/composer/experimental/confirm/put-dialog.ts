/**
 * Puts a modal confirmation where dialog-place.ts says (CSA-2; CONFIRMATION-DIALOGS.md). Called once, from a layout effect, when the dialog has been
 * opened and before anything is painted: it measures the ways the dialog can be drawn, takes one, and gives the focus, all in that one step.
 *
 * Nothing here waits, ignores a press or follows a pointer.
 */
import { MARGIN, placeDialog, type DialogPlace, type Drawn } from "./dialog-place";
import { outside, type Box } from "./place";
import { boxOf, focusStill, seenNow } from "./put";

/** As wide as it is where there is room, and what is left at its sides where there is not. */
const [WIDE, SIDES] = [460, 16];
/** The least of its words that is seen, if it has as many: its title, or a line or two. The rest is scrolled to. */
const WORDS = 48;

const px = (n: number) => `${n}px`;

/**
 * Opens it, in a corner of what is seen. Opening gives the focus, to the dialog itself (`autofocus`), and a browser brings what is given the focus into what
 * is seen: from the middle of a page pinched larger, that would move the page under the finger that asked.
 */
export function openDialog(d: HTMLDialogElement) {
  const seen = seenNow();
  Object.assign(d.style, { left: px(Math.ceil(seen.left)), top: px(Math.ceil(seen.top)), right: "auto", bottom: "auto", margin: "0", width: "2px", height: "2px" });
  d.autofocus = true;
  d.showModal();
}

/** As the stylesheet draws it: in the middle. */
export function unputDialog(d: HTMLElement) {
  d.removeAttribute("data-form");
  for (const p of ["left", "top", "right", "bottom", "margin", "width", "height", "maxHeight"] as const) d.style[p] = "";
}

export function putDialog(d: HTMLElement, pressed: Box | null) {
  const part = (name: string) => d.querySelector<HTMLElement>(`:scope .${name}`)!;
  const [words, where, answers, acting, safe] = [part("cfd__words"), part("cf__where"), part("cfd__answers"), part("cf__act"), part("cf__keep")];
  const seen = seenNow();
  const all: Box = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: window.innerHeight };
  const wide = Math.min(WIDE, all.right - 2 * SIDES);
  const least = Math.floor(Math.min(wide, seen.right - seen.left - 2 * MARGIN));

  const draw = (form: string, width: number) => {
    d.dataset.form = form;
    Object.assign(d.style, { left: "0", top: "0", right: "auto", bottom: "auto", margin: "0", width: px(width), height: "auto", maxHeight: "none" });
  };
  const measured = (): Drawn[] => {
    const ways: Drawn[] = [];
    for (const width of new Set([wide, least])) for (const form of ["row", "row-swapped", "stack", "stack-swapped"]) {
      draw(form, width);
      if (form.startsWith("row") && answers.scrollWidth > answers.clientWidth) continue; // its words do not break that small
      const b = boxOf(d);
      const from = (el: Element): Box => {
        const r = boxOf(el);
        return { left: r.left - b.left, right: r.right - b.left, top: r.top - b.bottom, bottom: r.bottom - b.bottom };
      };
      const [tall, of] = [Math.ceil(b.bottom - b.top), words.offsetHeight];
      ways.push({ form, width, tall, least: tall - of + Math.min(of, WORDS), acting: from(acting), safe: from(safe), where: where.hidden ? undefined : from(where) });
    }
    return ways;
  };
  const place = (): DialogPlace => {
    const to = placeDialog(measured(), pressed, seen, all);
    draw(to.form, to.width);
    Object.assign(d.style, { left: px(to.left), top: px(to.top), height: px(to.height) });
    return to;
  };

  where.hidden = true;
  let to = place();
  if (!to.shown) {
    // Said by the safe choice, in the part that is seen. The dialog is taller by that, so it is placed again.
    where.hidden = false;
    for (let i = 0; i < 2; i++) {
      where.textContent = `“${acting.textContent!.trim()}” is ${outside(to.acting, seen) || "below"}.`;
      const own = boxOf(answers);
      where.style.marginInlineStart = px(Math.max(0, Math.ceil(seen.left + MARGIN - own.left)));
      where.style.maxWidth = px(Math.floor(Math.min(seen.right - MARGIN, own.right) - Math.max(seen.left + MARGIN, own.left)));
      to = place();
    }
    if (to.shown) {
      where.hidden = true;
      to = place();
    }
  }
  focusStill(safe);
}
