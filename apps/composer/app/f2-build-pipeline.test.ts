/**
 * F2 THROUGH BUILD, END TO END (docs/repositioning/d1-publication/f2/F2.md, F2-IMPLEMENTATION.md section 16).
 *
 * The path a designer's request takes in Build, with nothing skipped and nothing stood in for:
 *
 *   contract and profile -> the request a model is sent -> a model's proposal -> the lint gates (S1-S3) -> repair
 *   -> emission -> each A2UI version's own catalog and instance gates -> the audit report -> what is drawn.
 *
 * `streamHostedBuild` is Build's own entry (the agent's runProject is its twin): the same runPipeline from the
 * installed dspack-gen, over the installed dspack-emit, with the shipped contract and profile. Only the model is
 * scripted: `scripted` replays a worked example behind one deliberately wrong first attempt, and the hosted path is
 * answered by a stub standing where /api/propose stands. No model is called, anywhere.
 *
 * The emitter's own F2 tests (dspack-emit) and the lint-gate test beside this one (f2-source-vocabulary.test.ts) each
 * hold one step. This file holds them joined: a refusal here is the PIPELINE refusing, with nothing emitted or kept.
 */
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { foldBuildEvents, refinementConversation } from "@dspack-studio/composer-core";
import { shadcnRegistry } from "@dspack-studio/shadcn-renderers";
import shadcnContract from "../shadcn-v3-project/shadcn-ui.dspack.json";
import shadcnProfile from "../shadcn-v3-project/shadcn-v3.profile.json";
import astryxContract from "../astryx-project/astryx.dspack.json";
import astryxProfile from "../astryx-project/astryx.profile.json";
import emitted09 from "./demo/generated/emit.shadcn.json";
import emitted10 from "./demo/generated/emit.shadcn.v1_0.json";
import { streamHostedBuild } from "./hosted-build";

type Json = Record<string, any>;
const SHADCN = { contract: shadcnContract as Json, profile: shadcnProfile as Json };
const ASTRYX = { contract: astryxContract as Json, profile: astryxProfile as Json };
/** The contract's six, and the catalog's name for each. */
const SIX: Array<[source: string, catalog: string]> = [["default", "primary"], ["secondary", "secondary"], ["outline", "outline"], ["destructive", "destructive"], ["ghost", "ghost"], ["link", "link"]];

const example = (id: string, from: Json = SHADCN.contract) => structuredClone((from.examples as Json[]).find((e) => e.id === id)!) as Json;
const find = (n: Json, component: string): Json | undefined => (n.component === component ? n : (n.children ?? []).map((c: Json) => find(c, component)).find(Boolean));

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Stand where /api/propose stands: answer the n-th request with the n-th proposal (the last one repeats). */
function model(...proposals: unknown[]) {
  const bodies: Json[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      bodies.push(JSON.parse(init.body));
      const json = proposals[Math.min(bodies.length - 1, proposals.length - 1)];
      return new Response(JSON.stringify({ json, raw: JSON.stringify(json), model: "stub", usage: { inputTokens: 1, outputTokens: 1 }, calls: [{ inputTokens: 1, outputTokens: 1, outcome: "ok", durationMs: 1 }] }), { status: 200, headers: { "content-type": "application/json" } });
    }),
  );
  return bodies;
}

/** Run Build to completion. */
function build(input: Json, reference = SHADCN) {
  return new Promise<{ progress: Json; errors: string[] }>((resolve) => {
    const events: Json[] = [];
    const errors: string[] = [];
    streamHostedBuild({ path: "f2", modelRef: "hosted-ai", ...input } as never, { onEvent: (e) => events.push(e), onError: (m) => errors.push(m), onComplete: () => resolve({ progress: foldBuildEvents(events as never) as Json, errors }) }, reference as never, {});
  });
}

const messagesOf = (progress: Json) => (progress.report?.emitted?.surfaceMessages?.messages ?? []) as Json[];
const instances = (messages: Json[]) => messages.flatMap((m) => m.updateComponents?.components ?? []) as Json[];
const the = (progress: Json, component: string) => instances(messagesOf(progress)).find((c) => c.component === component)!;
const failures = (attempt: Json) => (attempt.gates as Json[]).filter((g) => g.status !== "PASS").flatMap((g) => [g.gate, ...(g.errors ?? [])]).concat((attempt.findings ?? []).map((f: Json) => `${f.ruleId ?? ""} ${f.message ?? ""}`)).join(" | ");

