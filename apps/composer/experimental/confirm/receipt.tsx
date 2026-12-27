"use client";
/**
 * A receipt in place: what stands where a removed item stood, with **Put back** (CSA-3; docs/repositioning/d1-publication/functional/
 * CONFIRMATION-RECEIPTS.md; the contract is CONFIRMATION-SAFETY.md, section 7). Presentation and interaction only: the words, where the button
 * stands, the focus. **What is kept, where it returns and whether it may are whoever removes's** (receipts.ts, and the edit path that was there).
 *
 *   <li><Receipt n={r.n} words="Removed “Two hotels”." pressed={at} back={r.item ? putBack : undefined} backName="Put back Two hotels" … /></li>
 *
 * - It stands from the step of the press. Its words take the focus, once; Put back is the next Tab stop, in the page once there is something to
 *   put back.
 * - The place that was pressed, and 36 px under it, hold its words. Put back is 36 px or more from that place (receipt-place.ts), so a press
 *   repeated there removes nothing more and puts nothing back. **It stays at that place while the list around it changes** (what a check said of
 *   each item goes with any edit, and the lines above can take less room), until the person scrolls or goes on: put.ts's `bring`, as for the
 *   words that follow a question. The browser's scroll anchoring is off for what scrolls it meanwhile (`holdAnchor`).
 * - A press on the receipt itself, anywhere but Put back, leaves the focus on its words: Put back stays the next Tab stop however often the place
 *   of Remove is pressed.
 * - Put back is answered once: its press takes it away in the same step (`back` is no longer given), and what is said of it stands over its place
 *   (`backSaid`).
 *
 * Nothing here waits, ignores a press or follows a pointer.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { Box } from "./place";
import { bring, focusStill } from "./put";
import { isSaid, sayOver, useSeenHeld, type Answer } from "./question";
import { standBack, type Stood } from "./receipt-place";

/** The receipts whose words have had the focus: a list drawn again later (another tab of the panel, the outline shown again) does not take it. */
const told = new Set<number>();

/** Where a control was pressed to remove its item: the control's box from the item's top left, and the item's top in the window. */
export interface Pressed {
  box: Box;
  top: number;
}
/** The control that removed, measured as the press arrived: the receipt will stand where its item stands now. */
export function pressedIn(control: Element, item: Element | null): Pressed | null {
  if (!item) return null;
  const [c, i] = [control.getBoundingClientRect(), item.getBoundingClientRect()];
  return { box: { left: c.left - i.left, top: c.top - i.top, right: c.right - i.left, bottom: c.bottom - i.top }, top: i.top };
}

/**
 * While a receipt is held at its place, the browser's own scroll anchoring is off for the panel that scrolls it, as put.ts's `holdSeen` turns it off
 * for the page. As the receipt takes its height, anchoring scrolls the list to keep what is under the receipt still: that takes the receipt from
 * under the press, and reads as the person having scrolled. Returns what gives it back.
 */
const anchored = new WeakMap<HTMLElement, { held: number; was: string }>();
function holdAnchor(scroller: HTMLElement): () => void {
  // The page's is `useSeenHeld`'s.
  if (scroller === document.scrollingElement) return () => {};
  const a = anchored.get(scroller) ?? { held: 0, was: scroller.style.overflowAnchor };
  anchored.set(scroller, a);
  if (!a.held++) scroller.style.overflowAnchor = "none";
  let given = false;
  return () => {
    if (given) return;
    given = true;
    if (--a.held) return;
    scroller.style.overflowAnchor = a.was;
    anchored.delete(scroller);
  };
}

/**
 * What is said once Put back is pressed, over the place it had and as far around as a tap reaches (question.tsx, AnsweredOver): the item returns
 * there or near it, and a press repeated on the place must not meet its Remove, or anything else. Returns how to change the words, or take them away.
 */
export function backSaid(button: Element, words: string): (words: string | null) => void {
  const { top, left, width, height } = button.getBoundingClientRect();
  let mine: Answer = { id: "receipt", at: { top, left, width, height }, words, focus: false };
  sayOver(mine);
  return (next) => {
    // Only while they still stand: the person may have gone on, and what is said then is not this.
    if (!isSaid(mine)) return;
    sayOver(next === null ? null : (mine = { ...mine, words: next }));
  };
}

