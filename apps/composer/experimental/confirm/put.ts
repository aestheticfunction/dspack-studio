/**
 * Puts a question where place.ts says (CSA-1; CONFIRMATION-FOUNDATION.md, CF-D2 to CF-D7). Called once, from a layout effect, when the question
 * has been drawn and before anything is painted: it measures the ways the question can stand, takes one, scrolls and gives the focus, all in
 * that one step. F-7 was these done one after another over several frames, the acting button standing under the finger in between.
 *
 * Nothing here waits, ignores a press or follows a pointer.
 */
import { GAP, NARROWEST, aside, beside, choose, chooseNear, columns, outside, type Box, type Room, type Shape, type Stand } from "./place";

/** What was scrolled to show it, to give back when it is cancelled. */
export interface Put {
  scroller: HTMLElement;
  was: number;
  now: number;
}

let still = false;
/** True while a question gives the focus: what brings a focused control into view (sticky-clearance.ts) leaves the page where the question put it. */
export const focusIsStill = () => still;
/** Focus, and scroll nothing. */
export function focusStill(el: HTMLElement | null | undefined) {
  still = true;
  try {
    el?.focus({ preventScroll: true });
  } finally {
    still = false;
  }
}
/** The focus after an act. A key brings what gets it into view; after a press nothing moves, or a press repeated there would meet what came. */
export const focusAfter = (el: HTMLElement | null | undefined, byKey: boolean) => (byKey ? el?.focus() : focusStill(el));

let holds = 0;
/**
 * While a question or its words stand, the browser's own scroll anchoring is off for the page: on a page pinched larger it moves what is seen when
 * something in a panel changes height, though nothing scrolls. Returns what gives it back, once the page has been laid out without it.
 */
export function holdSeen(): () => void {
  const root = document.documentElement;
  if (!holds++) root.style.setProperty("overflow-anchor", "none");
  return () => {
    root.getBoundingClientRect();
    if (!--holds) root.style.removeProperty("overflow-anchor");
  };
}

export const boxOf = (el: Element): Box => {
  const { left, top, right, bottom } = el.getBoundingClientRect();
  return { left, top, right, bottom };
};
const sticky = (el: Element) => getComputedStyle(el).position === "sticky";
/** The part of the window that is seen: on a page pinched larger, less than all of it. */
export function seenNow(): Box {
  const v = window.visualViewport ?? { offsetLeft: 0, offsetTop: 0, width: window.innerWidth, height: window.innerHeight };
  return { left: v.offsetLeft, top: v.offsetTop, right: v.offsetLeft + v.width, bottom: v.offsetTop + v.height };
}
/** What scrolls `el`: a panel, or the page. Never the page from inside a sheet that stands over it: that would move only what is seen, pinched. */
function scrollerOf(el: HTMLElement): HTMLElement {
  let could: HTMLElement | null = null;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const { overflowY, position } = getComputedStyle(p);
    if (/(auto|scroll)/.test(overflowY)) {
      if (p.scrollHeight > p.clientHeight + 1) return p;
      could ??= p; // it will, once the question needs the room
    }
    if (position === "fixed") return could ?? p;
  }
  return document.scrollingElement as HTMLElement;
}
/** What is seen of what scrolls `el`: clear of the bars that stay at its top and its foot. */
function roomOf(el: HTMLElement, scroller: HTMLElement): Room {
  const page = scroller === document.scrollingElement;
  const seen = seenNow();
  const box = page ? { top: parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0, bottom: window.innerHeight } : scroller.getBoundingClientRect();
  // From the edges it stays at, not from what is seen: pinched, a bar that has not stopped yet can be at the top of that, and is moved by scrolling.
  let [top, foot] = [box.top, box.bottom];
  for (const bar of scroller.querySelectorAll(".cl-tabs, .cl-tt__row, .cl-bar, .bw-keep")) {
    if (bar.contains(el) || el.contains(bar) || !bar.getClientRects().length || !sticky(bar)) continue;
    const b = bar.getBoundingClientRect();
    if (b.top <= top + 1 && b.bottom > top) top = b.bottom;
    else if (b.bottom >= foot - 1 && b.top < foot) foot = b.top;
  }
  return { top: Math.max(seen.top, top), foot: Math.min(seen.bottom, foot) };
}
/** Of the bar `el` is in, one that stays at the top and has not stopped there yet: where its lowest control comes to once it has. */
function barOf(el: HTMLElement | null, scroller: HTMLElement): number | undefined {
  const bar = el?.closest<HTMLElement>(".cl-tt__row");
  if (!bar || !sticky(bar)) return undefined;
  const css = getComputedStyle(scroller);
  const stops = scroller.getBoundingClientRect().top + parseFloat(css.borderTopWidth) + parseFloat(css.paddingTop) + (parseFloat(getComputedStyle(bar).top) || 0);
  const goes = bar.getBoundingClientRect().top - stops;
  return goes < 1 ? undefined : Math.max(...[...bar.querySelectorAll("button")].map((b) => b.getBoundingClientRect().bottom)) - goes;
}

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const off = (el: HTMLElement, top: number) => el.getBoundingClientRect().top - top;
/**
 * Bring `el`'s top to `top` in the window: by the space already above `room`, by scrolling, then, where the page or panel ends too soon, by space
 * above or below `room`. With no `room`, by scrolling only.
 */
