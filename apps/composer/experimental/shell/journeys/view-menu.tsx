"use client";

/**
 * B1 (docs/repositioning/d1-publication/v6/ACCEPTANCE.md, section 7): where V5's toolbar would wrap, the three focus
 * stops are one View button, a real menu button (WAI-ARIA APG, menu button pattern), as Compositions' version menu is
 * (../../workspace/version-menu.tsx). The button shows the current stop's picture and is named for it ("View:
 * Storyboard"); with room, it shows the stop's word too. The menu names all three, as radio items, with their keys.
 *
 * Keyboard: Enter, Space or Down opens it on the stop shown (Up, on the last); Up and Down move, wrapping; Home and End
 * go to the first and last; Enter or Space chooses, and focus returns to the button; Escape closes and returns focus
 * to the button; Tab closes it and moves on. A pointer press outside closes it. 1, 2 and 3 still change the stop.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Stop } from "./selection";

/** The three focus stops, their words and their keys (V5.0 section 8). */
export const STOPS: ReadonlyArray<readonly [Stop, string, string]> = [
  ["overview", "Overview", "1"],
  ["storyboard", "Storyboard", "2"],
  ["screen", "Screen", "3"],
];

/** Each stop's picture: every step, the strip under one, one screen. Its words stay its name. */
export function StopIcon({ which }: { which: Stop }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      {which === "overview" ? (
        <path d="M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5h-4.5zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5h-4.5z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : which === "storyboard" ? (
        <path d="M2.5 2.5h11v7h-11zM2.5 12h3M6.5 12h3M10.5 12h3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : (
        <path d="M2.5 2.5h11v11h-11z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      )}
    </svg>
  );
}

/** A small downward chevron: the control opens something. */
export function Chevron() {
  return (
    <svg className="bw-chevron" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ViewMenu({ stop, setStop, words }: { stop: Stop; setStop: (s: Stop) => void; /** Show the stop's word beside its picture. */ words: boolean }) {
  const [open, setOpen] = useState(false);
  const own = useRef<HTMLButtonElement | null>(null);
  const menu = useRef<HTMLDivElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const pending = useRef<"current" | "last" | null>(null);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
  // Held inside the window with a 16 px margin, so it never widens the page.
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    if (!open || !menu.current) return;
    const r = menu.current.getBoundingClientRect();
    const room = document.documentElement.clientWidth - 16;
    setShift((dx) => {
      const left = r.left - dx;
      const right = r.right - dx;
      return right > room ? Math.max(16 - left, room - right) : left < 16 ? 16 - left : 0;
    });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    if (pending.current) {
      const all = items();
      (pending.current === "last" ? all.at(-1) : (all.find((e) => e.getAttribute("aria-checked") === "true") ?? all[0]))?.focus();
      pending.current = null;
    }
    const away = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const show = (at: "current" | "last") => {
    pending.current = at;
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) own.current?.focus();
  };
  const onButtonKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      show("current");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      show("last");
    }
  };
  const onMenuKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => all[(to + all.length) % all.length]?.focus();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(at + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(at - 1);
        break;
      case "Home":
        e.preventDefault();
        move(0);
        break;
      case "End":
        e.preventDefault();
        move(all.length - 1);
        break;
      case "Escape":
        // The menu takes Escape: it does not also leave Screen, or Walk through.
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };
  const current = STOPS.find(([which]) => which === stop) ?? STOPS[1];
  return (
    <div className="bw-view" ref={wrap}>
      <button
        ref={own}
        type="button"
        className="bw-tool bw-view__button"
        aria-label={`View: ${current[1]}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => (open ? close(false) : show("current"))}
        onKeyDown={onButtonKey}
        data-testid="bw-view"
        data-stop={stop}
      >
        <StopIcon which={stop} />
        {words && (
          <span className="bw-view__word" aria-hidden="true">
            {current[1]}
          </span>
        )}
        {words && <Chevron />}
      </button>
      {open && (
        <div className="sh-menu__pop bw-view__pop" role="menu" id={`${id}-menu`} aria-label="View" ref={menu} onKeyDown={onMenuKey} style={shift ? { transform: `translateX(${shift}px)` } : undefined} data-testid="bw-view-menu">
          {STOPS.map(([which, word, key]) => (
            <button
              key={which}
              type="button"
              role="menuitemradio"
              aria-checked={which === stop}
              aria-keyshortcuts={key}
              tabIndex={-1}
              className="sh-menu__item bw-view__item"
              onClick={() => {
                // Focus goes back to the button first, so the stage does not take it for its own.
                close(true);
                if (which !== stop) setStop(which);
              }}
              data-testid={`bw-view-${which}`}
            >
              <span className="bw-view__check" aria-hidden="true">
                {which === stop ? "✓" : ""}
              </span>
              <StopIcon which={which} />
              <span className="bw-view__name">{word}</span>
              <kbd className="bw-view__key" aria-hidden="true">
                {key}
              </kbd>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