export function Receipt({ n, words, notes, refused, pressed, back, backName, backClass, testId }: {
  /** The receipt's number (receipts.ts). */
  n: number;
  /** "Removed “…”." */
  words: string;
  /** What has changed since that the person should know before putting it back. */
  notes?: readonly string[];
  /** Why it was not put back, the last time it was tried. `n` counts the tries. */
  refused?: { why: string; n: number } | null;
  pressed: Pressed | null;
  /** Put it back. Not given while there is nothing to put back yet, and once it is being put back. */
  back?: (button: HTMLElement, byKey: boolean) => void;
  /** The button's full name: "Put back Two hotels". */
  backName: string;
  backClass: string;
  testId: string;
}) {
  const ids = useId();
  const root = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [stood, setStood] = useState<Stood | null>(null);
  /** Just taken: it is kept where its item was pressed. Drawn again later (the outline shown again), it stands where the list puts it. */
  const [kept, setKept] = useState(() => !!pressed && !told.has(n));
  const held = useRef<{ scroller: HTMLElement; top: number } | null>(null);
  const free = useRef<(() => void) | null>(null);
  useSeenHeld(kept);
  useEffect(() => {
    if (!kept) return;
    return () => {
      free.current?.();
      free.current = null;
    };
  }, [kept]);
  useLayoutEffect(() => {
    const [el, b] = [root.current!, button.current!];
    if (pressed) {
      // As drawn, to the part of a pixel: Put back is 36 px from the control pressed, not 35.6. From the receipt's edges: its border and its padding.
      const [css, drawn] = [getComputedStyle(el), b.getBoundingClientRect()];
      const from = (edge: "Top" | "Left") => (parseFloat(css[`padding${edge}`]) || 0) + (parseFloat(css[`border${edge}Width`]) || 0);
      setStood(standBack(el.getBoundingClientRect().width, pressed.box, { width: Math.ceil(drawn.width), height: Math.ceil(drawn.height) }, from("Top"), from("Left")));
    }
    if (told.has(n)) return;
    told.add(n);
    focusStill(said.current);
    // Placed once, from where the control was pressed: a window that changes size later keeps the form it has.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    // On every render while it is kept: what is around it can change in more than one step (the removal is applied; what the checks said goes).
    if (!kept || !pressed) return;
    const el = root.current!;
    const at = document.activeElement;
    // The focus is elsewhere: the person has gone on, and nothing is held.
    if (at && at !== document.body && !el.contains(at)) return setKept(false);
    if (held.current) {
      const { scroller, top } = held.current;
      const end = scroller.scrollHeight - scroller.clientHeight;
      // Scrolled, and not only because there is less to scroll now.
      if (Math.abs(scroller.scrollTop - top) > 1 && !(top > end && scroller.scrollTop >= end - 1)) return setKept(false);
    }
    const scroller = bring(el, pressed.top);
    free.current ??= holdAnchor(scroller);
    held.current = { scroller, top: scroller.scrollTop };
  });
  // Refused: the words say why, and have the focus again; the button is back for when the reason is gone.
  const tries = refused?.n ?? 0;
  const tried = useRef(tries);
  useLayoutEffect(() => {
    if (tries === tried.current) return;
    tried.current = tries;
    focusStill(said.current);
  }, [tries]);
  const press = (e: ReactMouseEvent<HTMLButtonElement>) => back?.(e.currentTarget, e.detail === 0);
  /**
   * A press on the receipt that is not on Put back leaves the focus on its words. Left to the browser, it goes to whatever around the receipt can
   * take it (the panel, the page's main part), and Tab then leads somewhere else than Put back: a press repeated on the place of Remove does that.
   */
  const stay = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("button")) return;
    e.preventDefault();
    if (document.activeElement !== said.current) focusStill(said.current);
  };
  const pad = stood ? { paddingTop: `calc(var(--cf-rc-pad) + ${stood.drop}px)`, minHeight: stood.least } : undefined;
  return (
    <div className="cf-rc" data-form={stood?.form ?? "beside"} data-side={stood?.side ?? "left"} style={pad} ref={root} onMouseDown={stay} data-testid={testId} data-receipt={n}>
      <div className="cf-rc__said" style={stood?.words ? { minHeight: stood.words } : undefined}>
        <p className="cf-rc__words" role="status" tabIndex={-1} id={`${ids}-words`} ref={said} data-testid={`${testId}-words`}>
          {words}
          {notes?.map((note) => (
            <span key={note} className="cf-rc__note" data-testid={`${testId}-note`}>
              {" "}
              {note}
            </span>
          ))}
        </p>
        {refused && (
          <p className="cf-rc__refused" role="alert" data-testid={`${testId}-refused`}>
            {refused.why}
          </p>
        )}
      </div>
      {/* In its place from the start, so nothing moves when it can be pressed; until then, and once pressed, it is not there to press or to reach. */}
      <button type="button" className={`cf-rc__back ${backClass}`} aria-label={backName} aria-describedby={`${ids}-words`} onClick={press} disabled={!back} style={back ? undefined : { visibility: "hidden" }} ref={button} data-testid={`${testId}-back`}>
        Put back
      </button>
    </div>
  );
}