export function bring(el: HTMLElement, top: number, scroller = scrollerOf(el), room: HTMLElement | null = el): HTMLElement {
  const by = off(el, top);
  if (Math.abs(by) < 0.5) return scroller;
  const margin = (side: "marginTop" | "marginBottom") => parseFloat(getComputedStyle(room!)[side]);
  if (room && by > 0) room.style.marginTop = px(Math.max(0, margin("marginTop") - by));
  const [left, was] = [off(el, top), scroller.scrollTop];
  scroller.scrollTop += left;
  // In a bar that stays at the foot, scrolling moves everything but this.
  if (Math.abs(off(el, top) - left) < 0.5) scroller.scrollTop = was;
  if (!room) return scroller;
  const under = off(el, top);
  if (under > 0.5) {
    // As much as lets it be scrolled that far: what is left of the panel below its content first.
    const own = margin("marginBottom");
    const [MUCH, end] = [10_000, scroller.scrollTop];
    room.style.marginBottom = px(own + MUCH);
    const spare = Math.max(0, MUCH - (scroller.scrollHeight - scroller.clientHeight - end));
    room.style.marginBottom = px(own + spare + under);
    scroller.scrollTop += off(el, top);
  }
  const over = -off(el, top);
  if (over > 0.5) room.style.marginTop = px(margin("marginTop") + over);
  return scroller;
}

const INLINE = ["gridTemplateColumns", "marginTop", "marginBottom", "position"] as const;
/** As the stylesheet draws it. */
function plain(q: HTMLElement) {
  for (const p of INLINE) q.style[p] = "";
  q.removeAttribute("data-form");
  q.removeAttribute("data-swapped");
  q.removeAttribute("data-even");
  for (const b of q.querySelectorAll<HTMLElement>(":scope > button")) b.removeAttribute("style");
}

/** The narrowest a button can be with none of its words broken, in the font it is drawn in. */
function wordsOf(button: HTMLElement): number {
  const { overflowWrap, width } = button.style;
  [button.style.overflowWrap, button.style.width] = ["normal", "min-content"];
  const least = Math.ceil(button.getBoundingClientRect().width);
  [button.style.overflowWrap, button.style.width] = [overflowWrap, width];
  return least;
}

