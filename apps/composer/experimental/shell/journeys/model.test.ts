import { describe, expect, it } from "vitest";
import type { Flow, FlowStep } from "@dspack-studio/composer-core";
import {
  useLabel,
  addStep,
  journeyMeta,
  journeyNameTaken,
  leaveSentence,
  movesOnRows,
  movesOnWords,
  moveStep,
  moveStepTo,
  movedWords,
  movingWords,
  positionFrom,
  patchStep,
  removalSentence,
  removeStaleName,
  removeStep,
  stepLabel,
  stepState,
  stepViews,
  titleShown,
  toggleMovesOn,
  uniqueJourneyName,
  usedIn,
  walkEndDetail,
  walkEndSentence,
  walkNext,
  walkPosition,
  wireframedSentence,
} from "./model";

/** An A2UI 0.9 message stream holding these components, as the browser emits them. */
const screen = (...components: Array<Record<string, unknown>>) => [{ version: "v0.9", createSurface: { surfaceId: "s" } }, { version: "v0.9", updateComponents: { surfaceId: "s", components } }];
const step = (over: Partial<FlowStep> = {}): FlowStep => ({ id: "a", title: "Invite a teammate", surfaceId: "ex.invite", ...over });
const flow = (id: string, name: string, steps: FlowStep[]): Flow => ({ id, name, steps });

describe("changing one step", () => {
  it("changes only that step of that journey, and keeps every other field", () => {
    const flows = [flow("f1", "One", [step({ id: "a", on: [{ event: "done", to: "b" }], terminal: true }), step({ id: "b" })]), flow("f2", "Two", [step({ id: "a" })])];
    const next = patchStep(flows, "f1", "a", { description: "Say who joins." });
    expect(next[0]!.steps[0]).toEqual({ ...flows[0]!.steps[0], description: "Say who joins." });
    expect(next[0]!.steps[1]).toBe(flows[0]!.steps[1]);
    expect(next[1]).toBe(flows[1]);
  });
});

describe("a step's state (V5.0 D5)", () => {
  const screens = new Set(["ex.invite", "ex.notify", "ex.trail"]);
  const refused = (id: string) => id === "ex.trail";
  it("waits while it has no screen, whatever else is true", () => {
    expect(stepState(step({ surfaceId: "" }), screens, refused)).toBe("waiting");
  });
  it("is removed when its screen is no longer in the project", () => {
    expect(stepState(step({ surfaceId: "ex.gone" }), screens, refused)).toBe("removed");
  });
  it("is refused when its screen exists but the design system refuses it now", () => {
    expect(stepState(step({ surfaceId: "ex.trail" }), screens, refused)).toBe("refused");
  });
  it("is ready otherwise", () => {
    expect(stepState(step(), screens, refused)).toBe("ready");
  });
});

