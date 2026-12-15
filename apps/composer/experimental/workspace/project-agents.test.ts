/**
 * A5 (docs/repositioning/d1-publication/functional/A5.md): an own project's Agents and its governed simulation.
 *
 * Written before the implementation, against a stub (project-agents.ts) and the discovery that already exists. The
 * discovery tests here exercise a project's own context (its library, checks and authority), never the Sample's: some
 * pass at the baseline, because discovery is context-generic (R1); they are kept as the evidence that it is reused
 * unchanged. The tests of what A5 adds fail first.
 */
import { REDACTED, validateInstanceInput, type CompositionDefinition, type Host } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installedToolchain } from "../../lib/toolchain.mjs";
import { approveVersion } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { scopedStore, type WorkspaceContext } from "./context";
import { authorizeReference, discover, resolve, type DiscoveryContext } from "./discovery";
import { CONSEQUENTIAL, CONSEQUENTIAL_DESCRIBED, EXAMPLES_ARE_YOURS, FORM_KNOWS_MORE, NOT_A_WITHDRAWAL, NO_MODEL, PARAMETERS_IN_DATA, PARAMETERS_SET, PRESSED_ON_EARLIER, SET_ASIDE, SIMULATION_BANNER, UNREADABLE_CHECKING, UNREADABLE_SHOWING, YOU_CHOOSE, cardPath, describedInWords, purposeBeyond, examplesOffered, fillIssues, madeFromWords, reasonPath, refusalSaid, wouldSend } from "./project-agents";
import { bindingFor, checkVersion, governorFor, hostFor, loadLibrary, type LoadedLibrary, type VersionCheck } from "./runtime";
import { writeRecord, type KeyValueStore } from "./storage";
import { withdrawApproval } from "./withdrawal";

type Json = Record<string, any>;

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_COMPOSER_TOOLCHAIN", JSON.stringify(installedToolchain()));
});

function memory(): KeyValueStore & { data: Map<string, string>; length: number; key(i: number): string | null; removeItem(k: string): void } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

const ASTRYX: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000001", name: "Consultations", referenceId: "astryx" };
const ASTRYX_OTHER: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000003", name: "Another", referenceId: "astryx" };
const SHADCN: WorkspaceContext = { kind: "project", id: "a5000000-0000-4000-8000-000000000002", name: "Imports", referenceId: "shadcn" };

/** Astryx: a heading, a repeated row that joins each slot's time with an optional venue, and a true-or-false field nothing reads. */
const SLOTS = (): CompositionDefinition =>
  ({
    id: "open-slots",
    version: 1,
    status: "draft",
    name: "Open slots",
    summary: "The open slots for a consultation, where each is held.",
    parameters: [],
    data: [
      { name: "heading", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "slots", type: "array", required: true, maxItems: 20, items: { type: "object", props: [{ name: "time", type: "string", required: true, minLength: 1, maxLength: 80 }] } },
      { name: "remote", type: "boolean" },
      { name: "venue", type: "string", maxLength: 80 },
    ],
    inputs: [],
    actions: [],
    states: [
      {
        id: "start",
        purpose: "scheduling",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "text", id: "title", props: { type: "display-3" }, text: { $prop: "heading" } },
            { $each: "slots", as: "slot", children: [{ component: "card", children: [{ component: "text", text: { $concat: [{ $prop: "slot.time" }, " at ", { $prop: "venue" }] } }] }] },
          ],
        },
      },
    ],
    scenarios: [
      { id: "two-slots", title: "Two slots", data: { heading: "Open slots", slots: [{ time: "Tuesday 10:00" }, { time: "Friday 09:30" }], venue: "Room 2" }, expect: "ok" },
      { id: "no-slots", title: "No slots", data: { heading: "Nothing open", slots: [] }, expect: "ok" },
    ],
  }) as unknown as CompositionDefinition;

