/**
 * Task contracts (experimental, local and synthetic): what a declared task must accomplish, independent of any
 * domain. A contract is developer-authored data; there is no designer-facing contract editor.
 *
 * Three things stay distinct:
 * - the task contract says what must be accomplished: its steps and what each step needs from a composition, its
 *   business preconditions, its tools, its consequential action, how it recovers and is cancelled, and the
 *   machine-checkable evidence that it was completed;
 * - a composition says how a reusable interface presents information and collects actions (its own schema and
 *   design rules, unchanged);
 * - the governed host decides whether an interaction is accepted (unchanged).
 *
 * Composition selection is explicit about how it works. A "fixed" step names one composition id and takes its
 * newest eligible version that meets the step; a "capability" step accepts any eligible composition whose declared
 * data, inputs and actions meet the step, and refuses when none does or when more than one different composition
 * does (the contract would not say which). Neither reads meaning: both compare declarations.
 */
import type { AgentCatalog, CompositionReference, DiscoveredComposition } from "./catalog";

type Json = Record<string, any>;
export type Tone = "ok" | "warn" | "bad";

/** What a step needs from a composition, checked against its agent-facing description. */
export interface StepRequirement {
  /** "fixed": exactly the named composition. "capability": any eligible composition meeting the declarations. */
  select: "fixed" | "capability";
  /** For a fixed step, the composition id. */
  composition?: string;
  /** For a capability step, a composition known to meet it: where the Library link points. Never used to select. */
  suggest?: string;
  /** The name a person knows this step by. */
  title: string;
  /** Data the agent fills (declared names). */
  data: string[];
  /** Inputs the person fills (declared names, and whether each must be private). */
  inputs?: Array<{ name: string; private?: boolean }>;
  actions: Array<{ name: string; carries?: string[]; sends?: string[]; consequential?: boolean }>;
}

/** A business precondition, checked by the task's tools and recorded when it does not hold. */
export interface Precondition {
  id: string;
  text: string;
}

/** A synthetic tool the task uses: what it reads and returns (never a private value). */
export interface ToolDeclaration {
  name: string;
  purpose: string;
  reads: string[];
  returns: string[];
}

/** A designer-facing test condition: one group of mutually exclusive options; the first is the default. */
export interface ConditionGroup {
  id: string;
  label: string;
  options: Array<{ id: string; label: string; detail: string }>;
}

/**
 * Evidence a completed task must have in its own run's trace. Each is checked against structured, redacted records:
 * - tool: a non-synthetic tool record of that tool, answered successfully, whose output has these values;
 * - action: an accepted, non-diagnostic action of that name on the composition the run used for that step, with the
 *   named inputs carried and not empty;
 * - commitment: the commitment of this run's accepted consequential action settled as succeeded, for the same entity.
 * `entity` names the business record the evidence is about, so evidence about another record never counts.
 */
export type CompletionRequirement =
  | { id: string; text: string; kind: "tool"; tool: string; where?: Record<string, string | number | boolean>; entity?: string; informational?: boolean }
  | { id: string; text: string; kind: "action"; step: string; action: string; carries?: string[]; entity?: string; informational?: boolean }
  | { id: string; text: string; kind: "commitment"; action: string; tool: string; entity?: string; informational?: boolean };

/** The declarative part of a task: what must be accomplished. */
export interface TaskContract {
  id: string;
  version: number;
  title: string;
  /** What the task is for, in one sentence. */
  purpose: string;
  /** The phrases that name this task. A request starts it only if it begins with one of them (decision J1). */
  phrases: string[];
  start: string;
  steps: Record<string, StepRequirement>;
  preconditions: Precondition[];
  tools: ToolDeclaration[];
  conditions: ConditionGroup[];
  /** The consequential action: confirmed before it runs, accepted once, settled by its outcome. */
  consequential: { action: string; tool: string; noun: string };
  /** How the task recovers: which actions cancel it before commitment, and what a failed outcome allows. */
  recovery: { cancel: string[]; afterFailure: "new-confirmation" };
  completion: { entity: string; requirements: CompletionRequirement[] };
  wording: {
    greeting: string;
    simulated: string;
    /** The fixtures a designer can type or choose, in one line, shown under Test conditions. */
    fixtures: string;
  };
}

