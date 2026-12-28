"use client";

/**
 * A4: a draft's data fields, in its Inspector (docs/repositioning/d1-publication/functional/A4.md). A data field is
 * what an agent supplies each time the composition is used. Here a designer declares one, sees what shows it, and
 * removes one nothing uses.
 *
 * - Every change is one edit through the editor's own path (authoring.ts editDraft, the loader decides), tried on a
 *   copy first: a refusal is said in place and nothing changes.
 * - A field that every use must supply is declared together with its example value, which is written to every example
 *   in the same edit. No value is made up.
 * - A field that anything still reads is not removed. What reads it is named, and each element can be selected from
 *   here to change it with the editing that already exists.
 * - What a person types is not data: it is declared on a text field, under "What a person types", and listed apart.
 */
import { Fragment, useContext, useEffect, useId, useRef, useState } from "react";
import { focusStill } from "../confirm/put";
import { Answered, Ask, useQuestion } from "../confirm/question";
import { DATA_FIELD_DEFAULTS, dataFieldKind, dataFieldSpec, dataFieldStanding, declareDataField, removeDataField, type CompositionDefinition, type DataFieldDeclaration, type DataFieldKind, type ItemFieldDeclaration } from "@dspack-studio/composer-core/compositions";
import { plainDataIssue } from "./authoring";
import { CheckRun } from "./content-editor";
import { declarationProblem, fieldLabel, fieldNameFrom, fieldSummary, KIND_LABEL, removalRefusal, usePlaces } from "./data-fields";
import { UNCOLLECTED } from "./uncollected-field";

type Json = Record<string, any>;
/** One data edit: tried on a copy, then applied through the draft's edit path. Returns why it was refused, or null. */
export type DataEdit = (op: (draft: CompositionDefinition) => { ok: true } | { ok: false; reason: string }) => Promise<string | null>;

const KINDS: DataFieldKind[] = ["text", "number", "boolean", "list"];
const KIND_HINT: Record<DataFieldKind, string> = {
  text: "Words an agent supplies: a name, a title, a status.",
  number: "A whole number. Shown in text as its digits.",
  boolean: "True or false. Text cannot show it; an action can send it.",
  list: "Several items with the same fields. One element can be repeated for each item.",
};

interface ItemDraft {
  label: string;
  kind: "text" | "number";
  example: string;
}
interface Form {
  label: string;
  kind: DataFieldKind;
  required: boolean;
  maxLength: string;
  minimum: string;
  maximum: string;
  maxItems: string;
  example: string;
  exampleOn: boolean;
  items: ItemDraft[];
}
const blank = (): Form => ({ label: "", kind: "text", required: true, maxLength: String(DATA_FIELD_DEFAULTS.maxLength), minimum: String(DATA_FIELD_DEFAULTS.minimum), maximum: String(DATA_FIELD_DEFAULTS.maximum), maxItems: String(DATA_FIELD_DEFAULTS.maxItems), example: "", exampleOn: false, items: [{ label: "", kind: "text", example: "" }] });

const whole = (s: string): number | undefined => (/^-?\d+$/.test(s.trim()) ? Number(s.trim()) : undefined);

