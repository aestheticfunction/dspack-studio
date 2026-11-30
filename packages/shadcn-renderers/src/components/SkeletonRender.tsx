/**
 * Catalog `Skeleton` -> shadcn/ui Skeleton: a muted, rounded, pulsing div with no size of its own; the surface's
 * className gives it the shape of the content it stands in for. It carries no role and no loading semantics.
 *
 * Accessibility, in both A2UI versions (P2b): hidden (0.9.1 `aria-hidden`, 1.0 `@accessibility.hidden`) is set on
 * the placeholder itself, so a screen reader is not walked through empty boxes; the containing region announces the
 * wait once. Nothing is added when the surface does not ask for it (shadcn does not set it either). Under reduced
 * motion it does not pulse: it stays a static muted placeholder (motion-reduce:animate-none).
 *
 * Activated only by an experimental build (native-loading.ts), not by `shadcnRegistry`.
 */
import { type FC } from "react";
import { cn } from "../cn";

export const SkeletonRender: FC<any> = ({ props }) => {
  const a11y = (props["@accessibility"] ?? {}) as { hidden?: unknown };
  const hidden = a11y.hidden === true || props["aria-hidden"] === true;
  return (
    <div
      data-slot="skeleton"
      {...(hidden ? { "aria-hidden": true } : {})}
      className={cn("bg-accent animate-pulse motion-reduce:animate-none rounded-md", typeof props.className === "string" ? props.className : undefined)}
    />
  );
};