describe("what moves a step on (V5.0 D2)", () => {
  it("is one row per action name, in the quoted words of every control that sends it", () => {
    const m = movesOnRows(
      screen(
        { id: "top", component: "Button", child: "top_label", action: { event: { name: "save" } } },
        { id: "top_label", component: "Text", text: "Save" },
        { id: "bottom", component: "Button", label: "Save and close", action: { event: { name: "save" } } },
        { id: "other", component: "Button", label: "Restore defaults", action: { event: { name: "restore_defaults" } } },
      ),
      ["save"],
    );
    expect(m.rows).toEqual([
      { name: "save", words: ["Save", "Save and close"], checked: true },
      { name: "restore_defaults", words: ["Restore defaults"], checked: false },
    ]);
    expect(m.unable).toEqual([]);
    expect(m.stale).toEqual([]);
  });

  it("names an AlertDialog by its confirmation, and lists its trigger and cancel as unable to move on", () => {
    const m = movesOnRows(
      screen(
        { id: "keep", component: "Button", child: "keep_label", action: { event: { name: "cancel" } } },
        { id: "keep_label", component: "Text", text: { literalString: "Back" } },
        { id: "alertdialog", component: "AlertDialog", triggerLabel: "Delete project", cancelLabel: "Keep project", confirmLabel: "Delete project and all data", action: { event: { name: "delete_project_and_all_data" } } },
      ),
      [],
    );
    expect(m.rows.map((r) => [r.name, r.words])).toEqual([
      ["cancel", ["Back"]],
      ["delete_project_and_all_data", ["Delete project and all data"]],
    ]);
    expect(m.unable).toEqual(["Delete project", "Keep project"]);
  });

  it("reads Astryx's confirmation label and a Dialog's trigger and close", () => {
    const m = movesOnRows(
      screen(
        { id: "alertdialog", component: "AlertDialog", actionLabel: "Delete project", cancelLabel: "Cancel", action: { event: { name: "alert_dialog" } } },
        { id: "root", component: "Dialog", triggerLabel: "Invite people", closeLabel: "Cancel", child: "x" },
      ),
      [],
    );
    expect(m.rows).toEqual([{ name: "alert_dialog", words: ["Delete project"], checked: false }]);
    expect(m.unable).toEqual(["Cancel", "Invite people"]);
  });

  it("says when nothing on the screen sends anything", () => {
    const m = movesOnRows(screen({ id: "t", component: "Text", text: "Hello" }), undefined);
    expect(m.rows).toEqual([]);
    expect(m.none).toBe(true);
    expect(m.wireframed).toEqual([]);
  });
  it("keeps a stale name, shows it, and drops it only when someone removes it", () => {
    const m = movesOnRows(screen({ id: "b", component: "Button", label: "Next", action: { event: { name: "next" } } }), ["continue", "next"]);
    expect(m.stale).toEqual(["continue"]);
    expect(m.rows).toEqual([{ name: "next", words: ["Next"], checked: true }]);
    expect(removeStaleName(["continue", "next"], "continue")).toEqual(["next"]);
  });

  it("falls back to the action's name in words when a control has none", () => {
    const m = movesOnRows(screen({ id: "b", component: "Button", action: { event: { name: "book_a_call" } } }), []);
    expect(m.rows[0]!.words).toEqual(["Book a call"]);
  });

  it("adds a ticked name once and removes it whole", () => {
    expect(toggleMovesOn(undefined, "save", true)).toEqual(["save"]);
    expect(toggleMovesOn(["save"], "save", true)).toEqual(["save"]);
    expect(toggleMovesOn(["save", "next"], "save", false)).toEqual(["next"]);
  });
});

