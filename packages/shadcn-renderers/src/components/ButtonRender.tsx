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
 * THE EMPHASIS, ONE TO ONE (F2). shadcn/ui v3 carries shadcn's own six variants: `primary` (shadcn's default),
 * `secondary`, `outline`, `destructive`, `ghost` and `link`, each drawn as shadcn/ui draws it. The neutral catalog
 * names four of them (primary, secondary, ghost, destructive) and they are the same treatments. An omitted variant is
 * the catalog's declared default, `primary`, in both. Nothing here reads a label: a button is destructive because the
 * design says so, never because it says "Delete".
 *
 * BEFORE F2 the shadcn/ui catalog carried A2UI's basic vocabulary instead, three values for the six: `primary`,
 * `default` (outline, secondary and destructive) and `borderless` (ghost and link). A surface emitted under that
 * catalog can still be drawn: `default` keeps the outline it had and `borderless` the ghost
 * (docs/repositioning/d1-publication/dialog-rendering/DIALOG.md, section 4). The new catalog emits neither.
 *
 * `link` is still a button: the same element, the same height and padding, so the same target; only its look is a
 * link's. Every treatment sets its own ink, so none takes the colour of what it is drawn in.
 *
 * FOCUS. A 2px ring, 2px off the button, over the canvas colour. The ring is the foreground colour, not `--ring`:
 * measured on this theme, `--ring` is 2.62:1 against the light canvas, under the 3:1 a focus indicator needs, where the
 * foreground is 19.9:1 light and 17 to 19:1 dark. The gap keeps the ring apart from a filled button of its own colour.
 * The ring is the only indicator: styles.css keeps a host's own `:focus-visible` outline off these buttons, and gives
 * them an outline where colours are forced and a shadow is not drawn.
 *
 * OUTLINE IN THE DARK THEME shows the surface it is on. The canvas colour is shadcn/ui's fill for it, and in the light
 * theme a card is that colour too. In the dark theme a card is lighter than the canvas, so the canvas colour on a card
 * was a black well, heavier to the eye than the secondary button beside it ("Download invoice" above "Start a
 * return"). shadcn/ui's own dark outline lets the surface through under a 4.5% veil (`dark:bg-input/30`); here it is
 * the surface itself, so on the page and in a dialog it is still exactly the canvas colour.
 *
 * DESTRUCTIVE'S FILLS ARE OPAQUE, so a destructive button is one red wherever it is drawn: the trigger on a card and
 * the confirm in its dialog are the same button to the eye. shadcn/ui states them as alpha (`/90` under the pointer,
 * `/60` in the dark theme), which paints a different colour on each surface and, under the pointer on a light surface,
 * a paler red than at rest: 4.34:1 under its white label. Here the dark theme's fill is that same 60%, mixed with the
 * canvas colour (styles.css): exactly what shadcn/ui paints on the page and in a dialog, and the same on a card. At
 * full strength the dark theme's red under white text is 2.77:1; softened it is above 6:1. Under the pointer the fill
 * deepens instead of paling, in both themes, so the label reads better there, never worse.
 */
import type { FC } from "react";
import { cva } from "class-variance-authority";
import { cn } from "../cn";

/** The focus ring every button here shows to the keyboard (see FOCUS above). */
export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const buttonVariants = cva(
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors ${FOCUS_RING} disabled:pointer-events-none disabled:opacity-50`,
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        // Outline and ghost set their ink as the others do: inherited, it is whatever the button is drawn in, the
        // pale ink of a wireframe parent included ("Open full profile" in the customer context Sheet: 1.32:1).
        // In the dark theme the outline's fill is the surface it is on (see OUTLINE IN THE DARK THEME above).
        outline:
          "border border-input bg-background text-foreground shadow-sm hover:bg-accent hover:text-accent-foreground in-data-[mode=dark]:bg-transparent",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
        // Opaque fills (see DESTRUCTIVE'S FILLS above; the three are defined in styles.css). The dark theme's hover is
        // stated too: left to the light theme's it would undo the softening.
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive-deep in-data-[mode=dark]:bg-destructive-soft in-data-[mode=dark]:hover:bg-destructive-softer",
        link: "text-primary underline-offset-4 hover:underline",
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

/** One of shadcn/ui's six button treatments (`default` is shadcn's name for the primary one). */
export type Treatment = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";

/** Catalog emphasis -> shadcn treatment: the six (F2) and the neutral catalog's four, then the two values the
 *  shadcn/ui catalog carried before F2 (`default`, `borderless`), which keep the treatment they had. */
const TREATMENT: Record<string, Treatment> = {
  primary: "default",
  secondary: "secondary",
  outline: "outline",
  destructive: "destructive",
  ghost: "ghost",
  link: "link",
  default: "outline",
  borderless: "ghost",
};

/**
 * The classes of a button with the catalog emphasis `emphasis`, or `otherwise` when the catalog states none (or one
 * this registry does not know). Button, and the trigger, cancel, close and confirm of the two dialogs, are all drawn
 * with it, so an emphasis looks the same wherever it is stated.
 */
export const buttonClass = (emphasis: unknown, otherwise: Treatment, size: "default" | "sm" | "lg" = "default") =>
  cn(buttonVariants({ variant: (typeof emphasis === "string" ? TREATMENT[emphasis] : undefined) ?? otherwise, size }));

const SIZE: Record<string, "default" | "sm" | "lg"> = { sm: "sm", md: "default", lg: "lg" };

export const ButtonRender: FC<any> = ({ props, buildChild }) => (
  <button
    type="button"
    className={buttonClass(props.variant, "default", SIZE[props.size as string] ?? "default")}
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
