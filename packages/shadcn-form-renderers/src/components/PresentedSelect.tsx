/**
 * C5b on the existing Select: the registry's own Select render, presented. Operable when its value is bound to the
 * surface's data model (today's behaviour, kept); shown otherwise, through ShownGuard. The render itself is not
 * copied or changed.
 */
import type { FC } from "react";
import { selectPresentation } from "../presentation";
import { ShownGuard } from "../shown-guard";

/** The value a shown Select keeps: what the design gives it, or none (its placeholder). */
export const shownSelectValue = (props: Record<string, unknown> | null | undefined): string => String(props?.value ?? props?.defaultValue ?? "");

export function presentedSelect(Select: FC<any>): FC<any> {
  const Presented: FC<any> = (p) => {
    const props = (p?.props ?? {}) as Record<string, unknown>;
    if (selectPresentation(props) === "operable") return <Select {...p} />;
    return (
      <ShownGuard
        component="Select"
        label={props.label != null ? String(props.label) : null}
        restore={(control) => {
          (control as HTMLSelectElement).value = shownSelectValue(props);
        }}
      >
        <Select {...p} />
      </ShownGuard>
    );
  };
  Presented.displayName = "Presented(Select)";
  return Presented;
}
