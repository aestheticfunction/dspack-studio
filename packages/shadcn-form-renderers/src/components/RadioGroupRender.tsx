/**
 * Catalog `RadioGroup` -> shadcn/ui RadioGroup (A2), shown (C5b). The option whose value is the design's (`value`,
 * else `defaultValue`) is drawn chosen; when none matches, none is. The group is read-only to assistive technology.
 * Arrow keys, Home and End move focus between the options (canvas-local: nothing is chosen by moving), with one
 * option in the tab order, as a radio group has; pressing or Space on an option changes nothing and says why.
 */
import { useId, useRef, useState, type FC, type KeyboardEvent } from "react";
import { sayShown } from "../presentation";

interface Option {
  value?: unknown;
  label?: unknown;
}

const NEXT: Record<string, 1 | -1> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

export const RadioGroupRender: FC<any> = ({ props }) => {
  const id = useId();
  const options: Option[] = Array.isArray(props?.options) ? props.options : [];
  const chosen = props?.value ?? props?.defaultValue;
  const chosenAt = options.findIndex((o) => chosen !== undefined && String(o.value) === String(chosen));
  const label = props?.label != null ? String(props.label) : null;
  const [active, setActive] = useState<number | null>(null);
  const items = useRef<Array<HTMLButtonElement | null>>([]);
  const tabbable = active ?? (chosenAt >= 0 ? chosenAt : 0);

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = items.current.findIndex((b) => b === document.activeElement);
    if (at < 0 || options.length === 0) return;
    let to: number | null = null;
    if (e.key in NEXT) to = (at + NEXT[e.key]! + options.length) % options.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = options.length - 1;
    if (to === null) return;
    e.preventDefault();
    setActive(to);
    items.current[to]?.focus();
  };

  return (
    <div className="sf:grid sf:w-full sf:gap-1.5">
      {label !== null && (
        <span id={`${id}-label`} className="sf:text-sm sf:font-medium sf:leading-none">
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        aria-labelledby={label !== null ? `${id}-label` : undefined}
        aria-readonly="true"
        data-slot="radio-group"
        data-presentation="shown"
        className="sf:grid sf:gap-2"
        onKeyDown={move}
      >
        {options.map((o, i) => {
          const on = i === chosenAt;
          const text = String(o.label ?? o.value ?? "");
          return (
            <div key={i} className="sf:flex sf:items-center sf:gap-2">
              <button
                type="button"
                id={`${id}-${i}`}
                role="radio"
                aria-checked={on}
                data-state={on ? "checked" : "unchecked"}
                data-slot="radio-group-item"
                tabIndex={i === tabbable ? 0 : -1}
                ref={(el) => {
                  items.current[i] = el;
                }}
                onFocus={() => setActive(i)}
                className="sf:aspect-square sf:h-4 sf:w-4 sf:shrink-0 sf:cursor-default sf:rounded-full sf:border sf:border-primary sf:text-primary sf:shadow sf:focus:outline-none sf:focus-visible:ring-1 sf:focus-visible:ring-ring sf:disabled:cursor-not-allowed sf:disabled:opacity-50"
                onClick={(e) => sayShown(e.currentTarget, { component: "RadioGroup", label: label ?? text })}
              >
                {on && (
                  <span data-slot="radio-group-indicator" className="sf:flex sf:items-center sf:justify-center">
                    <span className="sf:h-2 sf:w-2 sf:rounded-full sf:bg-primary" />
                  </span>
                )}
              </button>
              <label htmlFor={`${id}-${i}`} className="sf:text-sm sf:font-normal sf:leading-none">
                {text}
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
};
