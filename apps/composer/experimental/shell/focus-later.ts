/**
 * A deferred focus move that yields (V6 close, A1).
 *
 * Composer often moves focus a frame or two after a change, once the change has been drawn: entering Walk through puts
 * focus on the step's heading, leaving it puts focus back on the switch, Next moves it to the next step's heading, a
 * sheet takes focus when it opens. Between the change and the move a person, or their assistive technology, may already
 * have moved on. Before A1 the move landed anyway and took focus back from wherever they had gone.
 *
 * A move asked for here happens only if nothing more recent has happened since it was asked for:
 *
 * - **focus has not moved on.** Focus is still where it was when the move was asked for, or it was lost (on the body,
 *   or on an element that has since left the page) with whatever the change removed;
 * - **no key or pointer has been pressed since.** A key typed into a field, a click on text to select it, a press of
 *   another control: each is a newer intention, even when it leaves focus where it was;
 * - **no later move has been asked for.** The newest move wins; an older one is dropped. A fallback (`fallback`) is the
 *   exception: it drops nothing, and is made only where no other move is.
 *
 * When any of these fails, the move is simply not made: nothing else is changed, and whatever the person did stands.
 *
 * A move asked for when an action settles, after the person chose it and waited (`from`, RU-RL-1a), measures "focus has
 * moved on" from where they chose it instead: they, or their assistive technology, may have moved focus while it ran,
 * before the move was asked for. Focus still on the control they chose it with, or lost, is moved; focus on any other
 * element is left where it is. A key or press while it ran does not by itself stop the move: only focus put somewhere
 * else does. The two rules after the first still hold from the moment the move is asked for.
 *
 * The same count of presses tells other code whether the person has done anything since a moment it marked (`mark`
 * and `actedSince`): a Try again that settles is shown only to a designer who has not (A2). A turn of the wheel counts
 * too: scrolling is doing something.
 */

/** The few parts of a document this needs: a fake one stands in for it in unit tests (there is no DOM there). */
export interface FocusDocument {
  activeElement: unknown;
  body: unknown;
  addEventListener(type: "keydown" | "pointerdown" | "wheel", listener: () => void, capture: boolean): void;
}

/** Something that can take focus. */
export interface Focusable {
  isConnected: boolean;
  focus(options?: FocusOptions): void;
}

export interface FocusLaterOptions {
  /** How many animation frames to wait: 1, or 2 (the default) when the target is drawn by the change itself. */
  frames?: 1 | 2;
  preventScroll?: boolean;
  /** Called just before focusing, only if the move goes ahead (to scroll the target into view, for instance). */
  before?: (target: HTMLElement) => void;
  /**
   * A move made only where no other is: it never displaces a move asked for before it (which is made first, so the
   * fallback finds focus moved) and gives way to any asked for after it. For "if focus is nowhere, put it here".
   */
  fallback?: boolean;
  /**
   * RU-RL-1a (INTERACTION-READINESS.md RL1a-D2): the elements focus was on when the action that asks for this move began
   * (the control it was chosen with). With it, focus has moved on when it is on any other element, wherever it was when
   * the move was asked for; still on one of these, or lost, it is moved. Without it, measured from when it is asked for.
   */
  from?: readonly unknown[];
}

export type FocusLater = ((find: () => HTMLElement | null | undefined, options?: FocusLaterOptions) => void) & {
  /** A mark of this moment, for `actedSince`. */
  mark(): number;
  /** Whether a key, a press or a turn of the wheel has happened since `mark`. */
  actedSince(mark: number): boolean;
};

/**
 * Make a `focusLater` over a document and a frame scheduler. The application uses the one below, over the real
 * document and `requestAnimationFrame`; tests make their own.
 */
export function makeFocusLater(doc: () => FocusDocument | null, frame: (run: () => void) => void): FocusLater {
  let newest = 0;
  let pressed = 0;
  let listening: FocusDocument | null = null;
  const listen = (d: FocusDocument) => {
    if (listening === d) return;
    listening = d;
    // Capture, on the document: seen before any control's own handler, so a key or press that itself asks for a move
    // is counted before that move is asked for, and does not cancel it.
    const press = () => {
      pressed += 1;
    };
    d.addEventListener("keydown", press, true);
    d.addEventListener("pointerdown", press, true);
    d.addEventListener("wheel", press, true);
  };

  const later = (find: () => HTMLElement | null | undefined, options: FocusLaterOptions = {}) => {
    const d = doc();
    if (!d) return;
    listen(d);
    // A fallback takes no ticket of its own, so it drops no move already asked for; any later one still drops it.
    const ticket = options.fallback ? newest : ++newest;
    const focusWhenAsked = d.activeElement;
    const pressesWhenAsked = pressed;
    const run = () => {
      if (ticket !== newest) return;
      if (pressed !== pressesWhenAsked) return;
      const now = d.activeElement as Partial<Focusable> | null;
      const lost = !now || now === d.body || now.isConnected === false;
      const stayed = options.from ? options.from.includes(now) : now === focusWhenAsked;
      if (!lost && !stayed) return;
      const target = find();
      if (!target) return;
      options.before?.(target);
      target.focus(options.preventScroll ? { preventScroll: true } : undefined);
    };
    if ((options.frames ?? 2) === 1) frame(run);
    else frame(() => frame(run));
  };
  return Object.assign(later, {
    mark() {
      const d = doc();
      if (d) listen(d);
      return pressed;
    },
    actedSince(mark: number) {
      return pressed !== mark;
    },
  });
}

/** The application's deferred focus move: see the comment at the top of this file. */
export const focusLater: FocusLater = makeFocusLater(
  () => (typeof document === "undefined" ? null : (document as unknown as FocusDocument)),
  (run) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 16);
  },
);
