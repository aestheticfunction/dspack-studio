/**
 * Where a question stands (CSA-1; docs/repositioning/d1-publication/functional/CONFIRMATION-FOUNDATION.md, CF-D2 to CF-D4 and CF-D7; the standard
 * is CONFIRMATION-SAFETY.md, sections 4 and 5). Boxes only: nothing here knows what is asked, or touches the page (put.ts does).
 *
 * A press repeated where a control was pressed must not reach the button that acts. That button is kept clear of the pressed box: to its side
 * if it can be, because then nothing that scrolls brings the two together, else above or below it. Clear means further than one tap,
 * repeated, can reach (F-6): a browser gives a tap that lands on nothing pressable to a control near it, so a tap just outside the box can
 * press it, and the same tap again a button as far away on its other side. **That is a minimum for placement, not a proof that presses are
 * safe**: what holds the pressed place meanwhile matters as much, and is measured by pressing (e2e/composer-confirmations.spec.ts).
 */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The furthest a tap is moved to a control near it, in each direction, however wide the contact (Chromium: 16 px). */
const TAP_REACH = 16;
/** The space kept between the pressed box and the acting button: more than that, twice. */
export const GAP = 2 * TAP_REACH + 4;
/** The narrowest the acting button is made to stand beside the pressed box: its words in three lines at most. */
export const NARROWEST = 96;

/** How far apart sideways; negative where they share a column. */
export const aside = (a: Box, b: Box) => Math.max(a.left - b.right, b.left - a.right);
/** Clear sideways: no column within the gap of the box's. */
export const beside = (a: Box, b: Box) => aside(a, b) >= GAP;
/** Clear above or below. */
export const aboveOrBelow = (a: Box, b: Box) => a.top >= b.bottom + GAP || a.bottom <= b.top - GAP;
export const clear = (a: Box, b: Box) => beside(a, b) || aboveOrBelow(a, b);

/** The columns of a question's row that hold the safe choice, and those left for the acting button on the side with more room. */
export interface Columns {
  safe: { left: number; right: number };
  acting: { side: "left" | "right"; width: number };
}
/**
 * The safe choice over the pressed box's columns, as wide as its words need (`needs`; `least` if that leaves the acting button too little),
 * and the acting button beside it, the gap from both.
 */
export function columns(pressed: { left: number; right: number }, row: { left: number; right: number }, needs: number, least = needs): Columns {
  const left = Math.min(Math.max(pressed.left, row.left), row.right);
  const right = Math.max(Math.min(pressed.right, row.right), left);
  const side = left - row.left >= row.right - right ? "left" : "right";
  const over = (width: number): Columns => {
    // Wider than the pressed box: away from the acting button first.
    const more = Math.max(0, width - (right - left));
    const away = Math.min(more, side === "left" ? row.right - right : left - row.left);
    const safe = side === "left" ? { left: left - (more - away), right: right + away } : { left: left - away, right: right + (more - away) };
    return { safe, acting: { side, width: Math.max(0, (side === "left" ? safe.left - row.left : row.right - safe.right) - GAP) } };
  };
  const roomy = over(needs);
  return roomy.acting.width >= NARROWEST ? roomy : over(least);
}

/** One way the question can be drawn: how tall it is, and where its two buttons stand in it. Across, in the window; down, from its own top. */
export interface Shape {
  form: string;
  height: number;
  acting: Box;
  safe: Box;
  /** The words that say where the acting button is, when they are needed: seen with the safe choice, or they say it to nobody. */
  where?: Box;
}
const together = (s: Shape) => ({ top: Math.min(s.safe.top, s.where?.top ?? s.safe.top), foot: Math.max(s.safe.bottom, s.where?.bottom ?? s.safe.bottom) });
/** What can be seen of the part of the page that scrolls the question. */
export interface Room {
  top: number;
  foot: number;
}
export interface Placed {
  form: string;
  /** Where the question's top is to stand in the window. */
  top: number;
  /** How well it serves, 0 the best: up to 3 the person sees both buttons, or the safe choice and the words that say where the other is. */
  tier: number;
}
/** Up to this tier both buttons are seen; in the next, the words that say where the acting button is. */
const BOTH = 2;
const TOLD = 3;

const down = (b: Box, by: number): Box => ({ ...b, top: b.top + by, bottom: b.bottom + by });

/**
 * Where the safe choice's top is to stand: at the pressed box's own; where a bar or the edge covered part of that box, further in by as much as was
 * covered. All of the box that could be pressed is then still under it, and it, and what stands beside it, is wholly in view.
 */