/** The declaration and example value a form holds, or what in it cannot be read as a number. */
function read(form: Form): { declaration: DataFieldDeclaration; example: unknown } | { problem: string } {
  const name = fieldNameFrom(form.label);
  if (form.kind === "text") {
    const maxLength = whole(form.maxLength);
    if (maxLength === undefined) return { problem: "The longest length is a whole number, for example 80." };
    return { declaration: { name, kind: "text", required: form.required, maxLength }, example: form.example === "" ? undefined : form.example };
  }
  if (form.kind === "number") {
    const minimum = whole(form.minimum);
    const maximum = whole(form.maximum);
    if (minimum === undefined || maximum === undefined) return { problem: "The smallest and largest values are whole numbers." };
    if (form.example.trim() !== "" && whole(form.example) === undefined) return { problem: "The example value needs a whole number." };
    return { declaration: { name, kind: "number", required: form.required, minimum, maximum }, example: whole(form.example) };
  }
  if (form.kind === "boolean") return { declaration: { name, kind: "boolean", required: form.required }, example: form.required || form.exampleOn ? form.exampleOn : undefined };
  const maxItems = whole(form.maxItems);
  if (maxItems === undefined) return { problem: "The most items is a whole number, for example 20." };
  const items: ItemFieldDeclaration[] = form.items.map((i) => ({ name: fieldNameFrom(i.label), kind: i.kind }));
  // The first example item, when any of its values is given; otherwise the examples start with no items.
  const given = form.items.some((i) => i.example.trim() !== "");
  if (!given) return { declaration: { name, kind: "list", maxItems, items }, example: [] };
  const item: Json = {};
  for (const [k, i] of form.items.entries()) {
    if (i.kind === "number") {
      const n = whole(i.example);
      if (n === undefined) return { problem: `The first item’s “${i.label.trim() || `field ${k + 1}`}” needs a whole number.` };
      item[items[k]!.name] = n;
    } else item[items[k]!.name] = i.example;
  }
  return { declaration: { name, kind: "list", maxItems, items }, example: [item] };
}