describe("the V5 review, condition V3: only a control the design system draws can move a step on", () => {
  // The invitation dialog, as a project whose design system has no drawing for any of it shows it: every control is a
  // disabled wireframe sketch.
  const invitation = screen(
    { id: "root", component: "Dialog", triggerLabel: "Invite people", closeLabel: "Cancel", child: "send" },
    { id: "send", component: "Button", label: "Send invitations", action: { event: { name: "send_invitations" } } },
  );

  it("offers no row for a control drawn as a wireframe, and names it as such instead", () => {
    const m = movesOnRows(invitation, [], new Set(["Dialog", "Button"]));
    expect(m.rows).toEqual([]);
    expect(m.wireframed).toEqual([{ name: "send_invitations", words: ["Send invitations"], checked: false }]);
    // Something on the screen does send: it just can't be pressed here, which the wireframe sentence says.
    expect(m.none).toBe(false);
    // A dialog drawn as a wireframe has no opener or close to press, so nothing says it opens or closes one.
    expect(m.unable).toEqual([]);
  });

  it("keeps a name ticked earlier as ticked, not as gone from the screen, and moves nothing on with it", () => {
    const m = movesOnRows(invitation, ["send_invitations"], new Set(["Dialog", "Button"]));
    expect(m.wireframed).toEqual([{ name: "send_invitations", words: ["Send invitations"], checked: true }]);
    expect(m.stale).toEqual([]);
    const invite = { id: "ex.invite", name: "Invite a teammate", intent: "", purpose: "", surface: {}, reference: false, drawn: { ok: true as const, emitted: { messages: invitation, catalog: {} } } };
    expect(movesOnWords(step({ advanceOn: ["send_invitations"] }), { ...invite, wireframed: new Set(["Dialog", "Button"]) })).toBe("Next moves on");
    // Where the design system draws it, the same name is a ticked row again.
    expect(movesOnWords(step({ advanceOn: ["send_invitations"] }), { ...invite, wireframed: new Set<string>() })).toBe("Moves on: “Send invitations”");
  });

  it("keeps a row whose name a drawn control also sends, in the drawn control's words only", () => {
    const m = movesOnRows(
      screen(
        { id: "a", component: "Button", label: "Save", action: { event: { name: "save" } } },
        { id: "b", component: "Toolbar", label: "Save from the toolbar", action: { event: { name: "save" } } },
      ),
      ["save"],
      new Set(["Toolbar"]),
    );
    expect(m.rows).toEqual([{ name: "save", words: ["Save"], checked: true }]);
    expect(m.wireframed).toEqual([]);
  });

  it("reads the same screen apart for each set of wireframed names", () => {
    const drawn = movesOnRows(invitation, []);
    const sketched = movesOnRows(invitation, [], new Set(["Dialog", "Button"]));
    expect(drawn.rows.map((r) => r.name)).toEqual(["send_invitations"]);
    expect(drawn.unable).toEqual(["Cancel", "Invite people"]);
    expect(sketched.rows).toEqual([]);
  });

  it("says in one sentence that a wireframe can't be pressed, and that only Next moves on when nothing else can", () => {
    expect(wireframedSentence(["Send invitations"], true)).toBe("“Send invitations” is drawn as a wireframe here, so it can’t be pressed: only Next moves on.");
    expect(wireframedSentence(["Save", "Export"], false)).toBe("“Save” and “Export” are drawn as a wireframe here, so they can’t be pressed.");
  });
});

describe("journey names (V5.0 D5)", () => {
  it("makes a new journey's name unique, with the next free number", () => {
    expect(uniqueJourneyName("Bring a teammate on board", [])).toBe("Bring a teammate on board");
    expect(uniqueJourneyName("Bring a teammate on board", ["Bring a teammate on board"])).toBe("Bring a teammate on board 2");
    expect(uniqueJourneyName("Bring a teammate on board", ["bring a teammate on board ", "Bring a teammate on board 2"])).toBe("Bring a teammate on board 3");
    expect(uniqueJourneyName("  ", [])).toBe("Untitled journey");
  });

  it("refuses a rename to another journey's name, not to its own", () => {
    const flows = [flow("f1", "Sign up", []), flow("f2", "Check out", [])];
    expect(journeyNameTaken("sign up", flows, "f2")).toBe(true);
    expect(journeyNameTaken("Sign up", flows, "f1")).toBe(false);
    expect(journeyNameTaken("Pay", flows, "f1")).toBe(false);
  });

  it("tells existing duplicates apart by step count, then by their first screen, and never renames them", () => {
    const name = (id: string) => ({ "ex.signup": "Sign up", "ex.invite": "Invite a teammate" })[id] ?? null;
    const flows = [
      flow("f1", "Bring a teammate on board", [step({ id: "a" }), step({ id: "b" }), step({ id: "c" })]),
      flow("f2", "Bring a teammate on board", [step({ id: "a", surfaceId: "ex.signup" }), step({ id: "b" })]),
      flow("f3", "Bring a teammate on board", [step({ id: "a", surfaceId: "ex.invite" }), step({ id: "b" })]),
      flow("f4", "Sign up", [step()]),
    ];
    expect(journeyMeta(flows, name)).toEqual(
      new Map([
        ["f1", "3 steps"],
        ["f2", "2 steps · starts at Sign up"],
        ["f3", "2 steps · starts at Invite a teammate"],
        ["f4", "1 step"],
      ]),
    );
    expect(flows.map((f) => f.name)).toEqual(["Bring a teammate on board", "Bring a teammate on board", "Bring a teammate on board", "Sign up"]);
  });

  it("names a waiting first step by its title", () => {
    const flows = [flow("f1", "Same", [step({ surfaceId: "", title: "Plan" })]), flow("f2", "Same", [step({ surfaceId: "", title: "Pay" })])];
    expect(journeyMeta(flows, () => null).get("f1")).toBe("1 step · starts at Plan");
  });
});

