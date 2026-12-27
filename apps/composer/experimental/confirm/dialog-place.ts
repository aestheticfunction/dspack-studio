/**
 * Where a modal confirmation stands (CSA-2; docs/repositioning/d1-publication/functional/CONFIRMATION-DIALOGS.md, SD-D3 to SD-D5; the standard is
 * CONFIRMATION-SAFETY.md, sections 4 and 5). Boxes only, as place.ts: nothing here knows what is asked, or touches the page (put-dialog.ts does).
 *
 * A dialog is centred by habit, and its acting button then stands wherever that puts it, under the finger too. Here it is centred only as nearly as
 * its acting button's clearance from the pressed box allows. Its words give up height first, and scroll inside it; its two buttons never do.
 */
import { GAP, clear, type Box } from "./place";

/** Kept free around the dialog, inside what is seen. */
export const MARGIN = 8;
/** Beyond this from a control, a tap is not moved to it (Chromium: 16 px). */
const QUIET = 17;
/** The gap, and what rounding to whole pixels can take from it. */
const AWAY = GAP + 1;

/** One way the dialog can be drawn. Across, from its left edge; down, from its foot (so above it is negative), where its buttons are. */
export interface Drawn {
  form: string;
  width: number;
  /** As tall as its words need, and the least: a line or two of them, and all that is not words. */
  tall: number;
  least: number;
  acting: Box;
  safe: Box;
  /** The words that say where the acting button is, when they are needed. */
  where?: Box;
}
export interface DialogPlace {
  form: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the acting button comes to. */
  acting: Box;
  /** Whether all of it is seen, and all of the safe choice. */
  shown: boolean;
}

const at = (b: Box, left: number, foot: number): Box => ({ left: b.left + left, right: b.right + left, top: b.top + foot, bottom: b.bottom + foot });
const inside = (b: Box, room: Box) => b.left >= room.left - 0.5 && b.right <= room.right + 0.5 && b.top >= room.top - 0.5 && b.bottom <= room.bottom + 0.5;
const inset = (b: Box, by: number): Box => ({ left: b.left + by, right: b.right - by, top: b.top + by, bottom: b.bottom - by });
const within = (n: number, least: number, most: number) => Math.min(Math.max(n, least), Math.max(least, most));

/**
 * The way to draw it, of those it can be drawn in, and where. By the first of these in which two places differ:
 *
 * 1. the acting button is clear of the pressed box;
 * 2. all of it is seen, and all of the safe choice; or else the safe choice is, with the words that say where the other is;
 * 3. it is no wider than what is seen;
 * 4. the pressed place is not on the safe choice, nor a tap's reach from it: a press repeated there would cancel, and the next would meet the page;
 * 5. more of its words are seen;
 * 6. it is nearer the middle, and drawn in the way named first.
 *
 * `seen` is the part of the window that is seen, `all` the whole of it: the dialog may leave the first, on a page pinched larger, never the second.
 */
export function placeDialog(ways: readonly Drawn[], pressed: Box | null, seen: Box, all: Box): DialogPlace {
  const [room, most] = [inset(seen, MARGIN), inset(all, MARGIN)];
  let best: { place: DialogPlace; score: number[] } | null = null;
  ways.forEach((s, nth) => {
    const wide = s.width > room.right - room.left + 0.5;
    const across = wide ? most : room;
    const height = room.bottom - room.top;
    const middle = { left: (seen.left + seen.right - s.width) / 2, foot: (seen.top + seen.bottom + Math.min(s.tall, height)) / 2 };
    const [lefts, feet] = [[middle.left], [middle.foot, room.bottom]];
    if (wide) lefts.push(room.left - s.safe.left, room.right - s.safe.right);
    feet.push(room.bottom - s.safe.bottom);
    if (pressed) {
      lefts.push(pressed.right + AWAY - s.acting.left, pressed.left - AWAY - s.acting.right, pressed.right + QUIET - s.safe.left, pressed.left - QUIET - s.safe.right);
      feet.push(pressed.bottom + AWAY - s.acting.top, pressed.top - AWAY - s.acting.bottom, pressed.bottom + QUIET - s.safe.top, pressed.top - QUIET - s.safe.bottom);
    }
    for (const l of lefts) for (const f of feet) {
      const left = Math.round(within(l, across.left, across.right - s.width));
      // Its foot may leave what is seen, never the window. So may its top, but only where as little as it can be does not fit under that.
      const foot = Math.round(within(f, most.top + s.least, most.bottom));
      const under = foot - room.top;
      const tall = Math.min(s.tall, under >= s.least ? under : foot - most.top);
      const top = foot - tall;
      const [acting, safe, where] = [at(s.acting, left, foot), at(s.safe, left, foot), s.where && at(s.where, left, foot)];
      const shown = inside(acting, seen) && inside(safe, seen);
      const told = inside(safe, seen) && !!where && inside(where, seen);
      const near = !!pressed && pressed.right > safe.left - QUIET && pressed.left < safe.right + QUIET && pressed.bottom > safe.top - QUIET && pressed.top < safe.bottom + QUIET;
      const lost = s.tall - Math.min(tall, under) + Math.max(0, foot - room.bottom);
      const score = [!pressed || clear(acting, pressed) ? 0 : 1, shown ? 0 : told ? 1 : 2, wide ? 1 : 0, near ? 1 : 0, Math.round(lost), Math.abs(left - middle.left) + Math.abs(foot - middle.foot) + nth * 24];
      const differs = best ? score.findIndex((n, i) => Math.abs(n - best!.score[i]!) > 0.01) : 0;
      if (!best || (differs >= 0 && score[differs]! < best.score[differs]!)) best = { score, place: { form: s.form, left, top, width: s.width, height: tall, acting, shown } };
    }
  });
  return best!.place;
}