/** `typed`: whether this design system has a text field that a composition can take typed input from (PA-3); words only. */
export function DataFieldsEditor({ definition, edit, select, onUnfinished, typed = true }: { definition: CompositionDefinition; edit: DataEdit; select: (key: string) => void; onUnfinished?: (unfinished: boolean) => void; typed?: boolean }) {
  const standing = dataFieldStanding(definition);
  const [adding, setAdding] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<{ name: string; text: string } | null>(null);
  const question = useQuestion();
  /** Where in the list the last field that was asked to go stood: what was done is said there. */
  const [gone, setGone] = useState(0);
  const addButton = useRef<HTMLButtonElement>(null);
  const refusalRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (refusal) refusalRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [refusal]);
  const focusAdd = () => setTimeout(() => addButton.current?.focus(), 0);
  // CF-N1 (CSA-3), as the states' editor has it: once the checks start, "The checks need to run again." is no longer said. Words only: when the
  // checks run, and what they decide, are not touched.
  const checkRun = useContext(CheckRun);
  useEffect(() => {
    setSaid(null);
    question.hush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkRun]);

  const askRemove = (name: string, ask: () => void) => {
    setSaid(null);
    const refused = removalRefusal(definition, name);
    setRefusal(refused ? { name, text: refused } : null);
    if (refused) return question.drop();
    ask();
  };
  const remove = async (name: string, byKey: boolean) => {
    setGone(definition.data.findIndex((spec) => String(spec.name) === name));
    const refused = await edit((d) => removeDataField(d, name));
    if (refused) return `“${fieldLabel(name)}” was not removed: ${refused}`;
    // On to what can be done next. By a pointer the page stays: scrolled, it would bring something else under it.
    if (byKey) focusAdd();
    else focusStill(addButton.current);
    return `“${fieldLabel(name)}” was removed, with its value in ${definition.scenarios.length === 1 ? "the example" : "each example"}. The checks need to run again.`;
  };
  const answered = (at: number) => at === Math.min(gone, definition.data.length) && <Answered q={question} className="cl-ok" testId="data-fields-said" />;

  return (
    <div className="cl-df" data-testid="data-fields">
      <p className="cl-dim">
        What an agent supplies each time this composition is used. Text that shows a data field changes with it; all other text is fixed. {typed ? "What a person types is separate: it is set on a text field, under “What a person types”." : UNCOLLECTED.data}
      </p>
      {definition.data.length === 0 ? (
        <p className="cl-text" data-testid="no-data-fields">
          No data fields yet, so every text here is fixed. Add one, then select the text it should fill and choose it under “What it shows”.
        </p>
      ) : (
        <ul className="cl-df__list">
          {definition.data.map((spec, at) => {
            const name = String(spec.name);
            const label = fieldLabel(name);
            const s = standing.find((x) => x.name === name);
            const uses = usePlaces(definition, name);
            return (
              <Fragment key={name}>
              {answered(at) && <li>{answered(at)}</li>}
              <li className="cl-df__item" data-testid={`data-field-${name}`}>
                <div className="cl-df__head">
                  <div className="cl-df__what">
                    <strong>{label}</strong>
                    <span className="cl-df__kind">{fieldSummary(spec)}</span>
                  </div>
                  <button type="button" className="cl-tool" {...question.asks(name, "under")} onClick={(e) => askRemove(name, () => question.asks(name, "under").onClick(e))} aria-expanded={question.asked === name} aria-label={`Remove the data field “${label}”`} aria-describedby={refusal?.name === name ? `cl-df-refusal-${name}` : undefined} data-testid={`data-field-${name}-remove`}>
                    Remove
                  </button>
                </div>
                {uses.length > 0 ? (
                  <p className="cl-df__use" data-testid={`data-field-${name}-uses`}>
                    Used by:{" "}
                    {uses.map((u, i) => (
                      <span key={u.words}>
                        {i > 0 ? "; " : ""}
                        {u.key ? (
                          <button type="button" className="cl-link" onClick={() => select(u.key!)}>
                            {u.words}
                          </button>
                        ) : (
                          u.words
                        )}
                      </span>
                    ))}
                    .
                  </p>
                ) : (
                  <p className="cl-df__use cl-df__use--none" data-testid={`data-field-${name}-unused`}>
                    {s?.kind === "list" ? "Nothing is repeated for it yet. Select one row and choose “Repeat for each item”." : s?.kind === "boolean" ? "Not used yet. Text cannot show it; an action can send it, under “When pressed”." : "Not shown anywhere yet. Select the text it should fill and choose it under “What it shows”."}
                  </p>
                )}
                {s?.kind === "list" && s.repeated && (s.unread ?? []).length > 0 && (
                  <p className="cl-df__use cl-df__use--none" data-testid={`data-field-${name}-unread`}>
                    Not read from each item yet: {s.unread!.map(fieldLabel).join(", ")}.
                  </p>
                )}
                {question.asked === name && (
                  <Ask
                    q={question}
                    title={`Remove “${label}”?`}
                    act={{ label: "Remove the field", run: (byKey) => remove(name, byKey), doing: `Removing “${label}”…`, focusElsewhere: !adding, className: "cl-tool cl-tool--danger", testId: `data-field-${name}-remove-confirm` }}
                    keep={{ label: "Keep it", className: "cl-tool", testId: `data-field-${name}-keep` }}
                    className="cl-df__confirm"
                    testId={`data-field-${name}-confirm`}
                  >
                    Its value is removed from {definition.scenarios.length === 1 ? "the example" : `each of the ${definition.scenarios.length} examples`} too.
                  </Ask>
                )}
                {refusal?.name === name && (
                  <p className="cl-field__error" role="alert" id={`cl-df-refusal-${name}`} ref={refusalRef} data-testid={`data-field-${name}-refusal`}>
                    {refusal.text}
                  </p>
                )}
              </li>
              </Fragment>
            );
          })}
        </ul>
      )}
      {answered(definition.data.length)}
      {said && (
        <p className="cl-ok" role="status" data-testid="data-fields-said">
          {said}
        </p>
      )}
      {adding ? (
        <AddField
          definition={definition}
          edit={edit}
          onUnfinished={onUnfinished}
          done={(text) => {
            setAdding(false);
            if (text) setSaid(text);
            focusAdd();
          }}
        />
      ) : (
        <button
          type="button"
          className="cl-tool cl-tool--primary"
          ref={addButton}
          onClick={() => {
            setSaid(null);
            setRefusal(null);
            question.drop();
            question.hush();
            setAdding(true);
          }}
          data-testid="add-data-field"
        >
          Add a data field…
        </button>
      )}
    </div>
  );
}