/** Draw emitted messages through the registry the canvas draws with. */
function draw(messages: Json[]): Array<{ cls: string; text: string }> {
  const byId = new Map<string, Json>();
  let rootId = "";
  for (const c of instances(messages)) {
    byId.set(c.id, c);
    rootId ||= c.id;
  }
  const buildChild = (id: string): ReactNode => {
    const c = byId.get(id);
    if (!c) return null;
    const Visual = (shadcnRegistry.custom as Record<string, any>)[c.component];
    if (!Visual) return createElement("div", { key: id }, `[unimplemented:${c.component}]`);
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(c)) if (k !== "id" && k !== "component") props[k] = k === "action" ? () => {} : v;
    return createElement(Visual, { key: id, props, buildChild, context: { componentModel: { id }, dataContext: { path: "/" } } });
  };
  const html = renderToStaticMarkup(createElement("div", null, buildChild(rootId)));
  return [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ cls: m[1]!.match(/\sclass="([^"]*)"/)?.[1] ?? "", text: m[2]!.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() }));
}
const has = (cls: string, name: string) => cls.split(/\s+/).includes(name);
function treatment(cls: string): string {
  if (has(cls, "underline-offset-4")) return "link";
  if (has(cls, "bg-destructive")) return "destructive";
  if (has(cls, "bg-primary")) return "primary";
  if (has(cls, "bg-secondary")) return "secondary";
  if (has(cls, "border-input")) return "outline";
  if (has(cls, "hover:bg-accent")) return "ghost";
  return `?(${cls.slice(0, 40)})`;
}
const drawn = (progress: Json, text: string) => treatment(draw(messagesOf(progress)).find((b) => b.text === text)?.cls ?? "");

/**
 * A refused run, checked whole: a failing exit, nothing emitted, no message for a canvas to draw. (The report keeps the
 * refused proposal itself, so Build can show WHAT was refused; Keep is offered only for `passed`.) Returns the outcome.
 */
function refused(progress: Json): string {
  expect(progress.exitCode).not.toBe(0);
  expect(progress.report.emitted).toBeUndefined();
  expect(messagesOf(progress)).toEqual([]);
  return progress.outcome;
}

/** What the report says each A2UI version's gates did: `A3` appears only where the instance gate ran. */
const validations = (progress: Json) => Object.fromEntries((progress.report.emitted.validations as Json[]).map((v) => [v.a2uiVersion, { gates: (v.gates as Json[]).map((g) => `${g.gate}:${g.pass ? "pass" : "FAIL"}`), instancesGated: v.instancesGated }]));
const BUILD_GATES = {
  // Build's messages are A2UI 0.9.1: that version's instance gate ran on them. The 1.0 catalog compiles and has its
  // shape, and its instance gate is reported as not run, never as passed (dspack-gen 0.7.0's version-true gates).
  "0.9.1": { gates: ["A1:pass", "A2:pass", "A3:pass"], instancesGated: true },
  "1.0": { gates: ["A1:pass", "A2:pass"], instancesGated: false },
};

