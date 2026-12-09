/**
 * Catalog `Button` -> shadcn/ui Button (vendored button variants, new-york
 * style). The catalog's Astryx-flavored variant vocabulary projects onto
 * shadcn's nearest treatment — the same inverse-mapping duty the Astryx
 * TextRender performs for typography.
 *
 * TWO CATALOGS, TWO ANATOMIES FOR THE CONTENT. The Astryx/neutral catalog
 * carries the button's words in a required `label` string. shadcn/ui v3
 * carries them the way shadcn's own Button does — a required `child`
 * ComponentId pointing at a Text the surface defines separately. Reading only
 * `label` rendered every shadcn/ui v3 button with no text at all, including
 * the "Cancel" on the flagship delete-confirmation surface. Both are honored:
 * a literal label when the catalog gives one, the built child otherwise.
 *
 * TWO CATALOGS, TWO VOCABULARIES FOR THE EMPHASIS. The neutral catalog names
 * shadcn's own treatments (primary, secondary, ghost, destructive). shadcn/ui
 * v3 carries A2UI's basic vocabulary instead, into which the emitter projects
 * shadcn's six variants: `primary` (shadcn's default), `default` (outline,
 * secondary and destructive) and `borderless` (ghost and link). Knowing only
 * the neutral names drew every shadcn/ui v3 button as the primary one, a
 * "Cancel" beside "Delete" included. `default` is drawn as shadcn's outline,
 * the treatment most of the buttons it stands for have; `borderless` as ghost.
 * Which of outline, secondary or destructive a `default` button was is not in
 * what the emitter sends, so it cannot be drawn
 * (docs/repositioning/d1-publication/dialog-rendering/DIALOG.md, section 4).
 */
import type { FC } from "react";
import { cva } from "class-variance-authority";
import { cn } from "../cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        // Outline and ghost set their ink as the others do: inherited, it is whatever the button is drawn in, the
        // pale ink of a wireframe parent included ("Open full profile" in the customer context Sheet: 1.32:1).
        outline: "border border-input bg-background text-foreground shadow-sm hover:bg-accent hover:text-accent-foreground",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

/** Catalog variant -> shadcn variant: the neutral catalog's names, then A2UI basic's (shadcn/ui v3). An omitted
 *  variant is the catalog's declared default, `primary`, in both. */
const VARIANT: Record<string, "default" | "secondary" | "outline" | "ghost" | "destructive"> = {
  primary: "default",
  secondary: "secondary",
  ghost: "ghost",
  destructive: "destructive",
  default: "outline",
  borderless: "ghost",
};
const SIZE: Record<string, "default" | "sm" | "lg"> = { sm: "sm", md: "default", lg: "lg" };

export const ButtonRender: FC<any> = ({ props, buildChild }) => (
  <button
    type="button"
    className={cn(buttonVariants({ variant: VARIANT[props.variant as string] ?? "default", size: SIZE[props.size as string] ?? "default" }))}
    disabled={Boolean(props.isDisabled)}
    title={props.tooltip}
    onClick={() => props.action?.()}
  >
    {props.label != null
      ? String(props.label)
      : typeof props.child === "string"
        ? buildChild?.(props.child)
        : null}
  </button>
);