/** shadcn/ui: an import run's name and its rejected rows, and one consequential action. */
const IMPORT = (): CompositionDefinition =>
  ({
    id: "import-status",
    version: 1,
    status: "draft",
    name: "Import status",
    summary: "How an import run went, and a way to retry its rejected rows.",
    parameters: [],
    data: [
      { name: "runName", type: "string", required: true, minLength: 1, maxLength: 80 },
      { name: "rejected", type: "integer", required: true, minimum: 0, maximum: 100000 },
    ],
    inputs: [],
    actions: [{ name: "retry", node: "retry", states: ["start"], consequential: true }],
    states: [
      {
        id: "start",
        purpose: "status-feedback",
        guard: { always: true },
        template: {
          component: "card",
          children: [
            { component: "card-header", children: [{ component: "card-title", text: { $prop: "runName" } }] },
            { component: "card-content", children: [{ component: "alert", children: [{ component: "alert-title", text: { $concat: [{ $prop: "rejected" }, " rows rejected"] } }] }] },
            { component: "card-footer", children: [{ component: "button", id: "retry", text: "Retry rejected rows" }] },
          ],
        },
      },
    ],
    scenarios: [{ id: "march", title: "March run", data: { runName: "March customers", rejected: 12 }, expect: "ok" }],
  }) as unknown as CompositionDefinition;

/** A device and a project on it: its own scoped store and its own authority. */
interface Project {
  context: WorkspaceContext;
  store: KeyValueStore;
  shared: ReturnType<typeof sharedMemory>;
}
const projectOn = (base: ReturnType<typeof memory>, context: WorkspaceContext): Project => ({ context, store: scopedStore(base, context) as KeyValueStore, shared: sharedMemory() });

async function load(p: Project): Promise<LoadedLibrary> {
  return loadLibrary(p.store, { binding: bindingFor(p.context) });
}

/** The project's discovery context, as its workspace builds it: one host and check per version, at one A2UI version. */
async function contextOf(p: Project, loaded: LoadedLibrary, messageVersion: "0.9.1" | "1.0" = "0.9.1"): Promise<DiscoveryContext> {
  const governor = await governorFor("none", undefined, messageVersion, bindingFor(p.context));
  const hosts = new Map<string, Host>();
  const checks = new Map<string, VersionCheck>();
  for (const e of loaded.library.entries)
    for (const v of e.versions) {
      const check = await checkVersion(governor, v, null);
      checks.set(`${v.id}@${v.version}`, check);
      hosts.set(`${v.id}@${v.version}`, await hostFor(governor, check));
    }
  return { loaded, hosts, checks, governor, authority: memoryAuthority(p.shared), approvalGen: new Map([...hosts.keys()].map((k) => [k, p.shared.record.generation])) };
}

/** Write drafts into a project, as authoring does, and approve the ones named at an A2UI version, as a person does. */
async function withDrafts(p: Project, drafts: CompositionDefinition[], approve: string[] = [], messageVersion: "0.9.1" | "1.0" = "0.9.1"): Promise<LoadedLibrary> {
  expect(writeRecord("drafts", { drafts: drafts as never }, p.store).ok).toBe(true);
  let loaded = await load(p);
  expect(loaded.issues).toEqual([]);
  const governor = await governorFor("none", undefined, messageVersion, bindingFor(p.context));
  for (const id of approve) {
    const draft = loaded.library.get(id, 1)!;
    const r = await approveVersion(loaded, governor, id, 1, await checkVersion(governor, draft, null), p.store, memoryAuthority(p.shared));
    if (!r.ok) throw new Error(`${id}: ${r.reason}`);
    loaded = r.loaded;
  }
  return loaded;
}
const refs = (r: Array<{ reference: { composition: string; version: number } }>) => r.map((x) => `${x.reference.composition}@${x.reference.version}`);

/* --------------------------------------------- What A5 says --------------------------------------------- */

describe("A5: the simulation's fixed words", () => {
  it("names itself an agent simulation on this device that sends nothing, and says the designer chooses (PROJECT-AGENTS 3.3)", () => {
    expect(SIMULATION_BANNER).toBe("Agent simulation · on this device · nothing is sent.");
    expect(YOU_CHOOSE).toBe("In this simulation you choose. An agent would choose from these descriptions.");
    expect(NO_MODEL).toMatch(/No model/);
    expect(CONSEQUENTIAL).toBe("An agent can’t commit this from a composition alone. A task decides it, after a confirmation step.");
    for (const s of [SIMULATION_BANNER, YOU_CHOOSE, NO_MODEL, CONSEQUENTIAL]) expect(s).not.toMatch(/\bpublish(ed)?\b|\blive\b|an agent used/i);
  });
});