// ---- Validation ---------------------------------------------------------------------------------------------

/** Whether a contract is internally coherent. Returns issues; empty when valid. Run over every declared task. */
export function validateContract(t: TaskContract, others: TaskContract[] = []): string[] {
  const out: string[] = [];
  const steps = Object.keys(t.steps);
  const tools = new Set(t.tools.map((x) => x.name));
  if (!/^[a-z][a-z0-9-]*$/.test(t.id)) out.push(`task id “${t.id}” is not a stable lower-case id`);
  if (!Number.isInteger(t.version) || t.version < 1) out.push("version must be a positive integer");
  if (!t.title.trim() || !t.purpose.trim()) out.push("title and purpose are required");
  if (t.phrases.length === 0) out.push("at least one phrase is required");
  for (const p of t.phrases) for (const o of others) if (o.id !== t.id && o.phrases.some((q) => q.toLowerCase() === p.toLowerCase())) out.push(`phrase “${p}” is also declared by “${o.id}”`);
  if (!steps.includes(t.start)) out.push(`start step “${t.start}” is not declared`);
  for (const [id, s] of Object.entries(t.steps)) {
    if (s.select === "fixed" && !s.composition) out.push(`step “${id}” is fixed but names no composition`);
    if (s.select === "capability" && s.composition) out.push(`step “${id}” selects by capability but names a composition (use suggest)`);
    if (s.actions.length === 0) out.push(`step “${id}” declares no action`);
  }
  const allActions = Object.values(t.steps).flatMap((s) => s.actions);
  const consequential = allActions.find((a) => a.name === t.consequential.action);
  if (!consequential?.consequential) out.push(`the consequential action “${t.consequential.action}” is not declared consequential in any step`);
  if (!tools.has(t.consequential.tool)) out.push(`the consequential tool “${t.consequential.tool}” is not declared`);
  for (const c of t.recovery.cancel) if (!allActions.some((a) => a.name === c)) out.push(`cancel action “${c}” is not declared in any step`);
  for (const g of t.conditions) if (g.options.length === 0) out.push(`condition “${g.id}” has no options`);
  const required = t.completion.requirements.filter((r) => !r.informational);
  if (required.length === 0) out.push("at least one completion requirement is required");
  if (!t.completion.requirements.some((r) => r.kind === "commitment" && !r.informational)) out.push("completion must require the consequential commitment's success");
  for (const r of t.completion.requirements) {
    if (r.kind === "tool" && !tools.has(r.tool)) out.push(`requirement “${r.id}” names an undeclared tool “${r.tool}”`);
    if (r.kind === "commitment" && !tools.has(r.tool)) out.push(`requirement “${r.id}” names an undeclared tool “${r.tool}”`);
    if (r.kind === "commitment" && r.action !== t.consequential.action) out.push(`requirement “${r.id}” is not about the consequential action`);
    if (r.kind === "action") {
      const step = t.steps[r.step];
      if (!step) out.push(`requirement “${r.id}” names an undeclared step “${r.step}”`);
      else if (!step.actions.some((a) => a.name === r.action)) out.push(`requirement “${r.id}”: step “${r.step}” declares no “${r.action}”`);
    }
  }
  return out;
}

/** The machine-readable form of a contract: declarations only, never behaviour. */
export function contractOf(t: TaskContract): Json {
  return {
    schema: "composer.task-contract/1",
    id: t.id,
    version: t.version,
    title: t.title,
    purpose: t.purpose,
    phrases: [...t.phrases],
    start: t.start,
    steps: structuredClone(t.steps),
    preconditions: structuredClone(t.preconditions),
    tools: structuredClone(t.tools),
    conditions: t.conditions.map((g) => ({ id: g.id, label: g.label, options: g.options.map((o) => o.id) })),
    consequential: { ...t.consequential },
    recovery: structuredClone(t.recovery),
    completion: structuredClone(t.completion),
  };
}

// ---- Matching (decision J1) ----------------------------------------------------------------------------------

const normalise = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

export type GoalMatch<T extends TaskContract = TaskContract> = { ok: true; task: T; phrase: string; remainder: string } | { ok: false; reason: string };

/**
 * A request names a task only if it begins with one of the task's declared phrases (after an optional "please"),
 * followed by the end of the request or a word boundary. The rest is returned unread. A request two tasks would
 * both claim is refused as ambiguous.
 */
