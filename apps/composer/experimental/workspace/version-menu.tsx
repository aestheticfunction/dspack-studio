"use client";

/**
 * V3.5: the version menu, a real menu button (WAI-ARIA APG, menu button pattern). It replaces the version picker (a
 * native select) and the version actions' "⋯" disclosure beside it: one control names the version on screen, lists
 * every version with its standing, and holds what can be done to a version (create a draft from it, withdraw or
 * restore its approval).
 *
 * Keyboard: Enter, Space or Down opens it on the version shown (Up, on the last item); Up and Down move, wrapping;
 * Home and End go to the first and last; Enter or Space chooses; Escape closes and returns focus to the button; Tab
 * closes it and moves on. A pointer press outside closes it. The button keeps the test id of the picker it replaces,
 * `version-select`, and carries the version shown as `data-version`.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type RefObject } from "react";
import type { Box } from "../confirm/place";
import { Icon } from "./icons";

/** The box of a control a pointer pressed; null for a keyboard's or an assistive technology's click (`detail` 0). */
export const pressedBox = (e: ReactMouseEvent<HTMLElement>): Box | null => (e.detail > 0 ? e.currentTarget.getBoundingClientRect() : null);

export interface VersionRow {
  version: number;
  /** The version's standing in a few words ("Approved in the sample", "Draft"). */
  standing: string;
}
export interface VersionAction {
  id: string;
  label: string;
  /** `pressed`: where the item stood, if a pointer pressed it (IS-RL-6). */
  run: (pressed: Box | null) => void;
}

export function VersionMenu({
  name,
  current,
  rows,
  actions,
  choose,
  buttonRef,
}: {
  /** The composition's name, which names the menu. */
  name: string;
  current: number;
  /** Newest first. */
  rows: VersionRow[];
  actions: VersionAction[];
  choose: (version: number) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [open, setOpen] = useState(false);
  const own = useRef<HTMLButtonElement | null>(null);
  const menu = useRef<HTMLDivElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
  const focusAt = (at: "current" | "first" | "last") => {
    const all = items();
    const target = at === "first" ? all[0] : at === "last" ? all.at(-1) : (all.find((e) => e.getAttribute("aria-checked") === "true") ?? all[0]);
    target?.focus();
  };
  const pending = useRef<"current" | "first" | "last" | null>(null);
  // The menu opens under the button, held inside the window with a 16 px margin, so it never widens the page.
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
      focusAt(pending.current);
      pending.current = null;
    }
    const away = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const show = (at: "current" | "first" | "last") => {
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
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };
  const shown = rows.find((r) => r.version === current);
  return (
    <div className="cl-vmenu" ref={wrap}>
      <button
        ref={(el) => {
          own.current = el;
          if (buttonRef) buttonRef.current = el;
        }}
        className="cl-vmenu__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => (open ? close(false) : show("current"))}
        onKeyDown={onButtonKey}
        title={shown ? `v${current} · ${shown.standing}. Versions and version actions` : "Versions"}
        data-testid="version-select"
        data-version={current}
      >
        {/* One name, read as one phrase ("Version v4, Approved in the sample"); the visible "v4" is not read twice. */}
        <span className="cl-sr">{`Version v${current}${shown ? `, ${shown.standing}` : ""}`}</span>
        <span className="cl-vmenu__current" aria-hidden="true">
          v{current}
        </span>
        <Icon name="chevron" className="cl-vmenu__chevron" />
      </button>
      {open && (
        <div className="cl-vmenu__pop" role="menu" id={`${id}-menu`} aria-label={`Versions of ${name}`} ref={menu} onKeyDown={onMenuKey} style={shift ? { transform: `translateX(${shift}px)` } : undefined} data-testid="version-menu">
          {rows.map((r) => (
            <button
              key={r.version}
              role="menuitemradio"
              aria-checked={r.version === current}
              tabIndex={-1}
              className="cl-vmenu__item"
              onClick={() => {
                close(true);
                if (r.version !== current) choose(r.version);
              }}
              data-testid={`version-option-${r.version}`}
            >
              <span className="cl-vmenu__check" aria-hidden="true">
                {r.version === current ? <Icon name="check" /> : null}
              </span>
              <span className="cl-vmenu__v">v{r.version}</span>{" "}
              <span className="cl-vmenu__standing">{r.standing}</span>
            </button>
          ))}
          {actions.length > 0 && <div role="separator" className="cl-vmenu__sep" />}
          {actions.map((a) => (
            <button
              key={a.id}
              role="menuitem"
              tabIndex={-1}
              className="cl-vmenu__item cl-vmenu__item--action"
              onClick={(e) => {
                const pressed = pressedBox(e);
                setOpen(false);
                a.run(pressed);
              }}
              data-testid={a.id}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The More menu (V3.3): the toolbar's secondary tools, behind one labelled button. A disclosure, not a menu: what it
 * holds are ordinary buttons (a toggle and an action), reached with Tab. Escape closes it and returns focus to the
 * button; a pointer press outside closes it.
 */
export function MoreTools({ children, label = "More tools" }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div
      className="cl-more"
      ref={wrap}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button ref={button} className="cl-tool" aria-expanded={open} aria-controls={`${id}-more`} onClick={() => setOpen(!open)} title={label} data-testid="more-tools">
        <Icon name="more" />
        <span className="cl-sr">{label}</span>
      </button>
      <div className="cl-more__pop" id={`${id}-more`} role="group" aria-label={label} hidden={!open} data-testid="more-tools-panel">
        {children}
      </div>
    </div>
  );
}
