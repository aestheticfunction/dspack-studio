"use client";

/**
 * V6a (docs/repositioning/d1-publication/v6/V6.0.md, section 9; criterion 17): the experimental build presents a notice
 * by its kind. The shell loads this behind the literal flag, so a default build keeps its notice box unchanged.
 *
 * - A **fact** about the project ("Opened …") or a **confirmation** ("Saved …", "Flows saved.") is a toast: a status
 *   that takes no focus, stays about six seconds (longer while it is hovered or holds focus), and leaves. Escape inside it
 *   dismisses it. A fact is said once per project in the session: a revisit or a reload does not repeat it. Its "Project
 *   details" opens the project chip's popover, which holds what the old notice box repeated (app-bar.tsx).
 * - **Progress** ("Saving: …") is a quiet status where the notice was, with no control: the toast follows when it ends.
 * - A **refusal** and a **failure** stay where they were raised until dismissed: a failure as an alert. A notice with no
 *   kind is shown this way, the safe default. A failure is never a toast, and a toast never covers one: the toast sits
 *   at the foot of the window, the notice under the bar.
 * - **A later notice never hides an unresolved failure.** The application has one notice at a time, so when another
 *   replaces a failure that was not dismissed, the failure is held here and stays on screen above the new one, until the
 *   person dismisses it or leaves it behind by choosing a destination from the bar (V3). A refusal is the answer to one
 *   attempt, and the next attempt's answer replaces it, as before.
 * - **V6b: a failure is resolved by its own operation only.** A notice may name the operation it belongs to (its
 *   subject, "keep:3"). A later success of that same operation clears the failure it raised; a success of anything else
 *   leaves it on screen.
 *
 * The toast never stands in the way: presses pass through it to what is under it, except on its one button. Escape in
 * it puts focus back where it was before the toast.
 *
 * **V6 close, B4: it covers nothing that matters.** While a draft is on Build's stage the toast is said in the draft's
 * Keep bar, in room of its own above the bar's buttons (toast-dock.ts), so it covers neither the buttons, the artboard,
 * the Inspector nor the focused control. Elsewhere it floats at the window's foot, and moves off what it would cover: a
 * bar stuck to the window's foot or the Inspector (marked data-toast-avoid), and the focused control (toast-place.ts).
 *
 * **C-1 (the final V6 review): the pointer holds the toast only by moving onto it.** A toast drawn under a pointer that
 * rests where Keep or Draft it was pressed is not being looked at, so it is held by a move over it, not by the pointer's
 * mere presence. And a change of place (into a Keep bar, out of one, into another) draws the toast anew: the old node's
 * hover is gone with it, and no leave would ever come for it, so the hover hold ends there, and focus holds it only if
 * focus is still in it. Before this a notice drawn docked for one frame under the pointer, then floating, stayed for good.
 *
 * **A1, C-A1-2: a save whose source record the connected agent did not keep.** The save is an ordinary confirmation (the
 * toast); the loss is a warning of its own beside the notices, said whole, never shortened to its first sentence, never
 * expiring, and said again for each save that loses the record. It takes no focus, and stays until dismissed.
 *
 * **A6a: an imported file's compositions, which this build does not keep** (PORTABILITY.md decision P4). The import
 * opens the project with its ordinary "Opened …" toast; that the file's compositions were not kept is a warning of its
 * own beside it, as A1's: said whole, a status that takes no focus, staying across destinations until dismissed.
 * Dismissing it puts focus on the page's main content, so the keyboard is not left on a control that has gone.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useComposer, type NoticeKind } from "../../app/state";
import { nextHeld, type Held } from "./notice-hold";
import { placeToast, type ToastPlace } from "./toast-place";
import { useToastDock } from "./toast-dock";

/** The event the toast's Project details sends; the application bar opens the chip's popover on it. */
export const PROJECT_DETAILS_EVENT = "composer:project-details";

/** About six seconds, as the specification says; the time runs only while the pointer is not over it and focus not in it. */
export const TOAST_MS = 6000;

export interface NoticesProps {
  /** The notice that was on screen when the person last chose a destination from the bar (V3): not shown again. */
  left: string | null;
  /** How many times the person has chosen a destination from the bar: held failures are left behind with the notice. */
  departures: number;
  /** The shell's current view. */
  view: string;
}

const toastKind = (kind: NoticeKind | null) => kind === "fact" || kind === "confirmation";