describe("a screen's uses and its removal (V5.0 D5)", () => {
  const flows = [
    flow("f1", "Bring a new customer on board", [step({ id: "a", surfaceId: "ex.signup" }), step({ id: "b", surfaceId: "ex.notify" })]),
    flow("f2", "Bring a teammate on board", [step({ id: "a" }), step({ id: "b", surfaceId: "ex.notify" })]),
  ];
  it("lists each journey and step that uses a screen", () => {
    expect(usedIn(flows, "ex.notify")).toEqual([
      { flowId: "f1", flowName: "Bring a new customer on board", stepId: "b", number: 2 },
      { flowId: "f2", flowName: "Bring a teammate on board", stepId: "b", number: 2 },
    ]);
    expect(usedIn(flows, "ex.none")).toEqual([]);
  });
  it("asks once, naming what uses it", () => {
    expect(removalSentence("Notification settings", usedIn(flows, "ex.notify"))).toBe(
      "Remove “Notification settings”? It is step 2 of “Bring a new customer on board” and step 2 of “Bring a teammate on board”. Those steps keep their titles and sentences and will need another screen.",
    );
    expect(removalSentence("Sign up", usedIn(flows, "ex.signup"))).toBe(
      "Remove “Sign up”? It is step 1 of “Bring a new customer on board”. That step keeps its title and sentence and will need another screen.",
    );
    expect(removalSentence("Order detail", [])).toBe("Remove “Order detail”? No journey uses it.");
  });
});

describe("the step's title (V5.0 section 7)", () => {
  it("is shown only where it differs from its screen's name", () => {
    expect(titleShown(step({ title: "Notification settings" }), "Notification settings")).toBe("");
    expect(titleShown(step({ title: " notification settings " }), "Notification settings")).toBe("");
    expect(titleShown(step({ title: "Choose how to hear from us" }), "Notification settings")).toBe("Choose how to hear from us");
    expect(titleShown(step({ title: "Plan" }), null)).toBe("Plan");
  });
});

