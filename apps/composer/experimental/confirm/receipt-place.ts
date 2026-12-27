/**
 * Where **Put back** stands in a receipt (CSA-3; CONFIRMATION-RECEIPTS.md, RR-D6 and RR-D7). Boxes only, measured from the receipt's own top left:
 * the receipt takes its item's place, so that is where the control that removed it was pressed.
 *
 * - The receipt reaches from its top to 36 px below the control pressed: that place, and a tap's reach under it, hold words.
 * - Put back is 36 px or more from that control: beside the words, on the side that has the room, where no scrolling brings the two together;
 *   where neither side has it, below.
 * - The same whether a pointer or a key removed: the control's box is the measure, not where a pointer was.
 */
import { GAP, type Box } from "./place";

export interface Stood {
  form: "beside" | "below";
  side: "left" | "right";
  /** How far under the receipt's padding its words start: level with the control pressed, where the person is looking. */
  drop: number;
  /** The receipt's least height. */
  least: number;
  /** The least height of its words, where Put back is below them. */
  words: number;
}

/**
 * `width`: the receipt's. `pressed`: the control that removed. `back`: Put back as drawn. `pad`: from the receipt's top edge to what is in it
 * (its border and its padding); `side`: the same from its left and right edges.
 */
export function standBack(width: number, pressed: Box, back: { width: number; height: number }, pad: number, side = pad): Stood {
  const drop = Math.max(0, pressed.top - pad);
  const least = Math.max(0, pressed.bottom) + GAP;
  const left = pressed.left - (side + back.width);
  const right = width - side - back.width - pressed.right;
  if (Math.max(left, right) >= GAP) return { form: "beside", side: left >= right ? "left" : "right", drop, least: Math.max(least, pad + drop + back.height + pad), words: 0 };
  return { form: "below", side: "left", drop, least: least + back.height + pad, words: least - pad - drop };
}

/** Put back's box in a receipt that stands so, from the receipt's top left: for the tests, and for nothing else. */
export function backBox(width: number, stood: Stood, back: { width: number; height: number }, pad: number, side = pad): Box {
  const top = stood.form === "beside" ? pad + stood.drop : pad + stood.drop + stood.words;
  const left = stood.side === "left" ? side : width - side - back.width;
  return { left, top, right: left + back.width, bottom: top + back.height };
}
