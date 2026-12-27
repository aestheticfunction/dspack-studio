"use client";
/**
 * A question in place, before something that cannot simply be done again (CSA-1; docs/repositioning/d1-publication/functional/CONFIRMATION-FOUNDATION.md;
 * the standard is CONFIRMATION-SAFETY.md, section 4). Presentation and interaction only: which question is open, how it is drawn, where the
 * focus goes, and the words that hold its place once it is answered. **What may be asked, and what an act does, stay with whoever asks.**
 *
 *   const q = useQuestion();
 *   <button {...q.asks("remove-3", "instead")}>Remove…</button>      the control: it asks, and while asked cancels
 *   {q.asked === "remove-3" && <Ask q={q} title="Remove it?" act={…} keep={…}>What will happen.</Ask>}
 *   <Answered q={q} />                                               what was done, in the question's place
 *
 * - One question at a time in the page: asking a second cancels the first, in the same step.
 * - It is answered once. The press that acts closes it, in the same step, and its place then holds words and no control (CF-D6).
 * - Escape cancels the question and nothing around it.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject } from "react";
import { GAP, type Box, type Stand } from "./place";
import { bring, focusStill, holdSeen, putQuestion, unput, type Put } from "./put";

interface Asked {
  id: string;
  stand: Stand;
  pressed: Box | null;
}
export interface Answer {
  id: string;
  /** Where the acting button stood when it was pressed. */
  at: { top: number; left: number; width: number; height: number };
  words: string;
  /** Whether the words take the focus: not where the act itself gives it a place. */
  focus: boolean;
  /** The act is already said in a live region: these are only seen. */
  announced?: boolean;
}
/** The words of an act that takes the question's part of the page with it: they are said over what comes to its place (AnsweredOver). */
const page: { answer: Answer | null; draw: (() => void) | null } = { answer: null, draw: null };
export const sayOver = (answer: Answer | null) => {
  if (page.answer === answer) return;
  page.answer = answer;
  page.draw?.();
};
/** Whether these are the words that stand. */
export const isSaid = (answer: Answer) => page.answer === answer;
/** What the act does, by whoever asks. It may return what is then said: that it was done, or why not. */
export type Run = (byKey: boolean) => void | string | Promise<void | string>;
export interface Question {
  /** Which question is open. */
  asked: string | null;
  /** The control that asks: its handler, and what it is found by when the focus goes back to it. */
  asks: (id: string, stand: Stand) => { "data-asks": string; onClick: (e: ReactMouseEvent<HTMLElement>) => void };
  /** Ask from somewhere else: `pressed` is where a pointer pressed to ask it, null for a key. */
  ask: (id: string, stand: Stand, pressed: Box | null) => void;
  /** Cancel. The page and the focus go back. */
  keep: () => void;
  /** Close what is open, and move nothing: what it is about is no longer the thing shown. */
  drop: () => void;
  /** Take away the words of the last answer. */
  hush: () => void;
  /** For Ask and Answered. */
  own: {
    now: Asked | null;
    answer: Answer | null;
    put: (p: Put) => void;
    act: (button: HTMLElement, byKey: boolean, run: Run, words: string, how: { focus: boolean; leaves: boolean }) => void;
  };
}

/**
 * Whether Escape is `question`'s: the focus is in it, on what holds it, or nowhere. A press on its words gives the focus to the panel around it
 * (CF-N4), and that is no other field. In another field, or another dialog, Escape is that one's.
 */
function escapes(question: Element | null | undefined) {
  const at = document.activeElement;
  return !at || at === document.body || (!!question && (question.contains(at) || at.contains(question)));
}

/** The one that is open in the page, and the one whose answer is shown. */
let open: { close: () => void } | null = null;
let said: { hush: () => void } | null = null;
/** A dialog is to ask (dialog.tsx): it is the one question, and nothing said before it stays. */
export function alone() {
  open?.close();
  said?.hush();
  open = said = null;
  sayOver(null);
}

/** While `on`, what is seen is held (put.ts): from before what is drawn is laid out until after it has gone. */
export function useSeenHeld(on = true) {
  const free = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (on) free.current ??= holdSeen();
  }, [on]);
  useEffect(() => {
    if (!on) return;
    return () => {
      free.current?.();
      free.current = null;
    };
  }, [on]);
}

const openerOf = (id: string) => document.querySelector<HTMLElement>(`[data-asks="${CSS.escape(id)}"]`);

