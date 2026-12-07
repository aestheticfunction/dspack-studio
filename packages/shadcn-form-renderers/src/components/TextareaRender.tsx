/**
 * Catalog `Textarea` -> shadcn/ui Textarea (A2), shown (C5b): a read-only text box with the text the design gives it,
 * or its placeholder. It takes focus and its text can be read and selected; typing changes nothing and says why.
 * Never disabled unless the design says so.
 */
import { useId, type FC } from "react";
import { cx } from "../cx";
import { sayShown, typesText } from "../presentation";

export const TextareaRender: FC<any> = ({ props }) => {
  const id = useId();
  const label = props?.label != null ? String(props.label) : null;
  const say = (from: EventTarget) => sayShown(from, { component: "Textarea", label });
  return (
    <div className="sf:grid sf:w-full sf:gap-1.5">
      {label !== null && (
        <label htmlFor={id} className="sf:text-sm sf:font-medium sf:leading-none">
          {label}
        </label>
      )}
      <textarea
        id={id}
        data-slot="textarea"
        data-presentation="shown"
        readOnly
        value={String(props?.value ?? props?.defaultValue ?? "")}
        placeholder={props?.placeholder != null ? String(props.placeholder) : undefined}
        rows={typeof props?.rows === "number" ? props.rows : undefined}
        maxLength={typeof props?.maxLength === "number" ? props.maxLength : undefined}
        disabled={props?.disabled === true}
        required={props?.required === true}
        className={cx(
          "sf:flex sf:min-h-[60px] sf:w-full sf:rounded-md sf:border sf:border-input sf:bg-transparent sf:px-3 sf:py-2 sf:text-sm sf:shadow-sm sf:placeholder:text-muted-foreground",
          "sf:focus-visible:outline-none sf:focus-visible:ring-1 sf:focus-visible:ring-ring sf:disabled:cursor-not-allowed sf:disabled:opacity-50",
        )}
        onKeyDown={(e) => {
          if (typesText(e)) say(e.currentTarget);
        }}
        onPaste={(e) => {
          e.preventDefault();
          say(e.currentTarget);
        }}
        onDrop={(e) => {
          e.preventDefault();
          say(e.currentTarget);
        }}
      />
    </div>
  );
};
