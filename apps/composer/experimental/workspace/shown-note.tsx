/**
 * C5b: what the workspace says when a person tries to change a shown control (docs/repositioning/d1-publication/v4/C5.md,
 * rule 2 as corrected, and rule 4). A shown control keeps the state the design gives it, because no action carries
 * its value; pressing it, typing into it or choosing in it changes nothing, and the note says why, where the canvas
 * says what a button would send. It names the control and the kind of value, never a value: nothing was entered.
 */
import { useEffect } from "react";
import { SHOWN_PRESS, shownValueWords, type ShownPress } from "@dspack-studio/shadcn-form-renderers";

/** Listen, on an element around the canvas, for a shown control's press (the event bubbles from the control). */
export function useShownPress(around: HTMLElement | null, on: (press: ShownPress) => void): void {
  useEffect(() => {
    if (!around) return;
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<ShownPress>).detail;
      if (detail && typeof detail.component === "string") on(detail);
    };
    around.addEventListener(SHOWN_PRESS, listener);
    return () => around.removeEventListener(SHOWN_PRESS, listener);
  }, [around, on]);
}

const named = (press: ShownPress) => (press.label ? `“${press.label}”` : "This control");

/** The sentence, for a live region. */
export function shownSentence(press: ShownPress): string {
  return `Shown as designed. ${named(press)} doesn’t change here: ${shownValueWords(press.component)} is not sent by any action.`;
}

/** The note's text, for the canvas. */
export function ShownNoteText({ press }: { press: ShownPress }) {
  return (
    <>
      <strong>Shown as designed.</strong> {named(press)} doesn&rsquo;t change here: {shownValueWords(press.component)} is not sent by any action.
    </>
  );
}