function AddField({ definition, edit, done, onUnfinished }: { definition: CompositionDefinition; edit: DataEdit; done: (said: string | null) => void; onUnfinished?: (unfinished: boolean) => void }) {
  const id = useId();
  const [form, setForm] = useState<Form>(blank);
  // A4 review O4: whether anything has been typed or chosen that is not added yet. Closing the form, by adding the
  // field or by leaving it, clears it. Nothing is added or kept for the designer.
  const unfinished = useRef(onUnfinished);
  unfinished.current = onUnfinished;
  useEffect(() => unfinished.current?.(JSON.stringify(form) !== JSON.stringify(blank())), [form]);
  useEffect(() => () => unfinished.current?.(false), []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => first.current?.focus(), []);
  // A refusal is brought into view where the form is taller than the panel (a phone), as an edit's result is.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [error]);
  const set = (patch: Partial<Form>) => {
    setError(null);
    setForm((f) => ({ ...f, ...patch }));
  };
  const setItem = (k: number, patch: Partial<ItemDraft>) => set({ items: form.items.map((x, j) => (j === k ? { ...x, ...patch } : x)) });
  const name = fieldNameFrom(form.label);
  const examples = definition.scenarios.length;
  const everyExample = examples === 1 ? "the example" : `each of the ${examples} examples`;

  const submit = async () => {
    const r = read(form);
    if ("problem" in r) return setError(r.problem);
    const problem = declarationProblem(definition, form.label, r.declaration, r.example, plainDataIssue);
    if (problem) return setError(problem);
    setBusy(true);
    const refused = await edit((d) => declareDataField(d, r.declaration, r.example));
    setBusy(false);
    if (refused) return setError(refused);
    const label = fieldLabel(r.declaration.name);
    const kind = dataFieldKind(dataFieldSpec(r.declaration) as never);
    done(
      kind === "list"
        ? `The list “${label}” was added. Select one row and choose “Repeat for each item”, then choose each item’s fields for its text. The checks need to run again.`
        : kind === "boolean"
          ? `“${label}” was added. An action can send it, under “When pressed”. The checks need to run again.`
          : `“${label}” was added. Select the text it should fill and choose it under “What it shows”. The checks need to run again.`,
    );
  };

  return (
    <form
      className="cl-df__form"
      aria-label="Add a data field"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          done(null);
        }
      }}
      data-testid="add-data-field-form"
    >
      <div className="cl-field">
        <label className="cl-field__label" htmlFor={`${id}-name`}>
          What it is called
        </label>
        <input id={`${id}-name`} ref={first} className="af-input cl-input" value={form.label} maxLength={60} onChange={(e) => set({ label: e.target.value })} aria-describedby={`${id}-name-hint${error ? ` ${id}-error` : ""}`} aria-invalid={!!error && (!form.label.trim() || /name|called|parameter/.test(error))} autoComplete="off" data-testid="new-field-name" />
        <p className="cl-field__hint" id={`${id}-name-hint`} data-testid="new-field-kept-as">
          {name ? `For example “Customer name”. An agent supplies it as “${name}”.` : "For example “Customer name”."}
        </p>
      </div>
      <div className="cl-field">
        <label className="cl-field__label" htmlFor={`${id}-kind`}>
          What it holds
        </label>
        <select id={`${id}-kind`} className="af-select cl-input" value={form.kind} onChange={(e) => set({ kind: e.target.value as DataFieldKind, example: "", exampleOn: false })} aria-describedby={`${id}-kind-hint`} data-testid="new-field-kind">
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <p className="cl-field__hint" id={`${id}-kind-hint`}>
          {KIND_HINT[form.kind]}
        </p>
      </div>

      {form.kind === "text" && (
        <div className="cl-field">
          <label className="cl-field__label" htmlFor={`${id}-max`}>
            Longest it can be, in characters
          </label>
          <input id={`${id}-max`} className="af-input cl-input cl-input--number" type="number" inputMode="numeric" min={1} step={1} value={form.maxLength} onChange={(e) => set({ maxLength: e.target.value })} data-testid="new-field-maxLength" />
        </div>
      )}
      {form.kind === "number" && (
        <div className="cl-pair">
          <div className="cl-field">
            <label className="cl-field__label" htmlFor={`${id}-min`}>
              Smallest
            </label>
            <input id={`${id}-min`} className="af-input cl-input cl-input--number" type="number" inputMode="numeric" step={1} value={form.minimum} onChange={(e) => set({ minimum: e.target.value })} data-testid="new-field-minimum" />
          </div>
          <div className="cl-field">
            <label className="cl-field__label" htmlFor={`${id}-largest`}>
              Largest
            </label>
            <input id={`${id}-largest`} className="af-input cl-input cl-input--number" type="number" inputMode="numeric" step={1} value={form.maximum} onChange={(e) => set({ maximum: e.target.value })} data-testid="new-field-maximum" />
          </div>
        </div>
      )}

      {form.kind === "list" ? (
        <>
          <div className="cl-field">
            <label className="cl-field__label" htmlFor={`${id}-items`}>
              Most items it can hold
            </label>
            <input id={`${id}-items`} className="af-input cl-input cl-input--number" type="number" inputMode="numeric" min={1} step={1} value={form.maxItems} onChange={(e) => set({ maxItems: e.target.value })} data-testid="new-field-maxItems" />
          </div>
          <fieldset className="cl-fieldset" data-testid="new-field-items">
            <legend>What each item has</legend>
            <p className="cl-field__hint">Text or numbers, as many as each item needs. Give a value for the first item, or leave the values empty to start with no items.</p>
            <ol className="cl-df__itemfields">
              {form.items.map((item, k) => (
                <li key={k} className="cl-df__itemfield">
                  <div className="cl-field">
                    <label className="cl-field__label" htmlFor={`${id}-item-${k}-name`}>
                      Item field {k + 1} is called
                    </label>
                    <input id={`${id}-item-${k}-name`} className="af-input cl-input" value={item.label} maxLength={60} onChange={(e) => setItem(k, { label: e.target.value })} autoComplete="off" data-testid={`new-field-item-${k}-name`} />
                  </div>
                  <div className="cl-pair">
                    <div className="cl-field">
                      <label className="cl-field__label" htmlFor={`${id}-item-${k}-kind`}>
                        It holds
                      </label>
                      <select id={`${id}-item-${k}-kind`} className="af-select cl-input" value={item.kind} onChange={(e) => setItem(k, { kind: e.target.value as "text" | "number", example: "" })} data-testid={`new-field-item-${k}-kind`}>
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                      </select>
                    </div>
                    <div className="cl-field">
                      <label className="cl-field__label" htmlFor={`${id}-item-${k}-example`}>
                        First item’s value
                      </label>
                      <input
                        id={`${id}-item-${k}-example`}
                        className={`af-input cl-input${item.kind === "number" ? " cl-input--number" : ""}`}
                        type={item.kind === "number" ? "number" : "text"}
                        inputMode={item.kind === "number" ? "numeric" : undefined}
                        value={item.example}
                        onChange={(e) => setItem(k, { example: e.target.value })}
                        autoComplete="off"
                        data-testid={`new-field-item-${k}-example`}
                      />
                    </div>
                  </div>
                  {form.items.length > 1 && (
                    <button type="button" className="cl-tool" onClick={() => set({ items: form.items.filter((_, j) => j !== k) })} aria-label={`Remove item field ${k + 1}${item.label.trim() ? `, “${item.label.trim()}”` : ""}`} data-testid={`new-field-item-${k}-remove`}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ol>
            <button type="button" className="cl-tool" onClick={() => set({ items: [...form.items, { label: "", kind: "text", example: "" }] })} data-testid="new-field-item-add">
              Add an item field
            </button>
          </fieldset>
        </>
      ) : (
        <>
          <div className="cl-check">
            <input id={`${id}-required`} type="checkbox" checked={form.required} onChange={(e) => set({ required: e.target.checked })} aria-describedby={`${id}-required-hint`} data-testid="new-field-required" />
            <label htmlFor={`${id}-required`}>Always supplied</label>
            <p className="cl-field__hint" id={`${id}-required-hint`} data-testid="new-field-required-hint">
              {form.required
                ? "Every use of the composition must give it a value."
                : // A4 review S2: optional in the declaration is not optional for every use of it.
                  form.kind === "number"
                  ? "It may be left out. Text that shows a number cannot be drawn without its value."
                  : form.kind === "text"
                    ? "It may be left out. Text that shows it alone then shows nothing; text that joins it with other text cannot be drawn without it."
                    : "It may be left out."}
            </p>
          </div>
          {form.kind === "boolean" ? (
            <div className="cl-check">
              <input id={`${id}-example`} type="checkbox" checked={form.exampleOn} onChange={(e) => set({ exampleOn: e.target.checked })} aria-describedby={`${id}-example-hint`} data-testid="new-field-example" />
              <label htmlFor={`${id}-example`}>Example value: true</label>
              <p className="cl-field__hint" id={`${id}-example-hint`}>
                {form.required ? `Kept in ${everyExample}: ${form.exampleOn ? "true" : "false"}.` : form.exampleOn ? `Kept in ${everyExample}: true.` : "Unticked, it is left out of the examples."}
              </p>
            </div>
          ) : (
            <div className="cl-field">
              <label className="cl-field__label" htmlFor={`${id}-example`}>
                Example value{form.required ? "" : " (optional)"}
              </label>
              <input
                id={`${id}-example`}
                className={`af-input cl-input${form.kind === "number" ? " cl-input--number" : ""}`}
                type={form.kind === "number" ? "number" : "text"}
                inputMode={form.kind === "number" ? "numeric" : undefined}
                value={form.example}
                onChange={(e) => set({ example: e.target.value })}
                aria-describedby={`${id}-example-hint${error ? ` ${id}-error` : ""}`}
                autoComplete="off"
                data-testid="new-field-example"
              />
              <p className="cl-field__hint" id={`${id}-example-hint`}>
                {examples === 0 ? "This composition has no example yet; the value is used when one is added." : form.required ? `Kept in ${everyExample}, so the canvas has something to show. Change it per example under Examples.` : `Left empty, it is left out of ${everyExample}.`}
              </p>
            </div>
          )}
        </>
      )}

      {error && (
        <p className="cl-field__error" role="alert" id={`${id}-error`} ref={errorRef} data-testid="new-field-error">
          Not added: {error}
        </p>
      )}
      <div className="cl-df__actions">
        <button type="submit" className="cl-tool cl-tool--primary" disabled={busy} data-testid="new-field-add">
          Add the field
        </button>
        <button type="button" className="cl-tool" onClick={() => done(null)} data-testid="new-field-cancel">
          Cancel
        </button>
      </div>
    </form>
  );
}

export const DATA_FIELDS_CSS = `
.cl-df { display: grid; gap: 10px; min-width: 0; }
.cl-df > .cl-dim, .cl-df > .cl-text, .cl-df > .cl-ok { margin: 0; }
/* A refusal scrolls into view clear of the sticky bars, as an edit's result does (.cl-result, F6). */
.cl-df .cl-field__error { scroll-margin: 24px 0 140px; }
.cl-df__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.cl-df__item { border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; display: grid; gap: 4px; min-width: 0; }
.cl-df__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; min-width: 0; }
.cl-df__what { display: grid; gap: 2px; min-width: 0; font-size: 14px; overflow-wrap: anywhere; }
.cl-df__kind { font-size: 13px; color: var(--fg-dim); }
.cl-df__use { margin: 0; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
.cl-df__use--none { color: var(--fg-dim); }
.cl-df__use .cl-link { text-align: left; }
.cl-df__confirm { border-top: 1px solid var(--line); padding-top: 6px; }
.cl-df__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.cl-df__form { border: 1px solid var(--line); border-radius: 6px; padding: 10px; display: grid; gap: 4px; min-width: 0; }
.cl-df__itemfields { list-style: none; margin: 6px 0; padding: 0; display: grid; gap: 8px; }
.cl-df__itemfield { border-top: 1px solid var(--line); padding-top: 6px; display: grid; gap: 2px; min-width: 0; }
.cl-df__itemfield:first-child { border-top: 0; padding-top: 0; }
.cl-parts__kind { flex: none; font-size: 11px; letter-spacing: 0.02em; color: var(--fg-dim); border: 1px solid var(--line); border-radius: 4px; padding: 1px 5px; white-space: nowrap; }
.cl-repeat { display: grid; gap: 6px; }
.cl-repeat .cl-text, .cl-repeat .cl-dim { margin: 0; }
.cl-repeat__row { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; }
.cl-repeat__row .cl-field { flex: 1 1 160px; margin: 0; }
`;