export function useQuestion(): Question {
  const [now, setNow] = useState<Asked | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const live = useRef<Asked | null>(null);
  const placed = useRef<Put | null>(null);
  const back = useRef<(Asked & { put: Put | null }) | null>(null);
  const me = useRef({ close: () => {}, hush: () => {} });
  const set = (next: Asked | null) => {
    live.current = next;
    setNow(next);
  };
  me.current.close = () => set(null);
  me.current.hush = () => setAnswer(null);

  const ask: Question["ask"] = (id, stand, pressed) => {
    if (open !== me.current) open?.close();
    open = me.current;
    said?.hush();
    said = null;
    sayOver(null);
    back.current = null;
    placed.current = null;
    set({ id, stand, pressed });
  };
  const over = () => {
    if (open === me.current) open = null;
    set(null);
  };
  const keep = () => {
    if (!live.current) return;
    // Read now: once the question has gone the page is shorter, and may have been scrolled for that alone.
    const put = placed.current;
    back.current = { ...live.current, put: put && Math.abs(put.scroller.scrollTop - put.now) <= 1 ? put : null };
    over();
  };
  useLayoutEffect(() => {
    const to = back.current;
    back.current = null;
    if (now || !to) return;
    // The page as it was, unless the person has moved it: the control where it was pressed. The focus is on it again.
    const opener = openerOf(to.id);
    if (to.put) {
      if (to.stand !== "elsewhere" && to.pressed && opener) bring(opener, to.pressed.top, to.put.scroller, null);
      else to.put.scroller.scrollTop = to.put.was;
    }
    focusStill(opener);
  }, [now]);
  useEffect(
    () => () => {
      if (open === me.current) open = null;
      if (said === me.current) said = null;
    },
    [],
  );

  return {
    asked: now?.id ?? null,
    asks: (id, stand) => ({ "data-asks": id, onClick: (e) => (live.current?.id === id ? keep() : ask(id, stand, e.currentTarget.getBoundingClientRect())) }),
    ask,
    keep,
    drop: () => {
      if (live.current) over();
    },
    hush: () => setAnswer(null),
    own: {
      now,
      answer,
      put: (p) => void (placed.current = p),
      act: (button, byKey, run, words, { focus, leaves }) => {
        const id = live.current?.id;
        if (!id) return; // answered already
        const { top, left, width, height } = button.getBoundingClientRect();
        over();
        const mine: Answer = { id, at: { top, left, width, height }, words, focus };
        if (leaves) sayOver(mine);
        else {
          setAnswer(mine);
          said = me.current;
        }
        void Promise.resolve(run(byKey)).then((result) => {
          if (!result) return;
          if (!leaves) setAnswer((a) => (a && a.at === mine.at ? { ...a, words: result } : a));
          else if (page.answer === mine) sayOver({ ...mine, words: result });
        });
      },
    },
  };
}

interface Choice {
  label: string;
  testId?: string;
  className: string;
}

/**
 * The question itself. `title` asks it, `children` say what will happen, `act` names the act. The two buttons are drawn as those around them are;
 * `ghost` is the label of the control it replaces, where the question can also be asked from elsewhere: the safe choice is then as wide as it.
 */
