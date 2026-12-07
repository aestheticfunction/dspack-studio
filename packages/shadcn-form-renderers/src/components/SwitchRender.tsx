/**
 * Catalog `Switch` -> shadcn/ui Switch (A2), shown (C5b): on or off as the design gives it (`checked`, else
 * `defaultChecked`), in shadcn/ui's two sizes. A button with the switch role; it takes focus, is read-only to
 * assistive technology, and a press or Space changes nothing and says why.
 */
import { useId, type FC } from "react";
import { cx } from "../cx";
import { sayShown } from "../presentation";

export const SwitchRender: FC<any> = ({ props }) => {
  const id = useId();
  const label = props?.label != null ? String(props.label) : null;
  const on = Boolean(props?.checked ?? props?.defaultChecked ?? false);
  const small = props?.size === "sm";
  return (
    <div className="sf:flex sf:items-center sf:gap-2">
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={on}
        aria-readonly="true"
        aria-required={props?.required === true ? true : undefined}
        data-state={on ? "checked" : "unchecked"}
        data-size={small ? "sm" : "default"}
        data-slot="switch"
        data-presentation="shown"
        disabled={props?.disabled === true}
        className={cx(
          "sf:peer sf:inline-flex sf:shrink-0 sf:cursor-default sf:items-center sf:rounded-full sf:border-2 sf:border-transparent sf:shadow-sm sf:transition-colors",
          "sf:focus-visible:outline-none sf:focus-visible:ring-2 sf:focus-visible:ring-ring sf:focus-visible:ring-offset-2 sf:focus-visible:ring-offset-background sf:disabled:cursor-not-allowed sf:disabled:opacity-50",
          on ? "sf:bg-primary" : "sf:bg-input",
          small ? "sf:h-4 sf:w-7" : "sf:h-5 sf:w-9",
        )}
        onClick={(e) => sayShown(e.currentTarget, { component: "Switch", label })}
      >
        <span
          data-slot="switch-thumb"
          className={cx("sf:pointer-events-none sf:block sf:rounded-full sf:bg-background sf:shadow-lg sf:ring-0 sf:transition-transform", small ? "sf:h-3 sf:w-3" : "sf:h-4 sf:w-4", on ? (small ? "sf:translate-x-3" : "sf:translate-x-4") : "sf:translate-x-0")}
        />
      </button>
      {label !== null && (
        <label htmlFor={id} className="sf:text-sm sf:font-medium sf:leading-none sf:peer-disabled:cursor-not-allowed sf:peer-disabled:opacity-70">
          {label}
        </label>
      )}
    </div>
  );
};
