/**
 * Catalog `AlertDialog` -> shadcn/ui AlertDialog content, rendered INLINE
 * for the same reason the Astryx renderer does: on the studio canvas the
 * governed content — title, consequence description, specific action label —
 * is visible evidence, not hidden behind a modal. The markup and classes are
 * shadcn's alert-dialog content; the portal/overlay behavior is deliberately
 * not used, so no Radix dependency enters the bundle.
 *
 * TWO CATALOGS, TWO NAMES FOR THE CONFIRM — and one extra part. The
 * Astryx/neutral catalog names the confirm action `actionLabel` (required)
 * and stops at the panel. shadcn/ui v3 names it `confirmLabel` and also
 * declares `triggerLabel` (REQUIRED) — shadcn's AlertDialog is Trigger +
 * Content, and the trigger is what tells a reader what the dialog is FOR.
 * Reading only `actionLabel` left every shadcn/ui v3 confirmation with a blank
 * confirm button and no opener at all: "Delete project and all data" and
 * "Delete project" both vanished from the flagship destructive surface. The
 * trigger renders only when the catalog declares one, so the neutral catalog's
 * panel-only rendering is unchanged.
 *
 * THE EMPHASIS IS THE DESIGN'S (F2). shadcn/ui v3 carries `triggerVariant`, the
 * emphasis of the Button the design put inside the trigger, and
 * `confirmVariant`, the emphasis the design declared for the confirm on the
 * dialog itself (`actionVariant` in the contract). Both are drawn with
 * Button's own six treatments. Neither is read from a label: a confirm reading
 * "Delete everything" with no declared emphasis is the primary button.
 * - The trigger with no `triggerVariant` (a surface emitted before F2) keeps
 *   the outline it had.
 * - The confirm takes `confirmVariant`, then the neutral catalog's
 *   `actionVariant`, then primary. A2UI's binder never applies a schema
 *   default, so an omitted emphasis arrives as undefined: defaulting to
 *   destructive would dress every ungoverned confirmation as dangerous, the
 *   opposite failure to a destructive action drawn as an ordinary button.
 * - Cancel is the outline button, as shadcn/ui's AlertDialogCancel is.
 * The confirm's label, action and what it dispatches are untouched.
 */
import { useId, type FC } from "react";
import { cn } from "../cn";
import { buttonClass } from "./ButtonRender";

export const AlertDialogRender: FC<any> = ({ props }) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelId = useId();
  // shadcn/ui v3 names the confirm action `confirmLabel`; the neutral catalog
  // names it `actionLabel`. An instance carries exactly one.
  const confirmLabel = props.confirmLabel ?? props.actionLabel;
  const hasTrigger = props.triggerLabel != null;
  // A Fragment, not a wrapper: a catalog without `triggerLabel` (the neutral
  // one) must render the panel exactly as it did before this renderer learned
  // about triggers — same element, same attributes, no new box.
  return (
  <>
  {hasTrigger && (
    <button
      type="button"
      className={cn("mb-3", buttonClass(props.triggerVariant, "outline"))}
      aria-haspopup="dialog"
      aria-controls={panelId}
    >
      {String(props.triggerLabel)}
    </button>
  )}
  <div
    id={hasTrigger ? panelId : undefined}
    role="alertdialog"
    aria-modal="false"
    aria-labelledby={titleId}
    aria-describedby={descriptionId}
    className="max-w-lg space-y-2 rounded-lg border bg-background p-6 shadow-lg"
  >
    <h2 id={titleId} className="text-lg font-semibold">{String(props.title ?? "")}</h2>
    <p id={descriptionId} className="text-sm text-muted-foreground">{String(props.description ?? "")}</p>
    <div className="flex flex-wrap justify-end gap-2 pt-2">
      {props.cancelLabel && (
        <button
          type="button"
          className={buttonClass("outline", "outline")}
        >
          {String(props.cancelLabel)}
        </button>
      )}
      <button
        type="button"
        className={buttonClass(props.confirmVariant ?? props.actionVariant, "default")}
        onClick={() => props.action?.()}
      >
        {String(confirmLabel ?? "")}
      </button>
    </div>
  </div>
  </>
  );
};
