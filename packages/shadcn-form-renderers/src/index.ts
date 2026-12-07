/**
 * C5a and C5b (docs/repositioning/d1-publication/c5/C5-RECORD.md): shadcn/ui's catalog groups A1 (Label, Separator)
 * and A2 (Textarea, Checkbox, Switch, RadioGroup) drawn natively, and the presentation mode that keeps a control whose
 * value no action carries shown, not operable, applied first to the existing Select.
 *
 * Kept out of `@dspack-studio/shadcn-renderers`, and activated only by Composer's experimental workspace, as the
 * native Spinner and Skeleton are (P2b, B1): a default build never imports this package, and this package has its
 * own stylesheet (dist/shadcn-forms.css), so the default artifact's shadcn/ui renderers and stylesheet are unchanged.
 * Consolidating into shadcn-renderers is the production-activation decision (the catalog plan's step 5).
 */
import type { Registry } from "@dspack-studio/a2ui-ingest";
import { withProvenance } from "@dspack-studio/a2ui-ingest";
import { CheckboxRender } from "./components/CheckboxRender";
import { LabelRender } from "./components/LabelRender";
import { presentedSelect } from "./components/PresentedSelect";
import { RadioGroupRender } from "./components/RadioGroupRender";
import { SeparatorRender } from "./components/SeparatorRender";
import { SwitchRender } from "./components/SwitchRender";
import { TextareaRender } from "./components/TextareaRender";

/** The six names this package draws natively. */
export const NATIVE_FORM_NAMES = ["Label", "Separator", "Textarea", "Checkbox", "Switch", "RadioGroup"] as const;

export const nativeFormRenders: Registry["custom"] = {
  Label: withProvenance("Label", LabelRender),
  Separator: withProvenance("Separator", SeparatorRender),
  Textarea: withProvenance("Textarea", TextareaRender),
  Checkbox: withProvenance("Checkbox", CheckboxRender),
  Switch: withProvenance("Switch", SwitchRender),
  RadioGroup: withProvenance("RadioGroup", RadioGroupRender),
};

/** The registry with A1 and A2 drawn natively, and its Select presented (operable only when its value is bound). */
export function withNativeForms(registry: Registry): Registry {
  const select = registry.custom.Select;
  return { reuseBasic: registry.reuseBasic, custom: { ...registry.custom, ...nativeFormRenders, ...(select ? { Select: presentedSelect(select) } : {}) } };
}

export { CheckboxRender, LabelRender, RadioGroupRender, SeparatorRender, SwitchRender, TextareaRender, presentedSelect };
export { shownSelectValue } from "./components/PresentedSelect";
export { SHOWN_PRESS, changesValue, sayShown, selectPresentation, shownValueWords, typesText, valueEntryPresentation, type Presentation, type ShownPress, type ValueEntry } from "./presentation";
