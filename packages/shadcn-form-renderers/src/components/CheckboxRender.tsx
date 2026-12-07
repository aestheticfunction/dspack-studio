/**
 * Catalog `Checkbox` -> shadcn/ui Checkbox (A2), shown (C5b). shadcn/ui's checkbox is a button with the checkbox
 * role. The catalog carries no ticked state (the catalog plan, A2), so it is drawn unticked. It takes focus, is
 * read-only to assistive technology, and a press or Space changes nothing and says why.
 */
import { useId, type FC } from "react";
import { cx } from "../cx";
import { sayShown } from "../presentation";

export const CheckboxRender: FC<any> = ({ props }) => {
  const id = useId();
  const label = props?.label != null ? String(props.label) : null;
  return (
    <div className="sf:flex sf:items-center sf:gap-2">
      <button
        type="button"
        id={id}
        role="checkbox"
        aria-checked="false"
        aria-readonly="true"
        aria-required={props?.required === true ? true : undefined}
        data-state="unchecked"
        data-slot="checkbox"
        data-presentation="shown"
        disabled={props?.disabled === true}
        className={cx(
          "sf:peer sf:h-4 sf:w-4 sf:shrink-0 sf:cursor-default sf:rounded-sm sf:border sf:border-primary sf:shadow",
          "sf:focus-visible:outline-none sf:focus-visible:ring-1 sf:focus-visible:ring-ring sf:disabled:cursor-not-allowed sf:disabled:opacity-50",
        )}
        onClick={(e) => sayShown(e.currentTarget, { component: "Checkbox", label })}
      />
      {label !== null && (
        <label htmlFor={id} className="sf:text-sm sf:font-medium sf:leading-none sf:peer-disabled:cursor-not-allowed sf:peer-disabled:opacity-70">
          {label}
        </label>
      )}
    </div>
  );
};