export function matchGoal<T extends TaskContract>(text: string, tasks: T[]): GoalMatch<T> {
  const list = tasks.map((t) => `“${t.title}”`).join(", ");
  const said = normalise(text);
  if (!said) return { ok: false, reason: `Say which task to run: ${list}. Or choose one to start.` };
  const body = said.startsWith("please ") ? said.slice(7) : said;
  const hits: Array<{ task: T; phrase: string }> = [];
  for (const task of tasks)
    for (const p of task.phrases) {
      const phrase = normalise(p);
      if (body === phrase || body.startsWith(`${phrase} `)) {
        hits.push({ task, phrase });
        break;
      }
    }
  if (hits.length > 1) return { ok: false, reason: `That request names more than one scripted task (${hits.map((h) => `“${h.task.title}”`).join(", ")}), so nothing was started. Choose one to start.` };
  const hit = hits[0];
  if (!hit) return { ok: false, reason: `I can only run scripted tasks (${list}). This request does not begin with one, so nothing was started. I do not interpret other requests.` };
  const words = text.trim().split(/\s+/);
  const skip = (said.startsWith("please ") ? 1 : 0) + hit.phrase.split(" ").length;
  return { ok: true, task: hit.task, phrase: hit.phrase, remainder: words.slice(skip).join(" ").trim() };
}

/** The step a composition is used in (a fixed step naming it, or a capability step suggesting it). */
export function stepFor(task: TaskContract, composition: string): string | null {
  return Object.entries(task.steps).find(([, r]) => r.composition === composition || r.suggest === composition)?.[0] ?? null;
}

// ---- Selection ------------------------------------------------------------------------------------------------

/**
 * Why a description does not meet a step, as structured issues; empty when it does. Declarations only: each names
 * the task's own requirement (a declared data, input or action name), never anything the description or a caller
 * supplied. `unmet` is the same list in words; a server answers with these instead (S3).
 */
export type UnmetIssue =
  | { code: "no-data"; name: string }
  | { code: "no-input"; name: string }
  | { code: "input-not-private"; name: string }
  | { code: "no-action"; name: string }
  | { code: "not-carried"; action: string; name: string }
  | { code: "not-sent"; action: string; name: string }
  | { code: "not-consequential"; action: string };

export function unmetIssues(d: Pick<DiscoveredComposition, "data" | "inputs" | "actions">, req: StepRequirement): UnmetIssue[] {
  const out: UnmetIssue[] = [];
  const data = new Set(d.data.map((x) => x.name));
  for (const n of req.data) if (!data.has(n)) out.push({ code: "no-data", name: n });
  for (const i of req.inputs ?? []) {
    const found = d.inputs.find((x) => x.name === i.name);
    if (!found) out.push({ code: "no-input", name: i.name });
    else if (i.private && !found.private) out.push({ code: "input-not-private", name: i.name });
  }
  for (const a of req.actions) {
    const found = d.actions.find((x) => x.name === a.name);
    if (!found) {
      out.push({ code: "no-action", name: a.name });
      continue;
    }
    for (const c of a.carries ?? []) if (!found.carriesInputs.includes(c)) out.push({ code: "not-carried", action: a.name, name: c });
    for (const k of a.sends ?? []) if (!found.sends.includes(k)) out.push({ code: "not-sent", action: a.name, name: k });
    if (a.consequential && !found.consequential) out.push({ code: "not-consequential", action: a.name });
  }
  return out;
}

/** An issue in words. */
export function unmetText(u: UnmetIssue): string {
  switch (u.code) {
    case "no-data":
      return `it declares no “${u.name}” data`;
    case "no-input":
      return `it declares no “${u.name}” input`;
    case "input-not-private":
      return `its “${u.name}” input is not private`;
    case "no-action":
      return `it declares no “${u.name}” action`;
    case "not-carried":
      return `“${u.action}” does not carry “${u.name}”`;
    case "not-sent":
      return `“${u.action}” does not send “${u.name}”`;
    case "not-consequential":
      return `“${u.action}” is not declared consequential, so it would not be confirmed before it runs`;
  }
}