describe("A5: where each reason is addressed", () => {
  const r = (kind: Json["kind"], text = "t") => ({ kind, text }) as never;
  it("a reason the project can address opens where it is addressed; one it cannot has no path, and says so", () => {
    expect(reasonPath(r("status"), "draft").place).toBe("checks");
    expect(reasonPath(r("checks"), "draft").place).toBe("checks");
    expect(reasonPath(r("stale"), "approved").place).toBe("checks");
    expect(reasonPath(r("withdrawn"), "approved").place).toBe("checks");
    expect(reasonPath(r("protocol"), "approved").place).toBe("checks");
    expect(reasonPath(r("intent"), "draft").place).toBe("examples");
    expect(reasonPath(r("promotion"), "draft").place).toBe("design");
    expect(reasonPath(r("safety", "A password field is drawn as plain text."), "draft").place).toBe("design");
    // An approved version is never changed: a safety fix is a new draft.
    expect(reasonPath(r("safety", "A password field is drawn as plain text."), "approved").words).toMatch(/new draft/);
    // R22: a private value is not something a designer can fix for agents. No path is invented.
    const priv = reasonPath(r("safety", "It asks for a private value (member number). Agents can't be offered screens that do."), "approved");
    expect(priv.place).toBeNull();
    // A5 corrections (S4): device-local simulation and an authority's agents said apart; no masking advice (R22).
    expect(priv.words).toBe("Nothing in this project makes this version available to an authority’s agents. The authority does not offer compositions that request private values.");
    expect(priv.words).not.toMatch(/mask|hide|never offered a screen/i);
    expect(reasonPath(r("authority"), "approved").place).toBeNull();
  });
  it("a card's one way forward is the first reason with a place; none when no reason has one", () => {
    expect(cardPath([r("safety", "It asks for a private value (x). Agents can't be offered screens that do."), r("protocol")], "approved")).toMatchObject({ place: "checks" });
    expect(cardPath([r("authority")], "approved")).toBeNull();
    expect(cardPath([r("status"), r("intent")], "draft")?.label).toMatch(/Checks/);
  });
});

describe("A5 corrections: what the simulation says about consequence, parameters and what an agent is told (S3, S6, S2)", () => {
  it("S3: a consequential action is described without claiming a confirmation or a commitment", () => {
    expect(CONSEQUENTIAL_DESCRIBED).toBe("Consequential: an agent cannot commit this from a composition alone.");
    expect(CONSEQUENTIAL_DESCRIBED).not.toMatch(/asks for confirmation|commits something/);
    // The press note's words are kept as they were (PROJECT-AGENTS 3.3).
    expect(CONSEQUENTIAL).toBe("An agent can’t commit this from a composition alone. A task decides it, after a confirmation step.");
  });

  it("S6: parameters are said apart from the data an agent supplies; the machine-readable description is left as discovery gives it", () => {
    const d = {
      reference: { composition: "notice", version: 1, definitionSha256: "x" },
      title: "Notice",
      purpose: "A notice.",
      compatibility: {},
      data: [
        { name: "title", type: "string", required: false },
        { name: "headline", type: "string", required: true },
      ],
      inputs: [],
      actions: [],
      states: [{ id: "start", purpose: "status-feedback", shownWhen: "always" }],
    } as never;
    const words = describedInWords(d, ["title"]);
    expect(words.data.map((f) => f.name)).toEqual(["headline"]);
    expect(words.parameters).toEqual([{ name: "title", label: "Title", kind: "Text" }]);
    // Without parameters, nothing is moved.
    expect(describedInWords(d).data.map((f) => f.name)).toEqual(["title", "headline"]);
    expect(describedInWords(d).parameters ?? []).toEqual([]);
    expect(PARAMETERS_SET).toMatch(/not supplied by an agent/);
    expect(PARAMETERS_SET).toMatch(/declared default/);
    expect(PARAMETERS_IN_DATA).toMatch(/machine-readable description/);
  });

  it("S6: step 3 says the form knows the full definition, and that its examples are the designer's own", () => {
    expect(FORM_KNOWS_MORE).toBe("This form uses your full composition definition, including item fields and value limits. An agent currently receives a more limited description, shown in step 1.");
    expect(EXAMPLES_ARE_YOURS).toMatch(/your composition’s own examples/);
    expect(EXAMPLES_ARE_YOURS).toMatch(/not part of what an agent receives/);
  });

  it("S2: an operational failure is said as one, never as a withdrawal or a refusal; a set-aside showing and a press on earlier data are said", () => {
    expect(NOT_A_WITHDRAWAL).toMatch(/not a withdrawal or a refusal/);
    expect(UNREADABLE_CHECKING).toMatch(/approvals could not be read/);
    expect(UNREADABLE_SHOWING).toMatch(/could not be read/);
    for (const w of [UNREADABLE_CHECKING, UNREADABLE_SHOWING]) expect(w).not.toMatch(/withdrawn|refused/i);
    expect(SET_ASIDE).toMatch(/set aside/);
    expect(SET_ASIDE).toMatch(/Show it again/);
    expect(PRESSED_ON_EARLIER).toMatch(/earlier data/);
  });
});