export function putQuestion(q: HTMLElement, stand: Stand, pressed: Box | null, opener: HTMLElement | null): Put {
  const scroller = scrollerOf(q);
  // What stood above the control may have gone with this step (another question, what an answer said): the control first stays where it was pressed.
  if (stand === "under" && opener && pressed) bring(opener, pressed.top, scroller, null);
  const was = scroller.scrollTop;
  const [acting, safe] = [q.querySelector<HTMLElement>(":scope > .cf__act")!, q.querySelector<HTMLElement>(":scope > .cf__keep")!];
  const where = q.querySelector<HTMLElement>(":scope > .cf__where")!;
  const room = roomOf(q, scroller);
  const seen = seenNow();
  const bar = stand === "under" ? barOf(opener, scroller) : undefined;
  const css = getComputedStyle(q);
  const own = boxOf(q);
  const row = { left: own.left + parseFloat(css.borderLeftWidth) + parseFloat(css.paddingLeft), right: own.right - parseFloat(css.borderRightWidth) - parseFloat(css.paddingRight) };

  /** The ways it can stand, by name: each draws it so, and says whether it can be drawn so at all. */
  let ways = new Map<string, () => boolean>();
  /** The same, less tall: for where part of the question would not be seen. */
  const shorter = new Map<string, () => boolean>();
  const fits = () => acting.scrollWidth <= acting.clientWidth + 1;
  const tied = stand !== "elsewhere" && pressed;
  if (tied) {
    plain(q);
    safe.style.width = "max-content";
    const needs = safe.offsetWidth;
    safe.style.width = "min-content";
    const at = columns(pressed, row, needs, safe.offsetWidth);
    const [lead, wide] = [at.safe.left - row.left, at.safe.right - at.safe.left];
    const draw = (form: string, side: boolean) => () => {
      plain(q);
      q.dataset.form = form;
      const left = side && at.acting.side === "left";
      q.style.gridTemplateColumns = left ? `${px(lead - GAP)} ${GAP}px ${px(wide)} minmax(0, 1fr)` : side ? `${px(lead)} ${px(wide)} ${GAP}px minmax(0, 1fr)` : `${px(lead)} ${px(wide)} minmax(0, 1fr)`;
      safe.style.gridColumn = left ? "3" : "2";
      safe.style.justifySelf = "stretch";
      safe.style.minHeight = stand === "under" ? "" : px(pressed.bottom - pressed.top);
      if (side) {
        acting.style.gridColumn = left ? "1" : "4";
        acting.style.justifySelf = left ? "start" : "end";
        return at.acting.width >= NARROWEST && fits();
      }
      acting.style.gridColumn = "1 / -1";
      acting.style.justifySelf = at.acting.side === "left" ? "start" : "end";
      // From the pressed box, as tall as it is, not from the safe choice, which may be less.
      const [a, s] = [boxOf(acting), boxOf(safe)];
      const height = pressed.bottom - pressed.top;
      const short = GAP - (form === "apart" ? a.top - (s.top + height) : s.top - a.bottom);
      if (short > -1) acting.style[form === "apart" ? "marginTop" : "marginBottom"] = px(short + 1); // and what rounding takes
      return true;
    };
    if (stand === "instead") ways.set("under", draw("under", true));
    if (stand !== "over") ways.set("over", draw("over", true)).set("apart", draw("apart", false));
    if (stand !== "under") ways.set("apart-over", draw("apart-over", false));
  } else {
    // Asked by a key there is nothing to stand clear of: one way.
    const each = pressed ? [false, true] : [false];
    for (const even of each) for (const swapped of each) {
      // As wide as it is; or narrower, clear of the pressed box to its side, or, where its words leave no room for that, as far to its side as they do.
      const draw = (narrower: boolean) => () => {
        plain(q);
        q.dataset.form = "over";
        q.toggleAttribute("data-swapped", swapped);
        q.toggleAttribute("data-even", even);
        if (!narrower) return true;
        if (!pressed || beside(boxOf(acting), pressed)) return false;
        const spare = acting.getBoundingClientRect().width + aside(boxOf(acting), pressed);
        const least = Math.max(Math.floor(spare - GAP), wordsOf(acting));
        const tall = (width: number) => ((acting.style.maxWidth = px(width)), acting.offsetHeight);
        let width = least;
        if (even) {
          // Less tall: further to its side than a tap is moved, and from there only as much narrower as takes no further line.
          width = Math.max(least, Math.floor(spare - GAP / 2));
          for (const height = tall(width); width > least && tall(width - 1) === height; ) width--;
        }
        tall(width);
        return aside(boxOf(acting), pressed) >= 1 && fits();
      };
      (even ? shorter : ways).set(`${even}, ${swapped}`, draw(false)).set(`${even}, ${swapped}, narrower`, draw(true));
    }
  }

  const draw = (form: string) => {
    ways.get(form)!();
    q.style.position = "relative"; // measured in the page's flow, not where a sticky bar is held
  };
  const place = () => {
    const shapes: Shape[] = [];
    let natural = 0;
    for (const [form, can] of ways) {
      if (!can()) continue;
      q.style.position = "relative";
      // From where the page was, each time: "nothing moves" is not where the last try has moved it to.
      if (scroller.scrollTop !== was) scroller.scrollTop = was;
      const [a, s, b] = [boxOf(acting), boxOf(safe), boxOf(q)];
      natural = b.top;
      const up = (x: Box): Box => ({ ...x, top: x.top - b.top, bottom: x.bottom - b.top });
      shapes.push({ form, height: b.bottom - b.top, acting: up(a), safe: up(s), where: where.hidden ? undefined : up(boxOf(where)) });
    }
    const over = !!pressed && pressed.right > row.left && pressed.left < row.right;
    const at = tied ? choose(stand, shapes, pressed, room, natural, over, bar) : chooseNear(shapes, pressed, room, natural, over);
    draw(at.form);
    if (tied && stand !== "under") bring(safe, at.top + shapes.find((s) => s.form === at.form)!.safe.top, scroller, q);
    else bring(q, at.top, scroller);
    // A page scrolls by whole pixels, to the nearest: where that took less than one from the gap above or below, one more, away from the pressed box.
    const a = boxOf(acting);
    const apart = pressed ? Math.max(a.top - pressed.bottom, pressed.top - a.bottom) : GAP;
    if (apart < GAP && apart > GAP - 1 && !beside(a, pressed!)) bring(q, off(q, 0) + (a.bottom <= pressed!.top ? -1 : 1), scroller);
    // As a sticky bar again, if it can stand in the same place: it is drawn up by as much as its margin takes it below its part of the page.
    const [stood, above] = [off(q, 0), q.style.marginTop];
    q.style.position = "";
    // Twice, because the first can be lost in the margin of what stands above it.
    for (let i = 0; i < 2; i++) q.style.marginTop = px(parseFloat(getComputedStyle(q).marginTop) + Math.max(0, -off(q, stood)));
    if (Math.abs(off(q, stood)) > 0.5) [q.style.marginTop, q.style.position] = [above, "relative"];
  };
  const away = () => outside(boxOf(acting), { left: seen.left, right: seen.right, top: room.top, bottom: room.foot });

  /** How much of the question is not seen, now that it has been scrolled to: a bar may have stopped over it since the room was measured. */
  const cut = () => {
    const [b, r] = [boxOf(q), roomOf(q, scroller)];
    return Math.max(r.top - b.top, b.bottom - r.foot);
  };

  where.hidden = true;
  place();
  const [first, lost] = [ways, cut()];
  if (shorter.size && lost > 0.5) {
    ways = shorter;
    place();
    if (cut() > lost - 0.5) {
      ways = first; // it shows no more
      place();
    }
  }
  if (away()) {
    // Said beside the safe choice, in the part that is seen; the question is taller by that, so it is placed again.
    where.hidden = false;
    where.style.marginInlineStart = px(Math.max(0, seen.left + 8 - row.left));
    where.style.maxWidth = px(Math.min(seen.right - 8, row.right) - Math.max(seen.left + 8, row.left));
    for (let i = 0; i < 2; i++) {
      where.textContent = `“${acting.textContent!.trim()}” is ${away() || "above"}.`;
      place();
    }
    if (!away()) where.hidden = true;
  }
  focusStill(safe);
  return { scroller, was, now: scroller.scrollTop };
}

/** The window changed size: the widths taken from the old one no longer hold. The stylesheet's own are used until the question is asked again. */
export const unput = plain;
