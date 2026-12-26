"use client";

/**
 * V4: the shell's own small parts, in the workspace's visual language (V1–V3): a modal dialog and an action menu, and
 * the buttons they use. Projects, Build's first run and the New project dialog share them, so a designer meets the
 * same dialog, the same menu and the same primary everywhere outside a composition.
 *
 * - `Modal` is a native `<dialog>` opened with `showModal()`: it contains focus and makes the page behind it inert.
 *   Focus starts on `initial` (the safe choice in a confirmation, the first field in a form); Escape or the cancel
 *   action closes it, and focus returns to what opened it.
 * - `ActionMenu` is a menu button (WAI-ARIA APG): Enter, Space or Down opens it on the first item, Up on the last; Up and
 *   Down move, wrapping; Home and End; Escape closes it and returns focus to the button; Tab closes it and moves on; a
 *   press outside closes it. Its popup is held inside the window.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import type { Box } from "../confirm/place";
import { pressedBox } from "../confirm/pressed";
import { focusStill } from "../confirm/put";
import { THUMBNAIL_CSS } from "../workspace/thumbnail-css";

export function Modal({
  title,
  description,
  initial,
  onClose,
  children,
  testId,
  wide,
  focusTitle,
  returnTo,
}: {
  title: string;
  description?: ReactNode;
  /** What takes focus when the dialog opens. */
  initial?: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
  wide?: boolean;
  /**
   * A6.3b (A6.3-ARCHITECTURE.md 11.4): focus starts on the title, made focusable, so a dialog taller than a narrow
   * screen opens at its beginning and the first Tab reaches its first control.
   */
  focusTitle?: boolean;
  /** A6.3b: where focus goes when what opened the dialog is no longer on the page (the chip, when its popover closed). */
  returnTo?: () => HTMLElement | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const d = ref.current;
    if (d && !d.open) d.showModal();
    (initial?.current ?? (focusTitle ? heading.current : null) ?? d?.querySelector<HTMLElement>("input, button, select, textarea"))?.focus();
    return () => {
      if (d?.open) d.close();
      // Focus goes back to what opened the dialog, if it is still on the page; otherwise to `returnTo`, or the caller moves it.
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else returnTo?.()?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sh-dialog${wide ? " sh-dialog--wide" : ""}`}
      aria-labelledby={`${id}-t`}
      aria-describedby={description ? `${id}-d` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      data-testid={testId}
    >
      <h2 className="sh-dialog__title" id={`${id}-t`} ref={heading} tabIndex={focusTitle ? -1 : undefined}>
        {title}
      </h2>
      {description && (
        <p className="sh-dialog__text" id={`${id}-d`}>
          {description}
        </p>
      )}
      {children}
    </dialog>
  );
}

export interface MenuAction {
  id: string;
  label: string;
  /** `pressed`: where the item stood, if a pointer pressed it (CSA-2). */
  run: (pressed: Box | null) => void;
  danger?: boolean;
}

/**
 * `returnFocus`: choosing an item puts focus back on the menu's button before the item runs (the APG menu button's
 * pattern), so an item that changes nothing about focus leaves it where the person was; one that moves focus still can.
 */
export function ActionMenu({ label, actions, testId, buttonRef, returnFocus = false, className }: { label: string; actions: MenuAction[]; testId: string; buttonRef?: (el: HTMLButtonElement | null) => void; returnFocus?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const own = useRef<HTMLButtonElement | null>(null);
  const menu = useRef<HTMLDivElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  const pending = useRef<"first" | "last" | null>(null);
  const id = useId();
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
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
      (pending.current === "last" ? all.at(-1) : all[0])?.focus();
      pending.current = null;
    }
    const away = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const show = (at: "first" | "last") => {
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
      show("first");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      show("last");
    }
  };
  const onMenuKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => all[(to + all.length) % all.length]?.focus();
    if (e.key === "ArrowDown") move(at + 1);
    else if (e.key === "ArrowUp") move(at - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(all.length - 1);
    else if (e.key === "Escape") {
      e.stopPropagation();
      close(true);
    } else if (e.key === "Tab") {
      setOpen(false);
      return;
    } else return;
    e.preventDefault();
  };
  return (
    <div className={`sh-menu${className ? ` ${className}` : ""}`} ref={wrap}>
      <button
        ref={(el) => {
          own.current = el;
          buttonRef?.(el);
        }}
        className="sh-icon-btn"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => (open ? close(false) : show("first"))}
        onKeyDown={onButtonKey}
        data-testid={testId}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <circle cx="3.5" cy="8" r="1.25" fill="currentColor" />
          <circle cx="8" cy="8" r="1.25" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.25" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="sh-menu__pop" role="menu" id={`${id}-menu`} aria-label={label} ref={menu} onKeyDown={onMenuKey} style={shift ? { transform: `translateX(${shift}px)` } : undefined}>
          {actions.map((a) => (
            <button
              key={a.id}
              role="menuitem"
              tabIndex={-1}
              className={`sh-menu__item${a.danger ? " sh-menu__item--danger" : ""}`}
              onClick={(e) => {
                const pressed = pressedBox(e);
                setOpen(false);
                if (returnFocus) focusStill(own.current); // the page stays where it is: what an item asks stands by where it was pressed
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
 * The shell's buttons, dialog and menu. Composer's own tokens (globals.css). Sentence case and the sans face, as in the
 * workspace's toolbar; the primary is the accent fill, used once per view.
 */
export const SHELL_CSS = `
.sh-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 14px; font: inherit; font-family: var(--sans); font-size: 14px; font-weight: 500; line-height: 1.2; color: var(--fg-body); background: transparent; border: 1px solid var(--line); border-radius: 6px; cursor: pointer; white-space: nowrap; text-decoration: none; }
.sh-btn:hover { border-color: var(--fg-faint); color: var(--fg); }
.sh-btn--primary { background: var(--green); border-color: var(--green); color: var(--on-accent, #10120c); font-weight: 600; }
.sh-btn--primary:hover { background: var(--green-bright); border-color: var(--green-bright); color: var(--on-accent, #10120c); }
.sh-btn--quiet { border-color: transparent; color: var(--fg-dim); }
.sh-btn--quiet:hover { border-color: transparent; color: var(--fg); }
.sh-btn--danger { color: var(--err); border-color: var(--err-line); }
.sh-btn--danger:hover { color: var(--err); border-color: var(--err); background: var(--err-soft); }
.sh-btn[disabled], .sh-btn[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; }
.sh-btn :is(svg) { flex: none; }
.sh-icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0; color: var(--fg-dim); background: transparent; border: 1px solid transparent; border-radius: 6px; cursor: pointer; }
.sh-icon-btn:hover, .sh-icon-btn[aria-expanded="true"] { color: var(--fg); background: var(--bg-2); border-color: var(--line); }
.sh-btn:focus-visible, .sh-icon-btn:focus-visible, .sh-menu__item:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.sh-menu { position: relative; }
.sh-menu__pop { position: absolute; z-index: 30; top: calc(100% + 6px); right: 0; min-width: 180px; padding: 4px; display: grid; background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu, 0 8px 24px rgba(0,0,0,.35)); }
.sh-menu__item { display: flex; align-items: center; min-height: 36px; padding: 0 12px; font: inherit; font-family: var(--sans); font-size: 14px; text-align: left; color: var(--fg-body); background: transparent; border: 0; border-radius: 4px; cursor: pointer; white-space: nowrap; }
.sh-menu__item:hover, .sh-menu__item:focus { background: var(--bg-2); color: var(--fg); outline: none; }
.sh-menu__item:focus-visible { outline-offset: -2px; }
.sh-menu__item--danger { color: var(--err); }
.sh-menu__item--danger:hover, .sh-menu__item--danger:focus { color: var(--err); }
.sh-dialog { width: min(480px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 22px 24px; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--shadow-menu, 0 16px 48px rgba(0,0,0,.45)); font-family: var(--sans); font-size: 14px; line-height: 1.5; }
.sh-dialog--wide { width: min(640px, calc(100vw - 32px)); }
.sh-dialog::backdrop { background: rgba(0, 0, 0, 0.55); }
.sh-dialog__title:focus { outline: none; }
.sh-dialog__title:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.sh-dialog__title { margin: 0 0 6px; font-family: var(--sans); font-size: 18px; font-weight: 600; line-height: 1.3; color: var(--fg); text-transform: none; letter-spacing: 0; }
.sh-dialog__text { margin: 0 0 16px; color: var(--fg-body); }
.sh-dialog__actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; margin-top: 20px; }
.sh-field { display: grid; gap: 6px; margin: 0 0 16px; }
.sh-field__label { font-size: 13px; font-weight: 600; color: var(--fg); }
.sh-field__hint { font-size: 13px; color: var(--fg-dim); font-weight: 400; }
.sh-input { width: 100%; min-height: 40px; padding: 8px 12px; font: inherit; font-family: var(--sans); font-size: 14px; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; }
textarea.sh-input { min-height: 64px; resize: vertical; }
.sh-input::placeholder { color: var(--fg-faint); }
.sh-input:focus-visible { outline: 2px solid var(--green-bright); outline-offset: 0; border-color: transparent; }
@media (max-width: 480px) { .sh-btn, .sh-input { min-height: 44px; } .sh-icon-btn { width: 44px; height: 44px; } .sh-dialog { padding: 18px 16px; } .sh-dialog__actions { justify-content: stretch; } .sh-dialog__actions .sh-btn { flex: 1 1 auto; } }
@media (forced-colors: active) { .sh-btn--primary { border: 2px solid ButtonText; } .sh-menu__item:focus { outline: 2px solid Highlight; } }
` + THUMBNAIL_CSS;