describe("A5: a card's purpose line", () => {
  // Added after the first browser run (A5.md, section 8): a converted screen's name is often its prompt, so the card said
  // it twice. Presentation only: the description an agent receives is unchanged.
  it("is the purpose, unless it only repeats the name", () => {
    expect(purposeBeyond("Signup form asking for name and email", "a signup form asking for name and email")).toBeNull();
    expect(purposeBeyond("Sign up", "A card stating the ask, two labeled fields.")).toBe("A card stating the ask, two labeled fields.");
    expect(purposeBeyond("Open slots", "")).toBeNull();
    expect(purposeBeyond("Open slots", undefined)).toBeNull();
  });
});

describe("A5: what an agent finds, in words", () => {
  it("says the agent-facing description and nothing more: kinds, required, states and actions; no example values", async () => {
    const base = memory();
    const p = projectOn(base, ASTRYX);
    const loaded = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const ctx = await contextOf(p, loaded);
    const d = (await discover(ctx, { examples: true })).eligible[0]!;
    expect(d.examples?.length).toBeGreaterThan(0);
    const w = describedInWords(d);
    expect(w).toMatchObject({ title: "Open slots", purpose: "The open slots for a consultation, where each is held.", version: 1 });
    expect(w.data).toEqual([
      { name: "heading", label: "Heading", kind: "Text", required: true },
      { name: "slots", label: "Slots", kind: "List of items", required: true },
      { name: "remote", label: "Remote", kind: "True or false", required: false },
      { name: "venue", label: "Venue", kind: "Text", required: false },
    ]);
    expect(w.states).toEqual([{ id: "start", label: "Start", purpose: "scheduling", when: "Always" }]);
    // Never a value from the examples, even when the description was asked for with them.
    expect(JSON.stringify(w)).not.toContain("Tuesday 10:00");
    expect(JSON.stringify(w)).not.toContain("Room 2");
  });
  it("an action by name, what it sends and whether it is consequential; a private input by name and kind, never a value", () => {
    const d = {
      reference: { composition: "x", version: 2, definitionSha256: "f".repeat(64) },
      title: "Sign in",
      purpose: "Sign in to continue.",
      compatibility: {} as never,
      data: [{ name: "invitedBy", type: "string", required: false, description: "Who invited them" }],
      inputs: [{ name: "memberNumber", kind: "text", required: true, private: true }],
      actions: [{ name: "submit", sentFrom: ["start"], sends: ["plan"], carriesInputs: ["memberNumber"], consequential: false, intendedNext: [] }, { name: "pay-now", sentFrom: ["confirm"], sends: [], carriesInputs: [], consequential: true, intendedNext: [] }],
      states: [{ id: "confirm", title: "Confirm", purpose: "transactional-review", shownWhen: "'plan' is present" }],
    };
    const w = describedInWords(d as never);
    expect(w.data[0]).toEqual({ name: "invitedBy", label: "Invited by", kind: "Text", required: false, description: "Who invited them" });
    expect(w.inputs).toEqual([{ name: "memberNumber", label: "Member number", kind: "Text", required: true, private: true }]);
    expect(w.actions).toEqual([
      { name: "submit", label: "Submit", sends: ["plan"], carries: ["memberNumber"], from: ["start"], consequential: false },
      { name: "pay-now", label: "Pay now", sends: [], carries: [], from: ["confirm"], consequential: true },
    ]);
    expect(w.states).toEqual([{ id: "confirm", label: "Confirm", purpose: "transactional-review", when: "When “plan” is given" }]);
  });
});

