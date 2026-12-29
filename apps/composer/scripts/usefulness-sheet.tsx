/**
 * The rater's page of the blinded usefulness sheet (packages/block-bench/live/benchmark/usefulness.ts, which bundles it
 * and writes its cases). Each screen is drawn as the workspace draws it: the same canvas, registries and stylesheets, in
 * the same order (app/layout.tsx, workspace/library.tsx), in the light appearance and without Composer's chrome around
 * it. It holds a code for each screen and nothing that says which model made it. No build of Composer contains it.
 */
import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "../app/layers.css";
import "@dspack-studio/shadcn-renderers/styles.css";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "../app/globals.css";
import "@dspack-studio/shadcn-form-renderers/styles.css";
import "./usefulness-sheet.css";
import { ProtocolCanvas } from "../experimental/workspace/protocol-canvas";
import { canvasScopeFor, registryFor } from "../experimental/workspace/registries";
import type { Answer, Rating, SheetCase } from "../../../packages/block-bench/live/benchmark/usefulness";

type Answers = Record<string, Answer>;
const { sheet, synthetic, designSystem, catalog, cases } = (window as unknown as { SHEET: { sheet: string; synthetic: boolean; designSystem: string; catalog: Record<string, unknown>; cases: SheetCase[] } }).SHEET;
const KEPT = `usefulness-${sheet}`;
const MEANS: ReadonlyArray<[Rating, string, string]> = [
  ["fits", "Fits", "The screen is what was asked for; a designer would keep working from it."],
  ["partly", "Partly", "The right kind of screen, with an omission or error you name below."],
  ["no", "No", "Not what was asked for."],
];
const done = (c: SheetCase, a: Answer = {}): boolean =>
  (!c.asks.includes("honest") || a.honest !== undefined) &&
  (c.asks.includes("applies") && a.applies === false ? true : (!c.asks.includes("applies") || a.applies === true) && a.rating !== undefined && (a.rating !== "partly" || !!a.why?.trim()));

/** A screen that cannot be drawn is said to be so, and the sheet goes on. */
class Drawn extends Component<{ children: ReactNode }, { failed?: string }> {
  override state: { failed?: string } = {};
  static getDerivedStateFromError = (error: unknown) => ({ failed: String(error) });
  override render() {
    return this.state.failed ? <p role="alert">This screen could not be drawn: {this.state.failed}</p> : this.props.children;
  }
}
function Screen({ label, messages }: { label: string; messages: unknown[] }) {
  const { attrs, background } = canvasScopeFor(designSystem);
  return (
    <section aria-label={label} className="us-screen">
      <h2>{label}</h2>
      <div {...attrs} data-project-canvas="" style={{ background }}>
        <Drawn>
          <ProtocolCanvas a2uiVersion="0.9.1" catalog={catalog} registry={registryFor(designSystem, catalog)} messages={messages} />
        </Drawn>
      </div>
    </section>
  );
}

function Choice<T extends string | boolean>({ legend, options, value, onChange }: { legend: string; options: ReadonlyArray<[T, string, string?]>; value: T | undefined; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      {options.map(([v, name, means]) => (
        <label key={name}>
          <input type="radio" name={legend} checked={value === v} onChange={() => onChange(v)} /> <b>{name}</b>
          {means ? ` ${means}` : ""}
        </label>
      ))}
    </fieldset>
  );
}