function overTop(pressed: Box, room: Room): number {
  const height = pressed.bottom - pressed.top;
  if (height > room.foot - room.top) return pressed.top;
  return Math.min(Math.max(pressed.top, room.top), room.foot - height);
}
/**
 * The question takes the pressed control's place: the safe choice stands where that was (overTop), whatever the shape. The first shape that
 * is wholly in view, else, of those that can say where the rest is, the one of which most is; never one whose acting button is not clear, while another's is.
 */
export function placeOver(shapes: readonly Shape[], pressed: Box, room: Room): Placed {
  const over = overTop(pressed, room);
  const all = shapes.map((s) => {
    const top = over - s.safe.top;
    const seen = Math.min(top + s.height, room.foot) - Math.max(top, room.top);
    const t = together(s);
    return { form: s.form, top, clear: clear(down(s.acting, top), pressed), whole: top >= room.top - 0.5 && top + s.height <= room.foot + 0.5, says: top + t.top >= room.top - 0.5 && top + t.foot <= room.foot + 0.5, both: top + Math.min(s.acting.top, s.safe.top) >= room.top - 0.5 && top + Math.max(s.acting.bottom, s.safe.bottom) <= room.foot + 0.5, seen };
  });
  const safe = all.filter((s) => s.clear);
  const some = safe.length ? safe : all;
  const from = some.some((s) => s.says) ? some.filter((s) => s.says) : some;
  const best = from.find((s) => s.whole) ?? from.reduce((a, b) => (b.seen > a.seen + 0.5 ? b : a));
  return { form: best.form, top: best.top, tier: !best.clear ? 5 : best.whole ? 0 : best.both ? BOTH : best.says ? TOLD : 4 };
}

/**
 * The question opens under the control, which stays and cancels. The pressed place must not come to hold another control of its row, or of the row
 * under it (one of them is Undo): so either nothing moves, or the question itself is brought over all of the pressed place, a tap's reach around it
 * included, as far as it is seen. By the least that serves, by the first of these that can be had: nothing moves, and all of it is in view; over the place, and all
 * of it in view; or both its buttons; or its safe choice and the words that say where the other is; or only over the place, the acting button clear.
 * `bar`: where the lowest control of the bar the control is in comes to when that bar has stopped at the top. If that is a tap's reach from the pressed
 * place, or on it, the question cannot be brought over the place, the bar being over the question: then nothing moves.
 */
export function placeUnder(shapes: readonly Shape[], pressed: Box, room: Room, natural: number, bar = -Infinity): Placed {
  let best: (Placed & { by: number }) | null = null;
  for (const s of shapes) {
    const [buttons, says] = [{ top: Math.min(s.acting.top, s.safe.top), foot: Math.max(s.acting.bottom, s.safe.bottom) }, together(s)];
    const [last, first] = [Math.max(pressed.top - TAP_REACH, room.top), Math.min(pressed.bottom + TAP_REACH, room.foot) - s.height];
    const tops = [natural, last, first, room.top, room.foot - s.height, room.top - buttons.top, room.foot - buttons.foot, room.top - says.top, room.foot - says.foot, pressed.top - GAP - s.acting.bottom, pressed.bottom + GAP - s.acting.top];
    for (const top of tops) {
      const stays = top === natural;
      const covers = top <= last + 0.5 && top >= first - 0.5 && bar + TAP_REACH <= pressed.top;
      if ((!stays && !covers) || !clear(down(s.acting, top), pressed)) continue;
      const seen = (from: number, to: number) => top + from >= room.top - 0.5 && top + to <= room.foot + 0.5;
      const tier = seen(0, s.height) ? (stays ? 0 : 1) : seen(buttons.top, buttons.foot) ? BOTH : seen(says.top, says.foot) ? TOLD : covers ? 4 : 5;
      const by = Math.abs(top - natural);
      if (!best || tier < best.tier || (tier === best.tier && by < best.by - 0.5)) best = { form: s.form, top, tier, by };
    }
  }
  return best ? { form: best.form, top: best.top, tier: best.tier } : { form: shapes[0]!.form, top: natural, tier: 6 };
}

/**
 * The question stands somewhere else than the control pressed, in a panel that it opened. From `natural`, where it would stand by itself,
 * it is moved up or down by the least that serves, by the first of these that can be had:
 *
 * 1. (`cover`) wholly in view, with the pressed place on it: a repeated press meets the question itself;
 * 2. wholly in view;
 * 3. both of its buttons in view: it is taller than the room;
 * 4. the acting button outside what is seen, and the words that say where, with the safe choice, in it;
 * 5. clear, wherever that is.
 *
 * The acting button is clear of the pressed box in all of them. With nothing pressed (a key) it is only brought into view.
 */