describe("A5: filling it with the composition's own examples", () => {
  it("offers every example of the composition, and names one expected to be refused", () => {
    const c = SLOTS();
    c.scenarios.push({ id: "too-long", data: { heading: "x".repeat(81), slots: [] }, expect: "refused", refusedBy: "data" } as never);
    const offered = examplesOffered(c);
    expect(offered.map((o) => [o.id, o.label, o.expect])).toEqual([
      ["two-slots", "Two slots", "ok"],
      ["no-slots", "No slots", "ok"],
      ["too-long", "Too long (expected to be refused)", "refused"],
    ]);
    // A copy: changing it never changes the definition.
    offered[0]!.data.heading = "changed";
    expect(c.scenarios[0]!.data.heading).toBe("Open slots");
  });
  it("valid declared data has no issue; data that does not fit is said in the data checks' own words", () => {
    const c = SLOTS();
    expect(fillIssues(c, { heading: "Open", slots: [] })).toEqual([]);
    expect(fillIssues(c, { heading: "Open", slots: [], remote: true, venue: "Room 2" })).toEqual([]);
    expect(fillIssues(c, { slots: [] })).toEqual(["Heading: is required"]);
    expect(fillIssues(c, { heading: "x".repeat(81), slots: [] })).toEqual(["Heading: is longer than 80 characters"]);
    expect(fillIssues(c, { heading: "Open", slots: [{ time: "" }] })).toEqual(["Slots, item 1, time: is empty; it needs some text"]);
    expect(fillIssues(IMPORT(), { runName: "March", rejected: 1.5 })).toEqual(["Rejected: needs a whole number"]);
    // A field the composition does not declare (the form never offers one): the existing words, unchanged.
    expect(fillIssues(c, { heading: "Open", slots: [], extra: 1 })).toContain("Extra: “extra” is not one of this composition's fields");
  });
});

describe("A5: a refusal, in the Library's words", () => {
  const lead = (rule: string | undefined) => (rule === "rule.x" ? "A rule says no." : null);
  it("data that does not fit, a text that needs a missing optional value, a design rule, and a reference no longer usable", () => {
    const c = SLOTS();
    expect(refusalSaid(c, { data: {} }, { code: "refused", stage: "data", reason: "data: $.heading: required" }, lead)).toEqual({ title: "Not shown: this data does not fit the composition", lines: ["Heading: is required"] });
    const input = { data: { heading: "Open", slots: [{ time: "Tuesday 10:00" }] } };
    // An expander refusal that is not a missing value is not said as one (the real one is below, from the host).
    expect(refusalSaid(c, input, { code: "refused", stage: "expand", reason: "expand failed: something else" }, lead).title).toBe("Not shown: it breaks a design rule");
    expect(refusalSaid(c, input, { code: "refused", stage: "lint", rule: "rule.x", reason: "lint" }, lead)).toEqual({ title: "Not shown: it breaks a design rule", lines: ["A rule says no."] });
    const gone = refusalSaid(c, input, { code: "ineligible", reason: "Open slots v1 is not eligible for agents now", reasons: [{ kind: "withdrawn", text: "Its approval is withdrawn on this device." }] }, lead);
    expect(gone.title).toBe("Refused: Open slots v1 is no longer usable by agents on this device");
    expect(gone.lines).toEqual(["Its approval is withdrawn on this device.", "No other version is used in its place."]);
    expect(refusalSaid(c, input, { code: "unknown", reason: "there is no open-slots v1 here; no other version is used in its place" }, lead).title).toMatch(/^Refused: /);
  });
});