/** A fact is said once per project in this session. Session storage may be refused; then it is said each time. */
const SAID = "composer.experimental.notice.said";
function saidBefore(key: string): boolean {
  try {
    const said = JSON.parse(sessionStorage.getItem(SAID) ?? "[]") as unknown;
    return Array.isArray(said) && said.includes(key);
  } catch {
    return false;
  }
}
function markSaid(key: string) {
  try {
    const said = JSON.parse(sessionStorage.getItem(SAID) ?? "[]") as unknown;
    const list = Array.isArray(said) ? said.filter((k): k is string => typeof k === "string") : [];
    if (!list.includes(key)) sessionStorage.setItem(SAID, JSON.stringify([...list, key].slice(-50)));
  } catch {
    /* storage refused: the fact is said again next time, which is honest */
  }
}

/** A fact's toast says its first sentence ("Opened “Expense app”"); the rest is in the chip's popover. */
function headline(text: string, kind: NoticeKind | null) {
  if (kind !== "fact") return text;
  const end = text.search(/[.”"]\s/);
  if (end < 0) return text.replace(/\.$/, "");
  return text.slice(0, text[end] === "." ? end : end + 1);
}

export function Notices({ left, departures, view }: NoticesProps) {
  const { notice, noticeKind, noticeSubject, dismissNotice, activeProject, sourceWarning, dismissSourceWarning, importWarning, dismissImportWarning } = useComposer();
  // Failures another notice replaced before they were dismissed, oldest first.
  const [held, setHeld] = useState<readonly Held[]>([]);
  const previous = useRef<Held | null>(null);
  useEffect(() => {
    const was = previous.current;
    const now = notice ? { text: notice, kind: noticeKind, subject: noticeSubject } : null;
    previous.current = now;
    // V6a: a later notice never hides an unresolved failure. V6b: a success clears its own operation's failures only.
    setHeld((h) => nextHeld(h, was, now));
  }, [notice, noticeKind, noticeSubject]);
  // Choosing a destination from the bar leaves what was on screen behind (V3): the notice, and the failures held with it.
  const departed = useRef(departures);
  useEffect(() => {
    if (departed.current === departures) return;
    departed.current = departures;
    setHeld([]);
    previous.current = null;
  }, [departures]);
  const shownHeld = held.filter((h) => h.text !== notice);
  const release = (text: string) => setHeld((h) => h.filter((x) => x.text !== text));
  const projectId = activeProject?.id ?? null;
  // A fact already said in this session for this project is not said again, and leaves the state at once.
  // Keyed by the fact itself ("Opened “Expense app”…"), which names the project: the project may be set a moment after it.
  const factKey = noticeKind === "fact" && notice ? notice : null;
  // Decided once, when the notice arrives: saying it marks it said, so a later render must not read it as a repeat.
  const seen = useRef<{ notice: string | null; repeat: boolean }>({ notice: null, repeat: false });
  if (seen.current.notice !== notice) seen.current = { notice, repeat: factKey !== null && saidBefore(factKey) };
  const repeat = seen.current.repeat;
  useEffect(() => {
    if (factKey === null) return;
    if (repeat) dismissNotice();
    else markSaid(factKey);
  }, [factKey, repeat, dismissNotice]);

  const current = !notice || notice === left ? null : notice;
  let toast: ReactNode = null;
  let stays: ReactNode = null;
  if (current && toastKind(noticeKind)) {
    if (!repeat) toast = <Toast key={current} text={current} kind={noticeKind} onGone={dismissNotice} details={noticeKind === "fact" && projectId !== null} />;
  } else if (current && !(view === "compositions" && current.startsWith("Opened “"))) {
    // V4.1: the project's "Opened …" notice is not repeated above the Compositions gallery.
    stays = <Stay text={current} kind={noticeKind} onDismiss={dismissNotice} />;
  }
  const warning = sourceWarning ? <SourceWarning key={sourceWarning.id} text={sourceWarning.text} onDismiss={dismissSourceWarning} /> : null;
  const imported = importWarning ? <ImportWarning key={importWarning.id} text={importWarning.text} onDismiss={dismissImportWarning} /> : null;
  if (shownHeld.length === 0 && !stays && !warning && !imported) return toast;
  return (
    <>
      <div className="nt-wrap">
        <style>{NOTICE_CSS}</style>
        {imported}
        {warning}
        {shownHeld.map((h) => (
          <Stay key={h.text} text={h.text} kind={h.kind} onDismiss={() => release(h.text)} />
        ))}
        {stays}
      </div>
      {toast}
    </>
  );
}

function Stay({ text, kind, onDismiss }: { text: string; kind: NoticeKind | null; onDismiss: () => void }) {
  const progress = kind === "progress";
  return (
    <div className={`nt nt--${kind ?? "refusal"}`} data-testid="notice" data-kind={kind ?? "refusal"} role={kind === "failure" ? "alert" : "status"} aria-live={kind === "failure" ? undefined : "polite"} aria-busy={progress || undefined}>
      <p className="nt__text">{text}</p>
      {!progress && (
        <button type="button" className="nt__dismiss" onClick={onDismiss} aria-label={`Dismiss: ${text.length > 80 ? `${text.slice(0, 77)}…` : text}`}>
          Dismiss
        </button>
      )}
    </div>
  );
}

/** A1, C-A1-2: the provenance warning. A status (polite), not an alert: the screen was saved; nothing failed. */
function SourceWarning({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <div className="nt nt--warning" data-testid="notice-source-warning" data-kind="warning" role="status" aria-live="polite">
      <p className="nt__text" data-testid="notice-source-warning-text">
        {text}
      </p>
      <button type="button" className="nt__dismiss" onClick={onDismiss} aria-label={`Dismiss: ${text.slice(0, 77)}…`}>
        Dismiss
      </button>
    </div>
  );
}

/** A6a: the import's warning that the file's compositions were not kept. A status (polite): the import succeeded. */
function ImportWarning({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <div className="nt nt--warning" data-testid="notice-import-warning" data-kind="warning" role="status" aria-live="polite">
      <p className="nt__text" data-testid="notice-import-warning-text">
        {text}
      </p>
      <button
        type="button"
        className="nt__dismiss"
        data-testid="notice-import-warning-dismiss"
        onClick={() => {
          onDismiss();
          document.getElementById("main-content")?.focus();
        }}
        aria-label={`Dismiss: ${text.slice(0, text.indexOf(".") + 1)}`}
      >
        Dismiss
      </button>
    </div>
  );
}

function Toast({ text, kind, details, onGone }: { text: string; kind: NoticeKind | null; details: boolean; onGone: () => void }) {
  const [held, setHeld] = useState({ hover: false, focus: false });
  // Said in a draft's Keep bar while there is one; floating, and moved off what it would cover, otherwise (B4).
  const dock = useToastDock();
  const self = useRef<HTMLDivElement | null>(null);
  const [place, setPlace] = useState<ToastPlace>({ lift: 0, shift: 0, top: false });
  const placed = useRef(place);
  const replace = useCallback(() => {
    const el = self.current;
    if (!el || dock) return;
    const next = placeToast(el, placed.current);
    const was = placed.current;
    if (next.lift === was.lift && next.shift === was.shift && next.top === was.top) return;
    placed.current = next;
    setPlace(next);
  }, [dock]);
  useEffect(() => {
    if (dock) return;
    replace();
    let frame = 0;
    const soon = () => {
      if (!frame) frame = window.requestAnimationFrame(() => {
        frame = 0;
        replace();
      });
    };
    // Focus moves are answered at once, before anything reads the page; a scroll or a resize in the next frame. A bar
    // that comes or goes without either is caught by the short tick, for as long as the toast is on screen.
    document.addEventListener("focusin", replace);
    document.addEventListener("focusout", soon);
    window.addEventListener("scroll", soon, { capture: true, passive: true });
    window.addEventListener("resize", soon);
    const tick = window.setInterval(replace, 300);
    return () => {
      document.removeEventListener("focusin", replace);
      document.removeEventListener("focusout", soon);
      window.removeEventListener("scroll", soon, { capture: true });
      window.removeEventListener("resize", soon);
      window.clearInterval(tick);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [dock, replace]);
  const left = useRef(TOAST_MS);
  const gone = useRef(onGone);
  gone.current = onGone;
  // Where focus was before it came into the toast, to give it back when Escape dismisses the toast.
  const from = useRef<HTMLElement | null>(null);
  // A change of place draws the toast anew (C-1): what held the old node is gone with it. The pointer holds it again by
  // moving onto the new one; focus holds it only if it is in it (a browser may not say blur when a focused node goes).
  useEffect(() => {
    setHeld((h) => {
      const focus = h.focus && !!self.current?.contains(document.activeElement);
      return h.hover || focus !== h.focus ? { hover: false, focus } : h;
    });
  }, [dock]);
  // The time runs only while the toast is neither hovered nor focused; it resumes with what was left.
  useEffect(() => {
    if (held.hover || held.focus) return;
    const began = Date.now();
    const timer = window.setTimeout(() => gone.current(), left.current);
    return () => {
      window.clearTimeout(timer);
      left.current = Math.max(1000, left.current - (Date.now() - began));
    };
  }, [held.hover, held.focus]);
  const floating = dock
    ? undefined
    : ({ "--nt-lift": `${place.lift}px`, "--nt-shift": `${place.shift}px` } as CSSProperties);
  const node = (
    <div
      ref={self}
      className={`nt-toast${dock ? " nt-toast--docked" : place.top ? " nt-toast--top" : ""}`}
      style={floating}
      data-testid="toast"
      data-placed={dock ? "docked" : place.top ? "top" : place.lift || place.shift ? "moved" : "foot"}
      data-kind={kind ?? undefined}
      role="status"
      aria-live="polite"
      // Held by a pointer that moves over it, not by one it was drawn under (C-1).
      onMouseMove={() => setHeld((h) => (h.hover ? h : { ...h, hover: true }))}
      onMouseLeave={() => setHeld((h) => ({ ...h, hover: false }))}
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) from.current = e.relatedTarget as HTMLElement | null;
        setHeld((h) => ({ ...h, focus: true }));
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld((h) => ({ ...h, focus: false }));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          const back = from.current;
          gone.current();
          if (back?.isConnected) back.focus();
          else document.getElementById("main-content")?.focus();
        }
      }}
    >
      <style>{NOTICE_CSS}</style>
      <p className="nt-toast__text">{headline(text, kind)}</p>
      {details && (
        <button
          type="button"
          className="nt-toast__btn"
          onClick={() => {
            document.dispatchEvent(new Event(PROJECT_DETAILS_EVENT));
            gone.current();
          }}
        >
          Project details
        </button>
      )}
    </div>
  );
  return dock ? createPortal(node, dock) : node;
}