describe("reordering", () => {
  it("moves a step earlier or later, and not past the ends", () => {
    const f = flow("f", "J", [step({ id: "a" }), step({ id: "b" }), step({ id: "c" })]);
    expect(moveStep(f, 1, -1).steps.map((s) => s.id)).toEqual(["b", "a", "c"]);
    expect(moveStep(f, 1, 1).steps.map((s) => s.id)).toEqual(["a", "c", "b"]);
    expect(moveStep(f, 0, -1)).toBe(f);
    expect(moveStep(f, 2, 1)).toBe(f);
  });

  // V6e (V6.0 section 10, criterion 21): one move takes a step to any position.
  const twenty = flow(
    "f",
    "Long",
    Array.from({ length: 20 }, (_, i) => step({ id: `s${i + 1}`, title: `Step ${i + 1}`, surfaceId: `ex.s${i + 1}`, description: `What step ${i + 1} is for.`, ...(i === 17 ? { advanceOn: ["send"], on: [{ event: "send", to: "s19" }] } : {}) })),
  );
  it("moves step 18 to step 2 of 20 in one move, keeping every step's own fields", () => {
    const moved = moveStepTo(twenty, 17, 1);
    expect(moved.steps.map((s) => s.id)).toEqual(["s1", "s18", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "s12", "s13", "s14", "s15", "s16", "s17", "s19", "s20"]);
    expect(moved.steps[1]).toBe(twenty.steps[17]);
    expect(moved.steps[1]).toEqual({ id: "s18", title: "Step 18", surfaceId: "ex.s18", description: "What step 18 is for.", advanceOn: ["send"], on: [{ event: "send", to: "s19" }] });
    expect(moved.steps).toHaveLength(20);
    expect(new Set(moved.steps)).toEqual(new Set(twenty.steps));
    expect({ ...moved, steps: [] }).toEqual({ ...twenty, steps: [] });
  });
  it("moves forward and backward across several positions, to the first and the last", () => {
    expect(moveStepTo(twenty, 2, 9).steps.slice(0, 11).map((s) => s.id)).toEqual(["s1", "s2", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s3", "s11"]);
    expect(moveStepTo(twenty, 19, 0).steps.map((s) => s.id).slice(0, 3)).toEqual(["s20", "s1", "s2"]);
    expect(moveStepTo(twenty, 0, 19).steps.map((s) => s.id).slice(-3)).toEqual(["s19", "s20", "s1"]);
    // A move and its reverse give the journey back.
    expect(moveStepTo(moveStepTo(twenty, 17, 1), 1, 17).steps).toEqual(twenty.steps);
  });
  it("leaves the journey as it is for the same position, or one outside it", () => {
    expect(moveStepTo(twenty, 4, 4)).toBe(twenty);
    expect(moveStepTo(twenty, 4, 20)).toBe(twenty);
    expect(moveStepTo(twenty, 4, -1)).toBe(twenty);
    expect(moveStepTo(twenty, 20, 0)).toBe(twenty);
    expect(moveStepTo(twenty, 1.5, 3)).toBe(twenty);
  });
  it("reads a typed position, and refuses one outside the journey with its range", () => {
    expect(positionFrom("2", 20, 17)).toEqual({ ok: true, to: 1 });
    expect(positionFrom(" 20 ", 20, 0)).toEqual({ ok: true, to: 19 });
    expect(positionFrom("18", 20, 17)).toEqual({ ok: false, message: "It is already step 18.", same: true });
    for (const typed of ["0", "21", "-3", "2.5", "two", "", "  ", "1e1", "0x2"]) expect(positionFrom(typed, 20, 17)).toEqual({ ok: false, message: "Enter a step from 1 to 20.", same: false });
    expect(positionFrom("5", 3, 0)).toEqual({ ok: false, message: "Enter a step from 1 to 3.", same: false });
    expect(positionFrom("1", 1, 0)).toEqual({ ok: false, message: "It is already step 1.", same: true });
  });
  it("says where a moving step would go, and where it went", () => {
    const names = (i: number) => `Step ${i + 1} title`;
    expect(movingWords(13, 3, 20, names)).toBe("Step 14, moving: now step 4 of 20, before “Step 4 title”.");
    expect(movingWords(3, 13, 20, names)).toBe("Step 4, moving: now step 14 of 20, after “Step 14 title”.");
    expect(movingWords(13, 13, 20, names)).toBe("Step 14, moving: back at step 14, where it was.");
    expect(movedWords(3, 20)).toBe("Moved to step 4 of 20.");
  });
});

describe("walking through (V5.0 section 10)", () => {
  const f = flow("f", "J", [step({ id: "a", advanceOn: ["send"] }), step({ id: "b", advanceOn: ["save"], terminal: true }), step({ id: "c" })]);
  it("moves on for a ticked name, and says nothing was run for any other", () => {
    expect(walkNext(f, 0, "send")).toEqual({ kind: "step", at: 1 });
    expect(walkNext(f, 0, "other")).toEqual({ kind: "preview" });
  });
  it("ends after the last step, and where an existing terminal says so", () => {
    expect(walkNext(f, 1, "save")).toEqual({ kind: "end" });
    expect(walkNext(f, 2, null)).toEqual({ kind: "end" });
    expect(walkNext(f, 0, null)).toEqual({ kind: "step", at: 1 });
  });
  it("announces the step and says what the end means", () => {
    expect(walkPosition(3, 12, "Sign up")).toBe("Step 4 of 12, Sign up");
    expect(walkEndSentence(3)).toBe("End of the journey. You walked all 3 steps. Nothing was sent, and nothing was kept between steps.");
    expect(walkEndSentence(1)).toBe("End of the journey. You walked its one step. Nothing was sent, and nothing was kept between steps.");
    expect(walkEndDetail(3)).toBe("You walked all 3 steps. Nothing was sent, and nothing was kept between steps.");
  });
});

describe("results not kept (V5.0 section 6)", () => {
  it("says what leaving does", () => {
    // V6b: in the list's own word, "draft" (criterion 1).
    expect(leaveSentence(2)).toBe("2 drafts aren’t kept. Keep them, or leave without them.");
    expect(leaveSentence(1)).toBe("1 draft isn’t kept. Keep it, or leave without it.");
  });
});

describe("V5-2: adding, removing and showing steps", () => {
  const three = flow("flow.a", "A", [step({ id: "a" }), step({ id: "b", title: "Notify", surfaceId: "ex.gone" }), step({ id: "c", title: "Plan", surfaceId: "", description: " Pick a plan. " })]);

  it("adds a waiting step at the end, with an id no other step has, and selects it", () => {
    const { flow: next, at } = addStep(three);
    expect(at).toBe(3);
    expect(next.steps).toHaveLength(4);
    expect(next.steps[3]).toEqual({ id: "step.step-1", title: "Untitled step", surfaceId: "" });
    expect(addStep(next).flow.steps[4]!.id).toBe("step.step-2");
    expect(three.steps).toHaveLength(3);
  });

  it("removes one step and selects the one that takes its place, or the new last one", () => {
    expect(removeStep(three, 0)).toEqual({ flow: { ...three, steps: three.steps.slice(1) }, at: 0 });
    expect(removeStep(three, 2).at).toBe(1);
    expect(removeStep(flow("f", "F", [step()]), 0)).toEqual({ flow: { id: "f", name: "F", steps: [] }, at: 0 });
    expect(removeStep(three, 5).flow).toBe(three);
  });

  it("names each step and its state as the strip and Outline show it", () => {
    const drawn = { ok: true as const, emitted: { messages: [], catalog: {} } };
    const invite = { id: "ex.invite", name: "Invite a teammate", intent: "", purpose: "", surface: {}, reference: false, drawn, wireframed: new Set<string>() };
    const screens = { kept: [invite], examples: [], byId: new Map([["ex.invite", invite]]) };
    const views = stepViews(three, screens);
    expect(views.map((v) => [v.state, v.name, v.own])).toEqual([
      ["ready", "Invite a teammate", ""],
      ["removed", "Notify", "Notify"],
      ["waiting", "Plan", "Plan"],
    ]);
    expect(views[2]!.sentence).toBe("Pick a plan.");
    // V5-3: a step that is drawn says what moves it on (here nothing is pressed, so Next).
    expect(stepLabel(views[0]!, 3)).toBe("Step 1 of 3: Invite a teammate. Next moves on");
    expect(stepLabel(views[1]!, 3)).toBe("Step 2 of 3: Notify. Screen removed");
  });
});

describe("V5-3: what a card says moves its step on", () => {
  const messages = screen(
    { id: "send", component: "Button", label: "Send invitations", action: { event: { name: "send_invitations" } } },
    { id: "later", component: "Button", label: "Invite later", action: { event: { name: "invite_later" } } },
  );
  const drawn = { ok: true as const, emitted: { messages, catalog: {} } };
  const invite = { id: "ex.invite", name: "Invite a teammate", intent: "", purpose: "", surface: {}, reference: false, drawn, wireframed: new Set<string>() };

  it("names the ticked rows in their quoted words, or says Next moves on", () => {
    expect(movesOnWords(step({ advanceOn: ["send_invitations"] }), invite)).toBe("Moves on: “Send invitations”");
    expect(movesOnWords(step({ advanceOn: ["invite_later", "send_invitations"] }), invite)).toBe("Moves on: “Send invitations” or “Invite later”");
    expect(movesOnWords(step(), invite)).toBe("Next moves on");
    // A stale name moves nothing on: the walkthrough ignores it.
    expect(movesOnWords(step({ advanceOn: ["continue"] }), invite)).toBe("Next moves on");
  });

  it("says nothing while the screen cannot be drawn", () => {
    expect(movesOnWords(step({ surfaceId: "" }), null)).toBe("");
    expect(movesOnWords(step(), { ...invite, drawn: { ok: false, reason: "refused", casualties: [] } })).toBe("");
  });

  it("reads a screen's controls once, and each step's ticks on their own", () => {
    const first = movesOnRows(messages, ["send_invitations"]);
    const second = movesOnRows(messages, []);
    expect(first.rows.map((r) => r.checked)).toEqual([true, false]);
    expect(second.rows.map((r) => r.checked)).toEqual([false, false]);
    expect(first.rows.map((r) => r.words)).toEqual(second.rows.map((r) => r.words));
  });
});

describe("refinement R4: identically labelled controls are told apart by role and container", () => {
  it("names an AlertDialog whose opener and confirmation share their words by what each does", () => {
    const m = movesOnRows(
      screen({ id: "alertdialog", component: "AlertDialog", triggerLabel: "Delete account", cancelLabel: "Cancel", confirmLabel: "Delete account", action: { event: { name: "delete_account" } } }),
      [],
    );
    expect(m.rows.map((r) => r.words)).toEqual([["Delete account · in the dialog · confirms"]]);
    expect(m.unable).toEqual(["Cancel", "Delete account · opens the dialog"]);
  });

  it("names a button inside a Dialog that shares its opener's words as in the dialog", () => {
    const m = movesOnRows(
      screen(
        { id: "root", component: "Dialog", triggerLabel: "Invite", closeLabel: "Cancel", child: "send" },
        { id: "send", component: "Button", label: "Invite", action: { event: { name: "invite" } } },
      ),
      [],
    );
    expect(m.rows.map((r) => r.words)).toEqual([["Invite · in the dialog"]]);
    expect(m.unable).toEqual(["Cancel", "Invite · opens the dialog"]);
  });

  it("leaves words that no other control shares as they are", () => {
    const m = movesOnRows(
      screen({ id: "alertdialog", component: "AlertDialog", triggerLabel: "Delete project", cancelLabel: "Keep project", confirmLabel: "Delete project and all data", action: { event: { name: "go" } } }),
      [],
    );
    expect(m.rows[0]!.words).toEqual(["Delete project and all data"]);
    expect(m.unable).toEqual(["Delete project", "Keep project"]);
  });
});

describe("V6b: Used in links tell same-named journeys apart by where they start", () => {
  const flows = [
    { id: "f1", name: "Onboard", steps: [{ id: "a", title: "Invite", surfaceId: "s.invite" }, { id: "b", title: "Notify", surfaceId: "s.notify" }] },
    { id: "f2", name: "Onboard", steps: [{ id: "a", title: "Expenses", surfaceId: "s.expense" }, { id: "b", title: "Notify", surfaceId: "s.notify" }] },
    { id: "f3", name: "Other", steps: [{ id: "x", title: "Wait", surfaceId: "" }, { id: "y", title: "Notify", surfaceId: "s.notify" }] },
  ];
  const names: Record<string, string> = { "s.invite": "Invite a teammate", "s.expense": "Expense report" };
  const name = (id: string) => names[id] ?? null;
  it("adds where a journey starts only when another journey has its name", () => {
    expect(useLabel({ flowId: "f1", flowName: "Onboard", stepId: "b", number: 2 }, flows, name)).toBe("Step 2 of “Onboard” (starts at Invite a teammate)");
    expect(useLabel({ flowId: "f2", flowName: "Onboard", stepId: "b", number: 2 }, flows, name)).toBe("Step 2 of “Onboard” (starts at Expense report)");
    expect(useLabel({ flowId: "f3", flowName: "Other", stepId: "y", number: 2 }, flows, name)).toBe("Step 2 of “Other”");
  });
});