describe("A5: what an action would send", () => {
  it("says the action and what it carries; a private value is replaced before anything is said", () => {
    const c = { ...SLOTS(), inputs: [{ name: "memberNumber", node: "member", kind: "text", maxLength: 20, sensitive: true }, { name: "email", node: "email", kind: "text", maxLength: 80 }], actions: [{ name: "submit", node: "go", states: ["start"], carries: ["memberNumber", "email"] }] } as unknown as CompositionDefinition;
    const w = wouldSend(c, { name: "submit", surfaceId: "s", sourceComponentId: "go", context: { memberNumber: "12345678", email: "ada@example.com" } }, "Sign up");
    expect(w.context).toEqual({ memberNumber: REDACTED, email: "ada@example.com" });
    expect(w.words).toBe("Pressing “Sign up” would send “submit” with member number (private, not shown) and email.");
    expect(JSON.stringify(w)).not.toContain("12345678");
    expect(w.consequential).toBe(false);
  });
  it("a consequential action says a composition alone cannot commit it", () => {
    const w = wouldSend(IMPORT(), { name: "retry", surfaceId: "s", sourceComponentId: "retry", context: {} }, "Retry rejected rows");
    expect(w.consequential).toBe(true);
    expect(w.words).toBe("Pressing “Retry rejected rows” would send “retry”, with nothing else.");
  });
});

describe("A5: where it came from is the designer's own note", () => {
  it("names the screen and the day, and says agents are not told it", () => {
    expect(madeFromWords("Sign up", "14 Dec 2026")).toBe("Made from your screen “Sign up” on 14 Dec 2026, on this device.");
  });
});

/* -------------------------------- Discovery in a project's own context (R1) -------------------------------- */

describe("A5: an own project's discovery", () => {
  it("Astryx: a draft is excluded for being a draft; once approved at the A2UI version in use, the exact version is eligible", async () => {
    const p = projectOn(memory(), ASTRYX);
    const draftOnly = await withDrafts(p, [SLOTS()]);
    const before = await discover(await contextOf(p, draftOnly));
    expect(refs(before.eligible)).toEqual([]);
    expect(before.excluded.map((x) => [x.reference.composition, x.status, x.reasons.map((r) => r.kind)])).toEqual([["open-slots", "draft", ["status"]]]);
    const q = projectOn(memory(), ASTRYX);
    const loaded = await withDrafts(q, [SLOTS()], ["open-slots"]);
    expect(loaded.library.get("open-slots", 1)!.status).toBe("approved");
    const after = await discover(await contextOf(q, loaded));
    expect(refs(after.eligible)).toEqual(["open-slots@1"]);
    expect(after).toMatchObject({ scope: "local-synthetic", published: false });
  });

  it("shadcn/ui: the same, with its own binding; an unused data field is not a reason", async () => {
    const p = projectOn(memory(), SHADCN);
    const c = IMPORT();
    (c.data as Json[]).push({ name: "archived", type: "boolean" });
    const loaded = await withDrafts(p, [c], ["import-status"]);
    const d = await discover(await contextOf(p, loaded));
    expect(refs(d.eligible)).toEqual(["import-status@1"]);
    expect(d.excluded).toEqual([]);
  });

  it("an approval at A2UI 0.9.1 does not make it eligible at 1.0, and the other way round (wrong-protocol approval)", async () => {
    const p = projectOn(memory(), ASTRYX);
    const loaded = await withDrafts(p, [SLOTS()], ["open-slots"], "0.9.1");
    expect(refs((await discover(await contextOf(p, loaded, "0.9.1"))).eligible)).toEqual(["open-slots@1"]);
    const at10 = await discover(await contextOf(p, loaded, "1.0"));
    expect(refs(at10.eligible)).toEqual([]);
    expect(at10.excluded[0]!.reasons.map((r) => r.kind)).toEqual(["protocol"]);
    const q = projectOn(memory(), SHADCN);
    const l2 = await withDrafts(q, [IMPORT()], ["import-status"], "1.0");
    expect(refs((await discover(await contextOf(q, l2, "1.0"))).eligible)).toEqual(["import-status@1"]);
    expect((await discover(await contextOf(q, l2, "0.9.1"))).excluded[0]!.reasons.map((r) => r.kind)).toEqual(["protocol"]);
  });

  it("several eligible compositions are all listed; another project's are not, even on the same device", async () => {
    const base = memory();
    const p = projectOn(base, ASTRYX);
    const second = { ...SLOTS(), id: "more-slots", name: "More slots" } as CompositionDefinition;
    const loaded = await withDrafts(p, [SLOTS(), second], ["open-slots", "more-slots"]);
    expect(refs((await discover(await contextOf(p, loaded))).eligible).sort()).toEqual(["more-slots@1", "open-slots@1"]);
    const other = projectOn(base, ASTRYX_OTHER);
    const theirs = await load(other);
    const d = await discover(await contextOf(other, theirs));
    expect(d.eligible).toEqual([]);
    expect(d.excluded).toEqual([]);
    // The first project's records are under its own prefix only.
    expect([...base.data.keys()].every((k) => k.includes(`project.${ASTRYX.id}.`) || !k.includes("project."))).toBe(true);
  });

  it("a withdrawal is reflected on the next evaluation; the exact reference is refused, and no other version is used", async () => {
    const p = projectOn(memory(), ASTRYX);
    const loaded = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const ctx = await contextOf(p, loaded);
    const [found] = (await discover(ctx)).eligible;
    const w = await withdrawApproval({ definition: loaded.library.get("open-slots", 1)!, host: ctx.hosts.get("open-slots@1")!, authority: ctx.authority, origin: "device" });
    expect(w.ok).toBe(true);
    const after = await discover(ctx);
    expect(after.eligible).toEqual([]);
    expect(after.excluded[0]!.reasons.map((r) => r.kind)).toContain("withdrawn");
    const auth = await authorizeReference(ctx, found!.reference);
    expect(auth).toMatchObject({ ok: false, code: "ineligible" });
    const r = await resolve(ctx, found!.reference, { data: { heading: "Open", slots: [] } });
    expect(r).toMatchObject({ ok: false, code: "ineligible" });
    // A version that is not here, and a definition that does not hash as referenced: refused, never substituted.
    expect(await resolve(ctx, { ...found!.reference, version: 2 }, { data: {} })).toMatchObject({ ok: false, code: "unknown" });
    expect(await resolve(ctx, { ...found!.reference, definitionSha256: "0".repeat(64) }, { data: {} })).toMatchObject({ ok: false, code: "altered" });
  });
});