export function placeNear(shapes: readonly Shape[], pressed: Box | null, room: Room, natural: number, cover = false): Placed {
  const middle = pressed ? (pressed.top + pressed.bottom) / 2 : 0;
  let best: (Placed & { by: number; shares: number }) | null = null;
  for (const s of shapes) {
    // Of two that serve as well, the one whose acting button is in no column of the pressed box.
    const shares = pressed && aside(s.acting, pressed) <= 0 ? 1 : 0;
    const [buttons, says] = [{ top: Math.min(s.acting.top, s.safe.top), foot: Math.max(s.acting.bottom, s.safe.bottom) }, together(s)];
    // Where a condition begins or ends to hold: the least move that serves ends at one of these, or is none.
    const tops = [natural, room.top, room.foot - s.height, room.top - buttons.top, room.foot - buttons.foot, room.top - says.top, room.foot - says.foot];
    if (pressed) tops.push(pressed.top - GAP - s.acting.bottom, pressed.bottom + GAP - s.acting.top, middle, middle - s.height);
    for (const top of tops) {
      if (pressed && !clear(down(s.acting, top), pressed)) continue;
      const whole = top >= room.top - 0.5 && top + s.height <= room.foot + 0.5;
      const both = top + buttons.top >= room.top - 0.5 && top + buttons.foot <= room.foot + 0.5;
      const covers = !!pressed && top <= middle + 0.5 && top + s.height >= middle - 0.5;
      const tier = whole && cover && covers ? 0 : whole ? 1 : both ? BOTH : top + says.top >= room.top - 0.5 && top + says.foot <= room.foot + 0.5 ? TOLD : 4;
      const by = Math.abs(top - natural);
      if (!best || tier < best.tier || (tier === best.tier && (shares < best.shares || (shares === best.shares && by < best.by - 0.5)))) best = { form: s.form, top, tier, by, shares };
    }
  }
  return best ? { form: best.form, top: best.top, tier: best.tier } : { form: shapes[0]!.form, top: natural, tier: 6 };
}

/**
 * How the question stands to the control that asked it: `instead` of it, the safe choice in its place; `under` it, the control staying, a toggle that
 * cancels; `over` a bar whose place it takes, the acting button above the bar; `elsewhere`, in a panel that the control opened.
 */
export type Stand = "instead" | "under" | "over" | "elsewhere";

/**
 * The way the question is to stand, of those it can be drawn in, and where. The acting button to the side of the pressed box first, because then it stays
 * clear however the page is scrolled after: in the control's own place whenever both buttons are then seen; else if that serves as well as any other way.
 */
export function choose(stand: Stand, shapes: readonly Shape[], pressed: Box | null, room: Room, natural: number, cover = false, bar = -Infinity): Placed {
  const among = (some: readonly Shape[]) =>
    stand === "elsewhere" || !pressed ? placeNear(some, pressed, room, natural, cover) : stand === "under" ? placeUnder(some, pressed, room, natural, bar) : placeOver(some, pressed, room);
  const any = among(shapes);
  const sideways = pressed ? shapes.filter((s) => beside(s.acting, pressed)) : [];
  if (!sideways.length) return any;
  const first = among(sideways);
  return first.tier <= any.tier || (stand !== "elsewhere" && first.tier <= BOTH) ? first : any;
}

/** Where a box lies when some of it is outside what is seen, in words; "" when all of it is seen. */
export function outside(box: Box, seen: Box): string {
  const up = box.top < seen.top - 1 ? "above" : box.bottom > seen.bottom + 1 ? "below" : "";
  const across = box.left < seen.left - 1 ? "to the left" : box.right > seen.right + 1 ? "to the right" : "";
  return [up, across].filter(Boolean).join(", ");
}

/**
 * Asked from elsewhere (the version menu, the canvas): where the acting button can stand in no column of the pressed box with both buttons seen, only
 * the ways that do are chosen from. Scrolling between two presses then does not bring it under the second (IS-RL-6).
 */
export function chooseNear(shapes: readonly Shape[], pressed: Box | null, room: Room, natural: number, cover = false): Placed {
  const apart = pressed ? shapes.filter((s) => aside(s.acting, pressed) > 0) : [];
  const at = apart.length ? choose("elsewhere", apart, pressed, room, natural, cover) : null;
  return at && at.tier <= BOTH ? at : choose("elsewhere", shapes, pressed, room, natural, cover);
}
