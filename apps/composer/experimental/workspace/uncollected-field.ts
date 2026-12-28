/**
 * PA-3 (docs/repositioning/d1-publication/functional/PILOT-A-READINESS-CORRECTIONS.md, section 4): what is said of a text field a composition cannot
 * take typed input from, in one place, so that no two places say different things.
 *
 * Only a `text-input` can be declared as typed input (composer-core, `compositions/load.ts`; decision A3-I). shadcn/ui has no such component: its
 * text field is `input`. It is drawn as a field a person can type into, and what is typed stays in the drawn field: it is bound to nothing, declared
 * nowhere, and in no action. So each place says both halves: it can be typed into in the preview; what is typed is not collected or sent.
 *
 * Words only: nothing here decides what is declared, checked, approved or sent.
 */
type Json = Record<string, any>;

/** The contract component that is drawn as a text field and cannot take typed input. */
export const UNCOLLECTED_FIELD = "input";

/** Whether this design system has a text field that a composition can take typed input from. */
export const takesTypedInput = (contract: Json | undefined): boolean => !contract || "text-input" in ((contract.components as Json | undefined) ?? {});

/** Why, in the words the report of a conversion has used since A3 (composer-core, `compositions/conversion.ts`). */
const CANNOT = "a text field from this design system cannot take typed input in a composition yet";

export const UNCOLLECTED = {
  /** The insert list: ends as the other controls whose value is not sent do. */
  insert: "A one-line field, labelled. A person can type into it in the preview. What is typed is not sent.",
  /** The element's heading in the inspector. */
  element: `A person can type into it in the preview. What is typed is not collected or sent: ${CANNOT}.`,
  /** Under a button's "Also sends what was typed in". */
  action: `Nothing: ${CANNOT}.`,
  /** In Details, after what a data field is. */
  data: `What a person types into a text field is not a data field, and is not sent: ${CANNOT}.`,
  /** Above the surface of a simulated agent's composition that holds one, in the state drawn or in another. */
  surface: "What a person types into a text field here is not collected or sent, so no agent receives it.",
  /** The component's own page in Design system. */
  component: `Can be typed into where it is drawn. What is typed is not collected or sent: ${CANNOT}.`,
} as const;