describe("A5: resolving an exact version with declared data, through the governed host", () => {
  it("valid data is drawn; a populated and an empty list both draw; nothing about the approvals or the definitions changes", async () => {
    const p = projectOn(memory(), ASTRYX);
    const loaded = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const ctx = await contextOf(p, loaded);
    const before = { record: JSON.stringify(p.shared.record), defs: JSON.stringify(loaded.library.entries) };
    const [found] = (await discover(ctx)).eligible;
    const full = await resolve(ctx, found!.reference, { data: { heading: "Open slots", slots: [{ time: "Tuesday 10:00" }, { time: "Friday 09:30" }], venue: "Room 2" } });
    expect(full.ok).toBe(true);
    expect(JSON.stringify(full)).toContain("Tuesday 10:00 at Room 2");
    const empty = await resolve(ctx, found!.reference, { data: { heading: "Nothing open", slots: [] } });
    expect(empty.ok).toBe(true);
    expect(JSON.stringify(empty)).not.toContain(" at ");
    expect(JSON.stringify(p.shared.record)).toBe(before.record);
    expect(JSON.stringify(loaded.library.entries)).toBe(before.defs);
  });

  it("schema-valid data that the expander cannot draw, and data that does not fit, are refused with their stage", async () => {
    const p = projectOn(memory(), ASTRYX);
    const loaded = await withDrafts(p, [SLOTS()], ["open-slots"]);
    const ctx = await contextOf(p, loaded);
    const [found] = (await discover(ctx)).eligible;
    // A slot without the optional venue: valid for the data checks, refused by the expander (A4 SF1).
    const data = { heading: "Open slots", slots: [{ time: "Friday 09:30" }] };
    expect(validateInstanceInput(loaded.library.get("open-slots", 1)!, {}, data)).toEqual([]);
    const r = await resolve(ctx, found!.reference, { data });
    expect(r).toMatchObject({ ok: false, code: "refused", stage: "expand" });
    // Said in A4's words, from the host's own refusal.
    const said = refusalSaid(loaded.library.get("open-slots", 1)!, { data }, r as never, () => null);
    expect(said.title).toBe("Not shown: this text needs a value the example does not give");
    expect(said.lines.join(" ")).toMatch(/^“Venue” is optional, but .* joins it with other text, so it needs a value to be drawn\. This data gives none\.$/);
    const bad = await resolve(ctx, found!.reference, { data: { slots: [] } });
    expect(bad).toMatchObject({ ok: false, code: "refused", stage: "data" });
  });
});