describe("F2 through Build: the shipped delete confirmations", () => {
  it("demo replay: the wrong first attempt is refused and repaired; what is kept declares destructive, is emitted destructive, gated at its own version, and drawn destructive", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const shipped = example("ex.delete-project-confirmation");
    const { progress, errors } = await build({ prompt: shipped.prompt, intent: shipped.intent, modelRef: "scripted" });
    expect(errors).toEqual([]);
    expect(progress.outcome).toBe("passed");
    // Attempt 0 is the scripted twin's deliberate violation; the pipeline's own repair turn fixes it.
    expect(progress.report.attempts).toHaveLength(2);
    expect(failures(progress.report.attempts[0])).toContain("not-a-component");
    expect(failures(progress.report.attempts[1])).toBe("");
    expect(progress.report.repairMessages).toHaveLength(1);
    // The kept surface is the design's: the alert dialog declares its confirm's emphasis; the action carries nothing.
    expect(find(progress.surface.root, "alert-dialog")!.props.actionVariant).toBe("destructive");
    expect(find(progress.surface.root, "alert-dialog-action")!.props).toBeUndefined();
    // Emitted: structural strings, with the labels and the action exactly as before F2.
    expect(the(progress, "AlertDialog")).toEqual({
      id: "alertdialog",
      component: "AlertDialog",
      triggerLabel: "Delete project",
      title: "Delete Northwind Checkout?",
      description: shipped.surface.root.children.map((c: Json) => find(c, "alert-dialog-description")).find(Boolean).text,
      cancelLabel: "Keep project",
      confirmLabel: "Delete project and all data",
      triggerVariant: "destructive",
      confirmVariant: "destructive",
      action: { event: { name: "delete_project_and_all_data", context: {} } },
    });
    expect(validations(progress)).toEqual(BUILD_GATES);
    expect(drawn(progress, "Delete project")).toBe("destructive");
    expect(drawn(progress, "Delete project and all data")).toBe("destructive");
    expect(drawn(progress, "Keep project")).toBe("outline");
    expect((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(0);
  }, 30_000);

  it.each(["ex.delete-account-confirmation", "ex.delete-project-confirmation"])("%s, proposed by a model: passes first time, and the request the model was sent states the property in the contract's own words", async (id) => {
    const shipped = example(id);
    const bodies = model(shipped.surface);
    const { progress } = await build({ prompt: shipped.prompt, intent: shipped.intent });
    expect(progress.outcome).toBe("passed");
    expect(progress.report.attempts).toHaveLength(1);
    expect(bodies).toHaveLength(1);
    // The model is offered `actionVariant` with the contract's six values, and never the catalog's slots or words.
    const request = JSON.stringify(bodies[0]);
    expect(request).toContain("actionVariant");
    expect(request).not.toContain("confirmVariant");
    expect(request).not.toContain("triggerVariant");
    const dialog = the(progress, "AlertDialog");
    expect([dialog.triggerVariant, dialog.confirmVariant]).toEqual(["destructive", "destructive"]);
    expect(validations(progress)).toEqual(BUILD_GATES);
    expect(drawn(progress, dialog.confirmLabel)).toBe("destructive");
  }, 30_000);

  it("a scripted refinement of the kept confirmation passes and keeps its declared emphasis", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const shipped = example("ex.delete-project-confirmation");
    const { progress } = await build({ prompt: "make the title clearer", intent: shipped.intent, modelRef: "scripted", conversation: refinementConversation(shipped.prompt, shipped.surface) });
    expect(progress.outcome).toBe("passed");
    const dialog = the(progress, "AlertDialog");
    expect([dialog.triggerVariant, dialog.confirmVariant, dialog.confirmLabel]).toEqual(["destructive", "destructive", "Delete project and all data"]);
    expect(dialog.action).toEqual({ event: { name: "delete_project_and_all_data", context: {} } });
  }, 30_000);
});

describe("F2 through Build: the six emphases", () => {
  const confirmWith = (value: unknown) => {
    const shipped = example("ex.delete-account-confirmation");
    const dialog = find(shipped.surface.root, "alert-dialog")!;
    if (value === undefined) delete dialog.props.actionVariant;
    else dialog.props.actionVariant = value;
    return shipped;
  };

  it.each(SIX)("a confirm declared `%s` is emitted and drawn %s; its label and action do not change", async (source, catalog) => {
    const proposal = confirmWith(source);
    model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(progress.outcome).toBe("passed");
    const dialog = the(progress, "AlertDialog");
    expect(dialog.confirmVariant).toBe(catalog);
    expect(dialog.confirmLabel).toBe("Delete account");
    expect(dialog.action).toEqual({ event: { name: "delete_account", context: {} } });
    expect(treatment(draw(messagesOf(progress)).filter((b) => b.text === "Delete account").at(-1)!.cls)).toBe(catalog);
  }, 30_000);

  it("a confirm with no declared emphasis is primary, though its label says Delete", async () => {
    const proposal = confirmWith(undefined);
    model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(progress.outcome).toBe("passed");
    const dialog = the(progress, "AlertDialog");
    expect(dialog.confirmLabel).toBe("Delete account");
    expect(dialog.confirmVariant).toBe("primary");
    expect(treatment(draw(messagesOf(progress)).filter((b) => b.text === "Delete account").at(-1)!.cls)).toBe("primary");
  }, 30_000);

  it("six Buttons, one of each variant, on one screen: each is emitted as itself and drawn as six different buttons", async () => {
    const proposal = example("ex.order-detail-summary");
    find(proposal.surface.root, "card-footer")!.children = SIX.map(([source]) => ({ component: "button", props: { variant: source }, text: `${source} action` }));
    model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(progress.outcome).toBe("passed");
    expect(instances(messagesOf(progress)).filter((c) => c.component === "Button").map((c) => c.variant)).toEqual(SIX.map(([, catalog]) => catalog));
    expect(validations(progress)).toEqual(BUILD_GATES);
    const buttons = draw(messagesOf(progress)).filter((b) => b.text.endsWith(" action"));
    expect(buttons.map((b) => treatment(b.cls))).toEqual(SIX.map(([, catalog]) => catalog));
    expect(new Set(buttons.map((b) => b.cls)).size).toBe(6);
  }, 30_000);
});

