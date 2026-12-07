/**
 * Catalog `Separator` -> shadcn/ui Separator (A1: display). Decorative by default, as the contract says: then it has
 * no role and assistive technology skips it. Not decorative, it is a `separator`, and a vertical one says so.
 */
import type { FC } from "react";
import { cx } from "../cx";

export const SeparatorRender: FC<any> = ({ props }) => {
  const orientation = props?.orientation === "vertical" ? "vertical" : "horizontal";
  const decorative = props?.decorative !== false;
  return (
    <div
      data-slot="separator"
      data-orientation={orientation}
      role={decorative ? "none" : "separator"}
      aria-orientation={!decorative && orientation === "vertical" ? "vertical" : undefined}
      className={cx("sf:shrink-0 sf:bg-border", orientation === "horizontal" ? "sf:h-px sf:w-full" : "sf:h-full sf:w-px sf:self-stretch")}
    />
  );
};