/** Composer's own tokens (globals.css). The toast sits at the foot of the window, clear of the notice under the bar. */
const NOTICE_CSS = `
.nt-wrap { display: grid; gap: 8px; max-width: var(--maxw, 1180px); margin: 0 auto; padding: 12px max(16px, env(safe-area-inset-right, 0px)) 0 max(16px, env(safe-area-inset-left, 0px)); }
.nt { display: flex; align-items: flex-start; gap: 12px; font-size: 13px; line-height: 1.45; color: var(--fg-body); border: 1px solid var(--line); border-radius: 6px; padding: 8px 8px 8px 12px; background: var(--bg-1); }
.nt--failure { border-color: color-mix(in srgb, var(--warn) 55%, var(--line)); }
.nt--warning { border-color: color-mix(in srgb, var(--warn) 55%, var(--line)); }
.nt--progress { color: var(--fg-dim); padding-right: 12px; }
.nt__text { margin: 6px 0; flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.nt__dismiss { flex: none; min-height: 32px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--fg-body); font: inherit; cursor: pointer; }
.nt__dismiss:hover { color: var(--fg); border-color: var(--fg-faint); }
.nt__dismiss:focus-visible, .nt-toast__btn:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.nt-toast { position: fixed; z-index: 55; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px) + var(--nt-lift, 0px)); transform: translateX(-50%); pointer-events: none; display: flex; align-items: center; gap: 12px; box-sizing: border-box; width: max-content; max-width: min(520px, calc(100vw - 32px)); padding: 8px 8px 8px 14px; background: var(--bg-1); color: var(--fg); border: 1px solid var(--line); border-radius: 8px; box-shadow: var(--shadow-menu, 0 12px 32px rgba(0,0,0,.35)); font-family: var(--sans); font-size: 14px; line-height: 1.4; animation: nt-in .18s ease-out; }
.nt-toast__text { margin: 0; min-width: 0; overflow-wrap: break-word; }
.nt-toast__btn { pointer-events: auto; flex: none; min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--fg-body); font: inherit; cursor: pointer; }
.nt-toast__btn:hover { color: var(--fg); border-color: var(--fg-faint); }
@media (min-width: 900px) { .nt-toast { left: auto; right: max(24px, env(safe-area-inset-right, 0px)); transform: none; animation-name: nt-in-side; } }
/* B4: moved off what it would cover. To the window's top when nothing lower is clear. */
.nt-toast--top { bottom: auto; top: calc(16px + env(safe-area-inset-top, 0px)); }
@media (min-width: 900px) { .nt-toast { right: calc(max(24px, env(safe-area-inset-right, 0px)) + var(--nt-shift, 0px)); } }
/* B4: said in the draft's Keep bar, in room of its own above its buttons: in the page's flow, so it covers nothing. */
.nt-toast--docked { position: static; transform: none; left: auto; right: auto; bottom: auto; width: auto; max-width: none; margin: 10px 0 0; pointer-events: auto; box-shadow: none; background: var(--bg-2, var(--bg-1)); animation: none; }
@keyframes nt-in-side { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes nt-in { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }
@media (prefers-reduced-motion: reduce) { .nt-toast { animation: none; } }
@media (forced-colors: active) { .nt, .nt-toast { border-color: CanvasText; } }
`;