describe("F2 through Build: what the pipeline refuses", () => {
  const badConfirm = (value: unknown) => {
    const shipped = example("ex.delete-account-confirmation");
    find(shipped.surface.root, "alert-dialog")!.props.actionVariant = value;
    return shipped;
  };

  it.each([
    ["the catalog's word `primary` (the contract's word is `default`)", "primary"],
    ["a word in neither vocabulary", "fancy"],
    ["a binding: emphasis is the design's, never data", { path: "/emphasis" }],
  ])("%s on the confirm: every attempt is refused naming actionVariant, the model is asked to repair twice, and nothing is emitted or kept", async (_what, value) => {
    const proposal = badConfirm(value);
    const bodies = model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(refused(progress)).toBe("failed-lint-exhausted");
    expect(progress.report.attempts).toHaveLength(3);
    for (const attempt of progress.report.attempts) expect(failures(attempt)).toContain("actionVariant");
    expect(bodies).toHaveLength(3);
    expect(progress.report.repairMessages).toHaveLength(2);
    expect(progress.report.repairMessages.join(" ")).toContain("actionVariant");
  }, 30_000);

  it("`primary` on a Button is refused the same way, as it was before F2", async () => {
    const proposal = example("ex.order-detail-summary");
    find(proposal.surface.root, "button")!.props.variant = "primary";
    model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(refused(progress)).toBe("failed-lint-exhausted");
  }, 30_000);

  it("an emphasis stated on the action itself is refused: a sub-component carries no properties", async () => {
    const proposal = example("ex.delete-account-confirmation");
    find(proposal.surface.root, "alert-dialog-action")!.props = { variant: "destructive" };
    model(proposal.surface);
    const { progress } = await build({ prompt: proposal.prompt, intent: proposal.intent });
    expect(refused(progress)).toBe("failed-lint-exhausted");
  }, 30_000);

  it("repair: a refused first proposal, then the design's own, passes; what is kept is the second", async () => {
    const good = example("ex.delete-account-confirmation");
    const bodies = model(badConfirm("primary").surface, good.surface);
    const { progress } = await build({ prompt: good.prompt, intent: good.intent });
    expect(progress.outcome).toBe("passed");
    expect(progress.report.attempts).toHaveLength(2);
    expect(failures(progress.report.attempts[0])).toContain("actionVariant");
    expect(bodies).toHaveLength(2);
    // The repair turn tells the model what was refused, in the contract's words.
    expect(JSON.stringify(bodies[1])).toContain("actionVariant");
    expect(find(progress.surface.root, "alert-dialog")!.props.actionVariant).toBe("destructive");
    expect(the(progress, "AlertDialog").confirmVariant).toBe("destructive");
  }, 30_000);

  it.each([
    ["ex.workspace-members-directory", "pagination"],
    ["ex.docs-article-trail", "breadcrumb"],
    ["ex.usage-help-affordances", "tooltip"],
  ])("a declared casualty is still refused at emission with its reason, and nothing is drawn: %s (%s)", async (id, component) => {
    const shipped = example(id);
    model(shipped.surface);
    const { progress } = await build({ prompt: shipped.prompt, intent: shipped.intent });
    // Governance passes; the EMITTER refuses, with the profile's stated reason. The report records the refusal in place
    // of messages: nothing reaches a canvas, and the run fails.
    expect(progress.outcome).toBe("failed-gate");
    expect(progress.exitCode).not.toBe(0);
    expect(progress.report.emitted.refusal).toContain(`component '${component}' is a declared casualty (cannot-represent)`);
    expect(progress.report.emitted.surfaceMessages).toBeUndefined();
    expect(messagesOf(progress)).toEqual([]);
  }, 30_000);
});