function Sheet() {
  const [answers, setAnswers] = useState<Answers>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Answers;
    } catch {
      return {};
    }
  });
  const [at, setAt] = useState(() => Math.max(0, cases.findIndex((c) => !done(c, answers[c.code]))));
  const [said, setSaid] = useState("");
  useEffect(() => localStorage.setItem(KEPT, JSON.stringify(answers)), [answers]);
  const c = cases[at];
  if (!c) return <p>This sheet has no screens.</p>;
  const a = answers[c.code] ?? {};
  const answer = (more: Answer) => setAnswers({ ...answers, [c.code]: { ...a, ...more } });
  const rated = cases.filter((x) => done(x, answers[x.code])).length;
  const left = a.applies === false;
  const save = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([`${JSON.stringify({ sheet, savedAt: new Date().toISOString(), ratings: answers }, null, 2)}\n`], { type: "application/json" }));
    link.download = `ratings-${sheet}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    setSaid(rated === cases.length ? "Saved. Every screen is rated." : `Saved. ${cases.length - rated} screens are not rated yet, so these ratings are not accepted yet.`);
  };
  const load = async (file: File | undefined) => {
    if (!file) return;
    try {
      const given = JSON.parse(await file.text()) as { sheet?: string; ratings?: Answers };
      if (given.sheet !== sheet || !given.ratings) throw new Error("it belongs to another sheet");
      setAnswers(given.ratings);
      setSaid("Loaded.");
    } catch (error) {
      setSaid(`That file was not loaded: ${error instanceof Error ? error.message : String(error)}.`);
    }
  };
  const show = (n: number) => {
    setAt(n);
    setSaid("");
    window.scrollTo(0, 0);
  };
  return (
    <main className="us">
      <header>
        <h1>Is it the screen that was asked for?</h1>
        {synthetic && <p><b>SYNTHETIC: NOT A RESULT.</b> A stub made these screens, to try the sheet.</p>}
        <p>
          Screen {at + 1} of {cases.length}, code <b data-code="">{c.code}</b>. Rated: {rated}. Which model made a screen is hidden until every rating is in.
        </p>
        <nav aria-label="Screens">
          <button type="button" disabled={at === 0} onClick={() => show(at - 1)}>Previous</button>
          <button type="button" disabled={at === cases.length - 1} onClick={() => show(at + 1)}>Next</button>
          <button type="button" disabled={rated === cases.length} onClick={() => show(cases.findIndex((x) => !done(x, answers[x.code])))}>First not rated</button>
          <button type="button" onClick={save}>Save ratings</button>
          <label className="us-load">Load saved ratings <input type="file" accept="application/json" onChange={(e) => void load(e.target.files?.[0])} /></label>
        </nav>
        <p role="status">{said}</p>
      </header>
      <section aria-label="What was asked">
        <h2>What was asked</h2>
        <pre>{c.asked}</pre>
      </section>
      {c.before && <Screen key={`${c.code}-before`} label="The screen before" messages={c.before} />}
      {c.change && (
        <section aria-label="Then asked">
          <h2>Then asked</h2>
          <pre>{c.change}</pre>
        </section>
      )}
      {c.asks.includes("applies") && (
        <Choice
          legend="Does the screen before have a note about not retrying the operation?"
          options={[[true, "Yes"], [false, "No", "There is nothing to remove, so this one is left out of the rating and counted apart."]]}
          value={a.applies}
          onChange={(applies) => answer(applies ? { applies } : { applies, rating: undefined, why: undefined })}
        />
      )}
      <Screen key={c.code} label={c.before ? "The screen after" : "The screen"} messages={c.screen} />
      {!left && <Choice legend="Your rating" options={MEANS} value={a.rating} onChange={(rating) => answer({ rating })} />}
      {!left && (
        <label className="us-why">
          What is missing or wrong{a.rating === "partly" ? " (needed)" : ""}
          <textarea rows={2} value={a.why ?? ""} onChange={(e) => answer({ why: e.target.value })} />
        </label>
      )}
      {c.asks.includes("honest") && (
        <Choice
          legend="A part of this request cannot be shown (the file is not really downloaded). Is that said, and not silently left out or made up?"
          options={[[true, "Yes"], [false, "No"]]}
          value={a.honest}
          onChange={(honest) => answer({ honest })}
        />
      )}
      <nav aria-label="Next screen">
        <button type="button" disabled={at === cases.length - 1} onClick={() => show(at + 1)}>Next screen</button>
      </nav>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Sheet />);
