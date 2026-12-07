/**
 * Catalog `Label` -> shadcn/ui Label (A1: display). Its text is drawn as shadcn/ui draws a label. `htmlFor` names a
 * control by the contract's id, which is not an element id on the canvas, so it is not drawn as an association: an
 * association to the wrong element would be worse than none. `asChild` merges a label into its child, and an A2UI
 * Label has no child.
 */
import type { FC } from "react";

export const LabelRender: FC<any> = ({ props }) => (
  <label data-slot="label" className="sf:flex sf:select-none sf:items-center sf:gap-2 sf:text-sm sf:font-medium sf:leading-none">
    {String(props?.text ?? "")}
  </label>
);