export function Ask({ q, title, children, act, keep, className = "", titleClass, testId, wordsTestId, ghost }: { q: Question; title: string; children: ReactNode; act: Choice & { run: Run; /** Said while it runs. */ doing: string; /** The act gives the focus a place of its own. */ focusElsewhere?: boolean; /** The act takes this part of the page with it. */ leaves?: boolean }; keep: Choice; className?: string; titleClass?: string; testId?: string; wordsTestId?: string; ghost?: string }) {
  const ids = useId();
  const root = useRef<HTMLDivElement>(null);
  const { now, put } = q.own;
  const asked = useRef(q);
  asked.current = q;
  useSeenHeld();
  useLayoutEffect(() => {
    if (root.current && now) put(putQuestion(root.current, now.stand, now.pressed, openerOf(now.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
  useEffect(() => {
    const el = root.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (!escapes(el) && document.activeElement?.getAttribute("data-asks") !== asked.current.asked) return;
      e.preventDefault();
      e.stopPropagation();
      asked.current.keep();
    };
    const width = window.innerWidth;
    const onResize = () => window.innerWidth !== width && unput(el);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return (
    <div className={`cf ${className}`} role="group" aria-labelledby={`${ids}-title`} aria-describedby={`${ids}-what`} data-testid={testId} ref={root}>
      <div className="cf__words" data-testid={wordsTestId}>
        <p className={titleClass ?? "cf__title"} id={`${ids}-title`}>
          {title}
        </p>{" "}
        <div className="cf__what" id={`${ids}-what`}>
          {children}
        </div>
      </div>
      {/* Where the acting button is, when it is outside what is seen: put.ts writes it. */}
      <p className="cf__where" hidden />
      {ghost && (
        <span className={`cf__ghost ${keep.className}`} aria-hidden="true">
          {ghost}
        </span>
      )}
      <button type="button" className={`cf__act ${act.className}`} aria-describedby={`${ids}-what`} onClick={(e) => q.own.act(e.currentTarget, e.detail === 0, act.run, act.doing, { focus: !act.focusElsewhere, leaves: !!act.leaves })} data-testid={act.testId}>
        {act.label}
      </button>
      <button type="button" className={`cf__keep ${keep.className}`} aria-describedby={`${ids}-title ${ids}-what`} onClick={q.keep} data-testid={keep.testId}>
        {keep.label}
      </button>
    </div>
  );
}

/**
 * What was done, or why not, in the place the question had: words, no control, so the same press again meets nothing (CF-D6). It stands where the acting
 * button stood, a tap's reach beyond it above and below, and stays there while the page around it changes, unless the person scrolls. It goes when
 * another question is asked, or with the part of the page it is in. It brings nothing back. `announced`: the act is already
 * said in a live region.
 */
export function Answered({ q, className = "", announced, testId = "confirm-answer" }: { q: Question; className?: string; announced?: boolean; testId?: string }) {
  const { answer } = q.own;
  return answer ? <Held key={answer.at.top} answer={answer} className={className} announced={announced} testId={testId} /> : null;
}
function Held({ answer, className, announced, testId }: { answer: Answer; className: string; announced?: boolean; testId: string }) {
  const el = useRef<HTMLParagraphElement>(null);
  const held = useRef<{ scroller: HTMLElement; top: number } | null>(null);
  /** Where the act left the focus: once it is elsewhere, the person has gone on, and nothing is held. */
  const anchor = useRef<Element | null>(null);
  const left = useRef(false);
  useSeenHeld();
  useLayoutEffect(() => {
    // On every render of what holds it: what is around it can change in more than one step.
    if (left.current) return;
    if (answer.focus && !held.current) focusStill(el.current);
    const at = document.activeElement;
    if (at && at !== document.body && at !== el.current) {
      if (answer.focus || (anchor.current && anchor.current !== at)) return void (left.current = true);
      anchor.current = at;
    }
    if (held.current) {
      const { scroller, top } = held.current;
      const end = scroller.scrollHeight - scroller.clientHeight;
      // Scrolled, and not only because there is less to scroll now.
      if (Math.abs(scroller.scrollTop - top) > 1 && !(top > end && scroller.scrollTop >= end - 1)) return void (left.current = true);
    }
    const scroller = bring(el.current!, answer.at.top - GAP);
    held.current = { scroller, top: scroller.scrollTop };
  });
  return (
    <p className={`cf-said ${className}`} role={announced ? undefined : "status"} tabIndex={-1} ref={el} style={{ minHeight: answer.at.height + 2 * GAP }} data-testid={testId}>
      {answer.words}
    </p>
  );
}

/**
 * The same, for an act that takes the question's part of the page with it: once in the page, over whatever comes to the place, as far around it as a tap
 * reaches. Without it a press repeated there goes on into that: an example opened, then made one of the project's screens. It is gone as soon as the
 * person does anything else: a press elsewhere, a key, a turn of the wheel, another question.
 */
export function AnsweredOver() {
  const [, setDrawn] = useState(0);
  const el = useRef<HTMLParagraphElement>(null);
  const { answer } = page;
  useSeenHeld(!!answer);
  useEffect(() => {
    page.draw = () => setDrawn((n) => n + 1);
    return () => {
      page.draw = null;
      page.answer = null;
    };
  }, []);
  useEffect(() => {
    if (!answer) return;
    const away = (e: Event) => {
      if (e.type === "keydown" || !el.current?.contains(e.target as Node)) sayOver(null);
    };
    const kinds = ["pointerdown", "keydown", "wheel"];
    for (const k of kinds) document.addEventListener(k, away, true);
    return () => {
      for (const k of kinds) document.removeEventListener(k, away, true);
    };
  }, [answer]);
  if (!answer) return null;
  const { top, left, width, height } = answer.at;
  const wide = Math.min(Math.max(width + 2 * GAP, 240), window.innerWidth);
  return (
    <p className="cf-said cf-said--over" role={answer.announced ? undefined : "status"} aria-live={answer.announced ? "off" : "polite"} tabIndex={-1} ref={el} style={{ top: top - GAP, minHeight: height + 2 * GAP, width: wide, left: Math.max(0, Math.min(left - GAP, window.innerWidth - wide)) }} data-testid="confirm-answer-over">
      {answer.words}
    </p>
  );
}

/**
 * For a confirmation that is drawn elsewhere (the Playground's): the focus is on its safe choice when it opens and on `after()` when it goes, and
 * Escape cancels it.
 */
export function useSafeChoice(open: boolean, safe: RefObject<HTMLElement | null>, after: () => HTMLElement | null | undefined, cancel: () => void) {
  const was = useRef(false);
  const latest = useRef({ after, cancel });
  latest.current = { after, cancel };
  useLayoutEffect(() => {
    if (open === was.current) return;
    was.current = open;
    focusStill(open ? safe.current : latest.current.after());
  }, [open, safe]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !escapes(safe.current?.parentElement)) return;
      e.preventDefault();
      e.stopPropagation();
      latest.current.cancel();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open, safe]);
}
