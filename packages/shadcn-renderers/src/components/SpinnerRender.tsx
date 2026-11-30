/**
 * Catalog `Spinner` -> shadcn/ui Spinner: one lucide Loader2Icon, spinning, with a hardcoded role="status" and
 * aria-label="Loading" that incoming props replace (shadcn spreads props after its own).
 *
 * Accessibility, in both A2UI versions (P2b; dspack-emit docs/A2UI-1.0-MESSAGES.md, "For P2b"):
 * - the status element is the icon itself, and it is the element `@a2ui/react` names: `accessibilityRef` points at
 *   it, so a 1.0 `@accessibility.label` replaces "Loading" on that element and adds no second name elsewhere;
 * - a label the surface gives (0.9.1 `aria-label`, 1.0 `@accessibility.label`) replaces "Loading"; with none,
 *   "Loading" stays, as shadcn ships it;
 * - hidden (0.9.1 `aria-hidden`, 1.0 `@accessibility.hidden`) is set on the same element, so a spinner inside a
 *   control that already announces the wait is announced once, by the control;
 * - under reduced motion it does not spin: the arc stays, a static loading indication (motion-reduce:animate-none).
 *
 * Activated only by an experimental build (native-loading.ts), not by `shadcnRegistry`.
 */
import { type FC } from "react";
import { cn } from "../cn";

export const SpinnerRender: FC<any> = ({ props, accessibilityRef }) => {
  const a11y = (props["@accessibility"] ?? {}) as { label?: unknown; hidden?: unknown };
  const label = typeof a11y.label === "string" ? a11y.label : typeof props["aria-label"] === "string" ? (props["aria-label"] as string) : undefined;
  const hidden = a11y.hidden === true || props["aria-hidden"] === true;
  return (
    <svg
      ref={accessibilityRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="status"
      aria-label={label ?? "Loading"}
      {...(hidden ? { "aria-hidden": true } : {})}
      data-slot="spinner"
      className={cn("size-4 animate-spin motion-reduce:animate-none", typeof props.className === "string" ? props.className : undefined)}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
};
