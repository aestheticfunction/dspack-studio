"use client";
/**
 * A question in a modal dialog, before something that cannot simply be done again (CSA-2; docs/repositioning/d1-publication/functional/
 * CONFIRMATION-DIALOGS.md; the standard is CONFIRMATION-SAFETY.md, section 4). As question.tsx, presentation and interaction only: how it is drawn,
 * where it stands from the place pressed, where the focus goes, and the words that hold the acting button's place afterwards. **What may be asked, and
 * what an act does, stay with whoever asks**: it is drawn while its owner draws it, and goes when its owner takes it away.
 *
 * - Its buttons are always seen: its words scroll, they do not. Its acting button is clear of the pressed place (dialog-place.ts).
 * - It is answered once. While what it does runs, both buttons are disabled and nothing cancels it.
 * - Escape cancels it wherever the focus is, and Tab stays in it; nothing behind it hears either key.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Box } from "./place";
import { focusStill } from "./put";
import { openDialog, putDialog, unputDialog } from "./put-dialog";
import { alone, isSaid, sayOver, useSeenHeld, type Answer, type Run } from "./question";

interface Props {
  title: string;
  /** What will happen. */
  children?: ReactNode;
  act: {
    label: string;
    /** On the button while it runs, and in its place until what it returns is said. */
    doing: string;
    run: Run;
    className: string;
    testId: string;
    /** Something in the dialog is still to be chosen. */
    unready?: boolean;
    /** The number of a project's compositions, as the page counted them (A6.1). */
    compositions?: string;
  };
  keep: { label: string; className: string; testId?: string };
  cancel: () => void;
  /** Where a pointer pressed to ask it; null for a key. */
  pressed: Box | null;
  testId: string;
  kind?: string;
}

export function AskDialog({ title, children, act, keep, cancel, pressed, testId, kind }: Props) {
  const ids = useId();
  const root = useRef<HTMLDialogElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const answer = useRef<Answer | null>(null);
  const [{ busy }, setRun] = useState({ busy: false });
  const [cut, setCut] = useState(false);
  const latest = useRef({ busy, cancel, gone: false });
  Object.assign(latest.current, { busy, cancel });

  useSeenHeld();
  useLayoutEffect(() => {
    const [d, now] = [root.current!, latest.current];
    now.gone = false;
    alone();
    if (!d.open) openDialog(d);
    putDialog(d, pressed);
    const width = window.innerWidth;
    // The window changed: the place taken in the old one no longer holds.
    const onResize = () => (window.innerWidth !== width || d.getBoundingClientRect().bottom > window.innerHeight) && unputDialog(d);
    // Its own keys, before anything behind it hears them: an open sheet closes at Escape, and moves the focus into itself at Tab (frame.ts). At Escape
    // the browser then cancels the dialog, or closes a list open in it. Tab goes round inside it, either way.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      e.stopPropagation();
      if (e.key === "Escape") return void (now.busy && e.preventDefault());
      const stops = [...d.querySelectorAll<HTMLElement>("button:enabled, select:enabled, input:enabled, textarea:enabled, [tabindex='0']")];
      const at = stops.indexOf(document.activeElement as HTMLElement); // -1: on the dialog itself, after a press on its words
      if (e.shiftKey ? at > 0 : at >= 0 && at < stops.length - 1) return;
      e.preventDefault();
      stops.at(e.shiftKey ? -1 : 0)?.focus();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey, true);
    return () => {
      now.gone = true;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey, true);
      d.close();
      if (!answer.current) return;
      // Closed, the browser gives the focus back to what asked. It is answered now, and where the focus goes is its owner's to say: until then a key
      // held down is pressed on nothing, and does not ask again.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      sayOver(answer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Words that do not all fit are scrolled by key too.
  useLayoutEffect(() => {
    const w = words.current!;
    setCut(w.scrollHeight > w.clientHeight + 1);
  });
  useEffect(() => {
    // The button that acted is disabled now, and holds no focus. Once what it did is over and the dialog is still here, it is asked again.
    if (busy) focusStill(root.current);
    else answer.current = null;
  });

  const run = async (button: HTMLElement, byKey: boolean) => {
    if (answer.current) return; // answered already
    const { top, left, width, height } = button.getBoundingClientRect();
    /** What stands in its place once the dialog has gone; nothing, if there is nothing to say. */
    const say = (words: string | void) => {
      const was = answer.current;
      answer.current = words ? { id: testId, at: { top, left, width, height }, words, focus: false, announced: true } : null;
      if (was && isSaid(was)) sayOver(answer.current);
    };
    say(act.doing);
    try {
      const does = act.run(byKey);
      if (does instanceof Promise) setRun({ busy: true });
      say(does instanceof Promise ? await does : does);
    } finally {
      setRun({ busy: false });
    }
  };
  return (
    <dialog
      ref={root}
      className="cfd"
      tabIndex={-1}
      aria-labelledby={`${ids}-title`}
      aria-describedby={children ? `${ids}-what` : undefined}
      aria-busy={busy || undefined}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!busy) cancel();
      }}
      onClose={(e) => {
        // Closed by the browser without asking (a second request to close it).
        if (e.target !== e.currentTarget || latest.current.gone) return;
        if (busy) e.currentTarget.showModal();
        else cancel();
      }}
      data-testid={testId}
      data-kind={kind}
    >
      <div className="cfd__words" ref={words} data-cut={cut || undefined} tabIndex={cut ? 0 : undefined} role={cut ? "group" : undefined} aria-labelledby={cut ? `${ids}-title` : undefined}>
        <h2 className="cfd__title" id={`${ids}-title`}>
          {title}
        </h2>
        {children && (
          <div className="cfd__what" id={`${ids}-what`}>
            {children}
          </div>
        )}
      </div>
      {/* Where the acting button is, when it is outside what is seen: put-dialog.ts writes it. */}
      <p className="cf__where" hidden />
      <div className="cfd__answers">
        <button type="button" className={`cf__keep ${keep.className}`} disabled={busy} onClick={() => cancel()} data-testid={keep.testId}>
          {keep.label}
        </button>
        <button type="button" className={`cf__act ${act.className}`} disabled={busy || act.unready} onClick={(e) => void run(e.currentTarget, e.detail === 0)} data-testid={act.testId} data-compositions={act.compositions}>
          {busy ? act.doing : act.label}
        </button>
      </div>
    </dialog>
  );
}