describe("F2 through Build: what F2 does not touch", () => {
  it("the Spinner screen (loading-state) passes Build, gated at its own version: one generator and one emitter are at work", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const shipped = example("ex.orders-table-loading");
    const { progress } = await build({ prompt: shipped.prompt, intent: shipped.intent, modelRef: "scripted" });
    expect(progress.outcome).toBe("passed");
    expect(instances(messagesOf(progress)).some((c) => c.component === "Spinner")).toBe(true);
    expect(validations(progress)).toEqual(BUILD_GATES);
  }, 30_000);

  it("Astryx: a Build passes as before, and neither of F2's catalog slots appears in its request or its messages", async () => {
    const shipped = (ASTRYX.contract.examples as Json[]).find((e) => e.intent === "data-collection")!;
    const bodies = model(shipped.surface);
    const { progress } = await build({ prompt: shipped.prompt, intent: shipped.intent }, ASTRYX);
    expect(progress.outcome).toBe("passed");
    expect(validations(progress)).toEqual(BUILD_GATES);
    // (Astryx's own AlertDialog has had a property named actionVariant since before F2; its profile is untouched.)
    for (const word of ["confirmVariant", "triggerVariant"]) {
      expect(JSON.stringify(bodies[0])).not.toContain(word);
      expect(JSON.stringify(messagesOf(progress))).not.toContain(word);
    }
  }, 30_000);
});

describe("F2 in the generated artifacts Preview and the reference corpus draw (scripts/demo-assets.mjs), at both A2UI versions", () => {
  const surfaces = { "0.9.1": (emitted09 as Json).surfaces as Json[], "1.0": (emitted10 as Json).surfaces as Json[] };

  it.each(["0.9.1", "1.0"] as const)("A2UI %s: both delete confirmations carry a destructive trigger and confirm; Invite people's trigger is primary", (v) => {
    const dialogOf = (name: string, component: string) => instances(surfaces[v].find((s) => s.name === name)!.messages).find((c) => c.component === component)!;
    for (const name of ["ex.delete-account-confirmation", "ex.delete-project-confirmation"]) {
      const dialog = dialogOf(name, "AlertDialog");
      expect([name, dialog.triggerVariant, dialog.confirmVariant]).toEqual([name, "destructive", "destructive"]);
    }
    expect(dialogOf("ex.invite-teammates-dialog", "Dialog").triggerVariant).toBe("primary");
  });

  it.each(["0.9.1", "1.0"] as const)("A2UI %s: the only surfaces not emitted are the three declared casualties; the Spinner screen is emitted", (v) => {
    expect(surfaces[v].filter((s) => s.error).map((s) => s.name).sort()).toEqual(["ex.docs-article-trail", "ex.usage-help-affordances", "ex.workspace-members-directory"]);
    const loading = surfaces[v].find((s) => s.name === "ex.orders-table-loading")!;
    expect(loading.error).toBeUndefined();
    expect(instances(loading.messages).some((c) => c.component === "Spinner")).toBe(true);
  });

  it("the two versions state the same emphasis on every button and dialog", () => {
    const emphasis = (v: "0.9.1" | "1.0") => surfaces[v].flatMap((s) => instances(s.messages ?? []).filter((c) => ["Button", "Dialog", "AlertDialog"].includes(c.component)).map((c) => `${s.name} ${c.component} ${c.variant ?? ""}|${c.triggerVariant ?? ""}|${c.confirmVariant ?? ""}`));
    expect(emphasis("1.0")).toEqual(emphasis("0.9.1"));
    expect(emphasis("0.9.1").length).toBeGreaterThan(10);
  });
});
