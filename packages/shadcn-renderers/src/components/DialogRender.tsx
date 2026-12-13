/**
 * Catalog `Dialog` -> shadcn/ui Dialog, rendered INLINE for the same reason
 * AlertDialogRender is: on the studio canvas the governed content is visible
 * evidence, not hidden behind a portal. The markup and classes are shadcn's
 * dialog idiom; the portal/overlay behavior is deliberately not used, so no
 * Radix dependency enters the bundle.
 *
 * EVERY PART THE CATALOG DECLARES IS DRAWN. shadcn/ui v3's Dialog carries, besides
 * its `title` and body (`child`): a `description` under the title, the
 * `triggerLabel` of the control that opens it, the `closeLabel` of its explicit
 * close control, and a `footer`, the row of actions (the close control apart).
 * Drawing the title and the body alone left the invitation dialog with no
 * button at all: nothing opened it, dismissed it or sent the invitations, and a
 * journey could not move on through it.
 *
 * - The trigger, when declared, comes first, as AlertDialog's does: it names
 *   what it opens (`aria-controls`), that it opens a dialog, and whether it is
 *   open. Its emphasis is the design's (F2): `triggerVariant`, from the Button
 *   the design put inside the trigger, drawn with Button's own six treatments.
 *   A trigger with none (a surface emitted before F2) keeps the outline it had.
 * - The dialog is open when drawn, so its content shows, and drawing it takes
 *   no focus. It can be dismissed as the catalog says a Dialog can (its close
 *   control, or Escape from inside it), which hides it and returns focus to the
 *   trigger; the trigger opens it again and puts focus on its first control.
 *   Hidden, not removed: what someone typed is still there when it reopens.
 *   Without a trigger nothing could bring it back, so a dialog without one
 *   is not dismissed: its close control is drawn and does nothing, like
 *   AlertDialog's cancel.
 * - The close control dispatches nothing (the catalog gives it no action);
 *   the footer's actions are their own components, built as the catalog
 *   references them, and dispatch what they declare.
 *
 * `variant` (standard | fullscreen) widens the surface; `purpose`
 * (required | form | info) is carried as a data attribute for styling hooks
 * and assistive context without inventing chrome the catalog does not model.
 * The neutral catalog's Dialog has a title and a body only, and draws as it did.
 */
import { useEffect, useId, useRef, useState, type FC, type KeyboardEvent } from "react";
import { cn } from "../cn";
import { buttonClass } from "./ButtonRender";

/** The close control is the outline button, as AlertDialog's cancel is. */
const OUTLINE = buttonClass("outline", "outline");
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const present = (value: unknown) => value != null && value !== "";

export const DialogRender: FC<any> = ({ props, buildChild }) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelId = useId();
  const fullscreen = props.variant === "fullscreen";
  const hasTrigger = present(props.triggerLabel);
  const hasDescription = present(props.description);
  const hasClose = present(props.closeLabel);
  const [open, setOpen] = useState(true);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // Where focus goes after the next change of `open`: never on the first draw.
  const moveFocus = useRef<"panel" | "trigger" | null>(null);

  /** Focus the dialog's first control, or the dialog itself when it has none. */
  const focusPanel = () => {
    const p = panel.current;
    if (p) (p.querySelector<HTMLElement>(FOCUSABLE) ?? p).focus();
  };

  useEffect(() => {
    const to = moveFocus.current;
    moveFocus.current = null;
    if (to === "trigger") trigger.current?.focus();
    if (to === "panel") focusPanel();
  }, [open]);

  const show = () => {
    if (open) return focusPanel();
    moveFocus.current = "panel";
    setOpen(true);
  };
  const dismiss = () => {
    if (!hasTrigger) return;
    moveFocus.current = "trigger";
    setOpen(false);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !hasTrigger || !open) return;
    event.stopPropagation();
    dismiss();
  };

  return (
    <>
      {hasTrigger && (
        <button
          ref={trigger}
          type="button"
          className={cn("mb-3", buttonClass(props.triggerVariant, "outline"))}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={show}
        >
          {String(props.triggerLabel)}
        </button>
      )}
      <div
        ref={panel}
        id={hasTrigger ? panelId : undefined}
        role="dialog"
        aria-modal="false"
        aria-labelledby={props.title ? titleId : undefined}
        aria-describedby={hasDescription ? descriptionId : undefined}
        data-purpose={props.purpose ?? undefined}
        tabIndex={hasTrigger ? -1 : undefined}
        onKeyDown={hasTrigger ? onKeyDown : undefined}
        // Inline, so it beats the layout class: the panel is display: flex.
        style={open ? undefined : { display: "none" }}
        className={cn(
          "flex flex-col gap-4 rounded-lg border bg-background p-6 shadow-lg",
          fullscreen ? "w-full" : "max-w-lg",
        )}
      >
        {(props.title || hasDescription) && (
          <div className="flex flex-col gap-1.5">
            {props.title && (
              <h2 id={titleId} className="text-lg font-semibold leading-none tracking-tight">
                {String(props.title)}
              </h2>
            )}
            {hasDescription && (
              <p id={descriptionId} className="text-sm text-muted-foreground">
                {String(props.description)}
              </p>
            )}
          </div>
        )}
        {props.child ? buildChild(props.child) : null}
        {(hasClose || props.footer) && (
          <div className="flex flex-wrap justify-end gap-2">
            {hasClose && (
              <button type="button" className={OUTLINE} onClick={dismiss}>
                {String(props.closeLabel)}
              </button>
            )}
            {props.footer ? buildChild(props.footer) : null}
          </div>
        )}
      </div>
    </>
  );
};