/** Why a description does not meet a step, in words; empty when it does. Declarations only. */
export function unmet(d: DiscoveredComposition, req: StepRequirement): string[] {
  return unmetIssues(d, req).map(unmetText);
}

export interface Candidate {
  reference: CompositionReference;
  title: string;
  meets: boolean;
  unmet: string[];
}

export type Selection =
  | { ok: true; chosen: DiscoveredComposition; why: string[]; considered: number; mode: "fixed" | "capability"; candidates: Candidate[] }
  | { ok: false; reason: string; considered: number; mode: "fixed" | "capability"; candidates: Candidate[]; unsuitable: Array<{ reference: CompositionReference; unmet: string[] }> };

/**
 * Choose the exact version a step uses, from the agent catalog only (eligible descriptions; never excluded versions
 * or their reasons). With a pinned reference only exactly that version may be used. When nothing meets the step,
 * the step cannot run, and nothing else is used in its place.
 */
export function selectFor(catalog: Pick<AgentCatalog, "compositions">, req: StepRequirement, title: string, pinned?: CompositionReference): Selection {
  const mode = req.select;
  const pool = mode === "fixed" ? catalog.compositions.filter((d) => d.reference.composition === req.composition) : catalog.compositions;
  const candidates: Candidate[] = pool.map((d) => ({ reference: d.reference, title: d.title, meets: unmet(d, req).length === 0, unmet: unmet(d, req) }));
  const unsuitable = candidates.filter((c) => !c.meets).map((c) => ({ reference: c.reference, unmet: c.unmet }));
  const fits = pool.filter((d) => unmet(d, req).length === 0).sort((a, b) => a.reference.composition.localeCompare(b.reference.composition) || b.reference.version - a.reference.version);
  const how = mode === "fixed" ? `the step names ${req.composition}` : "matched by its declared data, inputs and actions, not by meaning";
  if (pinned) {
    const exact = fits.find((d) => d.reference.composition === pinned.composition && d.reference.version === pinned.version && d.reference.definitionSha256 === pinned.definitionSha256);
    if (!exact) return { ok: false, mode, candidates, unsuitable, considered: pool.length, reason: `${title} v${pinned.version}, the version this run was started on, cannot be used by agents now, or no longer meets the task. No other version is used in its place.` };
    return { ok: true, mode, candidates, chosen: exact, considered: pool.length, why: [`you started the Playground on ${exact.title} v${pinned.version}`, how, ...meets(req)] };
  }
  const distinct = [...new Set(fits.map((d) => d.reference.composition))];
  if (distinct.length > 1)
    return { ok: false, mode, candidates, unsuitable, considered: pool.length, reason: `More than one composition meets this step (${distinct.join(", ")}). The task does not say which, so none is chosen.` };
  const chosen = fits[0];
  if (!chosen) {
    const reason =
      pool.length === 0
        ? mode === "fixed"
          ? `${title} has no version agents can use now, so this step cannot run. No other composition is used in its place.`
          : `No composition agents can use now declares what this step needs, so it cannot run.`
        : `No composition agents can use meets this step: ${unsuitable.slice(0, 4).map((u) => `${u.reference.composition} v${u.reference.version}: ${u.unmet.join("; ")}`).join(". ")}${unsuitable.length > 4 ? ". …" : ""}.`;
    return { ok: false, mode, candidates, unsuitable, considered: pool.length, reason };
  }
  const versions = fits.filter((d) => d.reference.composition === chosen.reference.composition).length;
  const why = [
    mode === "fixed"
      ? versions === 1
        ? `the only version of ${title} agents can use that meets this step`
        : `the newest of ${versions} versions of ${title} agents can use that meet this step`
      : `the only composition agents can use whose declarations meet this step (${pool.length} considered)`,
    how,
    ...meets(req),
  ];
  return { ok: true, mode, candidates, chosen, why, considered: pool.length };
}

function meets(req: StepRequirement): string[] {
  return [
    ...(req.inputs ?? []).map((i) => `declares the “${i.name}” input${i.private ? ", private" : ""}`),
    ...req.actions.map((a) => `declares “${a.name}”${a.carries?.length ? `, carrying ${a.carries.join(", ")}` : ""}${a.sends?.length ? `, sending ${a.sends.join(", ")}` : ""}${a.consequential ? ", confirmed before it runs" : ""}`),
  ];
}
