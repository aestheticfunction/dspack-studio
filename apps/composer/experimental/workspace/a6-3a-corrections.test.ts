/**
 * A6.3a targeted corrections (A6-DECISIONS.md, section 12): the owner's dispositions of the independent review
 * (docs/repositioning/d1-publication/a6-3a-review/REVIEW.md), written to fail first against the reviewed candidate.
 *
 * - F-1  Both promotion writers keep the provenance this workspace holds and the provenance stored since it loaded: the
 *        union of the two, then the operation's own addition or removal. Entries that disagree about one composition
 *        are never silently chosen between; an entry is not removed while a definition of its composition is stored.
 * - L-4  An ordinary edit (an edit, a new draft, an approval) from a workspace whose held drafts include a block-made
 *        draft that another tab discarded, with its entry, does not store that draft again without its entry: it is
 *        refused, with reload guidance, and nothing is written.
 * - F-5  A persistent workspace whose storage adapter has become inaccessible refuses a promotion whose provenance it
 *        cannot save. A workspace loaded without persistent storage keeps its session-only behaviour.
 * - F-6  The refusal wording the review named (authoring.ts, project-agents.ts).
 * - F-2  (L-5) The gate a definition passes before it leaves this device for a connected runner: the packaged exemption
 *        applies only to a version this library loaded from the package, identical to it; a version without origin
 *        information (one adopted from the authority) is not taken for a packaged one.
 * - M8   The own-project rule of originOf, as a focused regression: an own project's versions are this device's whatever
 *        its origin map says, so the unknown-state gate holds every one of them.
 *
 * Every case runs the real loader, gate, writers and approval over a store in memory with the workspace's own envelopes.
 * Nothing here is the review's probe code; the review's findings are the evidence these reproduce, independently.
 */
import type { CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { beforeAll, describe, expect, it } from "vitest";
import { approveVersion, createDraft, discardDraftVersion, editDraft, promoteBlockDraft } from "./authoring";
import { memoryAuthority, sharedMemory } from "./authority";
import { adoptStored } from "./connected/index";
import { scopedStore, type ReferenceId, type WorkspaceContext } from "./context";
import type { EligibilityReason } from "./eligibility";
import { reasonPath } from "./project-agents";
import { removeEdit } from "./promotion-panel";
import * as runtime from "./runtime";
import { bindingFor, checkVersion, governorFor, loadLibrary, promotableBlocks, promotionBlockers, unreadablePromotions, SAMPLE_BINDING, type Binding, type LoadedLibrary } from "./runtime";
import { NAMESPACE, readRecord, writeRecord, type KeyValueStore, type RecordKind } from "./storage";
import sidecar from "../compositions/astryx.compositions.json";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });

type Json = Record<string, any>;
type Line = "0.9.1" | "1.0";
const LINES: Line[] = ["0.9.1", "1.0"];
const REFS: ReferenceId[] = ["astryx", "shadcn"];
const UNKNOWN = /block information/;
const RELOAD = /[Rr]eload/;

/* ------------------------------------------------------------------ a browser-like store, one per device */

function memory(from?: Map<string, string>) {
  const data = new Map<string, string>(from ?? []);
  const throwOnRead = new Set<string>();
  const throwOnWrite = new Set<string>();
  const hooks: { onRead?: (key: string) => void } = {};
  const store = {
    getItem(k: string) {
      hooks.onRead?.(k);
      if (throwOnRead.has(k)) throw new DOMException("simulated", "SecurityError");
      return data.has(k) ? data.get(k)! : null;
    },
    setItem(k: string, v: string) {
      if (throwOnWrite.has(k)) throw new DOMException("simulated", "QuotaExceededError");
      data.set(k, String(v));
    },
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  return { data, store, throwOnRead, throwOnWrite, hooks };
}
type Memory = ReturnType<typeof memory>;
const snapshot = (m: Memory) => JSON.stringify([...m.data.entries()].sort(([a], [b]) => a.localeCompare(b)));

const project = (id: string, referenceId: ReferenceId): WorkspaceContext => ({ kind: "project", id, name: id, referenceId });
const keyOf = (id: string, kind: RecordKind) => `${NAMESPACE}project.${id}.${kind}`;

/* ------------------------------------------------------------------ the project, through the real writers only */

const SHADCN_FINAL: Json = {
  id: "notification-settings",
  version: 1,
  status: "approved",
  name: "Notification settings",
  summary: "Choose how often to hear from us.",
  parameters: [],
  data: [],
  inputs: [],
  actions: [],
  states: [{ id: "start", purpose: "preference-settings", guard: { always: true }, template: { component: "card", children: [{ component: "card-header", children: [{ component: "card-title", text: "Notification settings" }] }] } }],
  scenarios: [{ id: "example", data: {}, expect: "ok" }],
};
const ORDINARY: Record<ReferenceId, Json> = {
  astryx: { ...structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1)), status: "approved" },
  shadcn: SHADCN_FINAL,
};

interface Project {
  ref: ReferenceId;
  id: string;
  binding: Binding;
  base: Memory;
  /** An ordinary composition, finalized v1, with a draft of it. */
  ordinary: string;
  ordinaryDraft: number;
  /** X: records-table, a draft whose own check passes; two block items unresolved. */
  x: string;
  /** Y: guide-steps, a draft whose own check passes; one block item unresolved. */
  y: string;
  /** W: guide-steps resolved by the product's own "Remove them", still a draft. */
  w: string;
  /** F: guide-steps resolved and finalized. */
  f: string;
}

const emptied = (draft: CompositionDefinition) => void ((draft.scenarios[0]!.data as Json).actions = []);
const blockOf = async (binding: Binding, name: string) => (await promotableBlocks(binding)).find((b) => b.id === name)!;
const must = <T extends { ok: boolean }>(r: T, what: string): Extract<T, { ok: true }> => {
  if (!r.ok) throw new Error(`${what}: ${(r as unknown as { reason: string }).reason}`);
  return r as Extract<T, { ok: true }>;
};

async function seed(ref: ReferenceId, id = `a63c-${ref}`): Promise<Project> {
  const base = memory();
  const ctx = project(id, ref);
  const binding = bindingFor(ctx);
  const store = scopedStore(base.store, ctx) as KeyValueStore;
  const w0 = writeRecord("versions", { approved: [structuredClone(ORDINARY[ref])] as never, retired: [] }, store);
  if (!w0.ok) throw new Error(w0.reason);
  let loaded = await loadLibrary(store, { binding });
  const ordinary = ORDINARY[ref].id as string;
  const d = must(await createDraft(loaded, ordinary, store), "draft of the ordinary composition");
  loaded = d.loaded;
  const px = must(await promoteBlockDraft(loaded, await blockOf(binding, "records-table"), binding.label, store), "promote records-table");
  loaded = must(await editDraft(px.loaded, px.id, 1, emptied, store), "empty records-table's example").loaded;
  const py = must(await promoteBlockDraft(loaded, await blockOf(binding, "guide-steps"), binding.label, store), "promote guide-steps");
  loaded = must(await editDraft(py.loaded, py.id, 1, emptied, store), "empty guide-steps's example").loaded;
  const resolved = async (l: LoadedLibrary) => {
    const p = must(await promoteBlockDraft(l, await blockOf(binding, "guide-steps"), binding.label, store), "promote guide-steps again");
    const rm = removeEdit(p.loaded.library.get(p.id, 1)!, "repeat", "actions");
    if (!rm.ok) throw new Error(rm.reason);
    return { id: p.id, loaded: must(await editDraft(p.loaded, p.id, 1, rm.edit, store), "resolve guide-steps").loaded };
  };
  const pw = await resolved(loaded);
  const pf = await resolved(pw.loaded);
  const governor = await governorFor("none", undefined, "0.9.1", binding);
  loaded = must(await approveVersion(pf.loaded, governor, pf.id, 1, await checkVersion(governor, pf.loaded.library.get(pf.id, 1)!, null), store), "finalize resolved guide-steps").loaded;
  return { ref, id, binding, base, ordinary, ordinaryDraft: d.version, x: px.id, y: py.id, w: pw.id, f: pf.id };
}

/** Another tab or window on the same device: the same stored bytes, the same base store. */
const storeOf = (p: Project) => scopedStore(p.base.store, project(p.id, p.ref)) as KeyValueStore;
const load = (p: Project) => loadLibrary(storeOf(p), { binding: p.binding });
const copy = (p: Project): Project => ({ ...p, base: memory(p.base.data) });

const entries = (p: Project) => {
  const r = readRecord("promotions", storeOf(p));
  return r.status === "ok" ? r.value.promoted.map((e) => e.composition).sort() : [`<${r.status}>`];
};
const draftsStored = (p: Project) => readRecord("drafts", storeOf(p)).value.drafts.map((d) => `${d.id}@${d.version}`).sort();
function editStoredRecord(p: Project, change: (envelope: Json) => void) {
  const e = JSON.parse(p.base.data.get(keyOf(p.id, "promotions"))!);
  change(e);
  p.base.data.set(keyOf(p.id, "promotions"), JSON.stringify(e));
}

/** A person approves a draft through the real path with a check that passed for exactly that draft. */
async function approve(p: Project, loaded: LoadedLibrary, id: string, version: number, line: Line) {
  const governor = await governorFor("none", undefined, line, p.binding);
  const draft = loaded.library.get(id, version)!;
  const check = await checkVersion(governor, draft, null);
  expect(check.approval, `${id} v${version} passes its own check at A2UI ${line}`).not.toBeNull();
  return approveVersion(loaded, governor, id, version, check, storeOf(p), memoryAuthority(sharedMemory()));
}

/** Neither A2UI version approves `id` v1 from `loaded`, and the gate holds it. */
async function stillGated(p: Project, loaded: LoadedLibrary, id: string, where: string) {
  const held = loaded.library.get(id, 1);
  expect(held, `${where}: ${id} is held`).toBeDefined();
  expect((await promotionBlockers(loaded, held!)).length, `${where}: the gate holds ${id}`).toBeGreaterThan(0);
  for (const line of LINES) {
    const r = await approve(copy(p), loaded, id, 1, line);
    expect(r.ok ? "APPROVED" : "refused", `${where}: ${id} at A2UI ${line}`).toBe("refused");
  }
}

const projects = {} as Record<ReferenceId, Project>;
beforeAll(async () => {
  for (const ref of REFS) projects[ref] = await seed(ref);
}, 180_000);

/* ================================================================== F-1 */

/**
 * SW-1 (STALE-WRITES.md, section 7; the owner's decision of 1 January 2027). The five tests below marked SW-1 had a promotion
 * or a discard succeed from a tab that had missed another tab's change, and then checked that what it put back was still
 * held by the gate. Putting it back was the loss. Now the writer refuses and writes nothing; what each test guards is checked
 * as it was: in this tab, and after a reload, from which the same writer goes through and drops no entry.
 */
async function refusedOutOfDate(p: Project, write: Promise<{ ok: true } | { ok: false; reason: string }>, before: string, what: string) {
  const r = await write;
  expect(r.ok ? "written" : r.reason, what).toMatch(RELOAD);
  expect(snapshot(p.base), `${what}: nothing written`).toBe(before);
}

describe("F-1 · both writers keep the provenance this workspace holds (the review's B8 S1 and S2)", () => {
  for (const ref of REFS) {
    it(`${ref} · S1 (SW-1): another tab discards X; this tab then promotes another block: refused; X stays gated here, and is not stored again`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      expect(entries(p), "the other tab's discard removed X's entry").not.toContain(p.x);
      await refusedOutOfDate(p, promoteBlockDraft(mine, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), snapshot(p.base), "this tab's promotion");
      await stillGated(p, mine, p.x, "this tab");
      const reloaded = await load(p);
      expect(reloaded.library.get(p.x, 1), "after a reload, X stays discarded").toBeUndefined();
      const made = must(await promoteBlockDraft(reloaded, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "the promotion after a reload");
      expect(entries(p)).toContain(made.id);
      expect(entries(p)).not.toContain(p.x);
    });

    it(`${ref} · S2 (SW-1): another tab discards X; this tab then discards a different block-made draft: refused; X stays gated here, and is not stored again`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      await refusedOutOfDate(p, discardDraftVersion(mine, p.y, 1, storeOf(p)), snapshot(p.base), "this tab's discard of Y");
      await stillGated(p, mine, p.x, "this tab");
      const reloaded = await load(p);
      await stillGated(p, reloaded, p.y, "after a reload, Y");
      must(await discardDraftVersion(reloaded, p.y, 1, storeOf(p)), "the discard of Y after a reload");
      expect(entries(p), "Y's entry goes with Y").not.toContain(p.y);
      expect(draftsStored(p), "X is not stored again").not.toContain(`${p.x}@1`);
    });

    it(`${ref} · S2, an ordinary draft (SW-1): another tab discards X; this tab then discards the ordinary draft: refused; X is not stored again`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      await refusedOutOfDate(p, discardDraftVersion(mine, p.ordinary, p.ordinaryDraft, storeOf(p)), snapshot(p.base), "this tab's discard of the ordinary draft");
      await stillGated(p, mine, p.x, "this tab");
      must(await discardDraftVersion(await load(p), p.ordinary, p.ordinaryDraft, storeOf(p)), "the discard after a reload");
      expect(draftsStored(p), "X is not stored again").not.toContain(`${p.x}@1`);
      await stillGated(p, await load(p), p.y, "after a reload, another block-made draft");
    });

    it(`${ref} · both directions at once (SW-1): another tab added an entry and discarded another: promote and discard are refused; after a reload both keep every entry`, async () => {
      for (const writer of ["promote", "discard"] as const) {
        const p = copy(projects[ref]);
        const mine = await load(p);
        const other = await load(p);
        const theirs = must(await promoteBlockDraft(other, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "the other tab's promotion");
        must(await discardDraftVersion(theirs.loaded, p.x, 1, storeOf(p)), "the other tab's discard");
        const write = async (from: LoadedLibrary) => (writer === "promote" ? promoteBlockDraft(from, await blockOf(p.binding, "records-table"), p.binding.label, storeOf(p)) : discardDraftVersion(from, p.y, 1, storeOf(p)));
        await refusedOutOfDate(p, write(mine), snapshot(p.base), writer);
        await stillGated(p, mine, p.x, `${writer}: this tab`);
        const held = entries(p);
        must(await write(await load(p)), `${writer} after a reload`);
        expect(entries(p), `${writer}: every entry stored, the other tab's new one among them`).toEqual(expect.arrayContaining(writer === "promote" ? held : held.filter((e) => e !== p.y)));
        expect(entries(p)).toContain(theirs.id);
      }
    });
  }
});

describe("F-1 · provenance that cannot be established is never chosen silently, and is not removed while its composition is stored", () => {
  for (const ref of REFS) {
    it(`${ref} · this tab and the stored record name different blocks for X: promote and discard refuse, nothing is written; the gate holds X; a reload reads what is stored`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      editStoredRecord(p, (e) => void (e.data.promoted.find((x: Json) => x.composition === p.x).block = "guide-steps"));
      const before = snapshot(p.base);
      const made = await promoteBlockDraft(mine, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p));
      expect(made.ok ? "made" : made.reason, "promote").toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written by the refused promotion").toBe(before);
      const gone = await discardDraftVersion(mine, p.y, 1, storeOf(p));
      expect(gone.ok ? "discarded" : gone.reason, "discard").toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written by the refused discard").toBe(before);
      await stillGated(p, mine, p.x, "this tab");
      const reloaded = await load(p);
      const blockers = await promotionBlockers(reloaded, reloaded.library.get(p.x, 1)!);
      expect(blockers.join(" "), "after a reload, the stored entry alone decides").not.toMatch(RELOAD);
    });

    it(`${ref} · the promotion's own new composition is already recorded, differently, for a composition another tab stored: refused, nothing written`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      const theirs = must(await promoteBlockDraft(await load(p), await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "the other tab's promotion");
      editStoredRecord(p, (e) => void (e.data.promoted.find((x: Json) => x.composition === theirs.id).reference = "Another reference"));
      const before = snapshot(p.base);
      const made = await promoteBlockDraft(mine, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p));
      expect(made.ok ? `made ${made.id}` : made.reason).toMatch(RELOAD);
      expect(snapshot(p.base), "the other tab's composition and its entry are as they were").toBe(before);
    });

    it(`${ref} · control: an entry that names no stored composition (left by an earlier session) is replaced by the new promotion`, async () => {
      const p = copy(projects[ref]);
      editStoredRecord(p, (e) => void e.data.promoted.push({ composition: "auth-form", block: "auth-form", version: 1, reference: "An earlier session" }));
      const mine = await load(p);
      const made = must(await promoteBlockDraft(mine, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "promotion over a leftover entry");
      const now = readRecord("promotions", storeOf(p)).value.promoted.filter((e) => e.composition === made.id);
      expect(now).toEqual([expect.objectContaining({ composition: made.id, block: "auth-form", reference: p.binding.label })]);
    });

    it(`${ref} · discard of a draft another tab finalized (SW-1): refused; the version and its entry are kept`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      const governor = await governorFor("none", undefined, "0.9.1", p.binding);
      const other = await load(p);
      must(await approveVersion(other, governor, p.w, 1, await checkVersion(governor, other.library.get(p.w, 1)!, null), storeOf(p)), "the other tab finalizes W");
      await refusedOutOfDate(p, discardDraftVersion(mine, p.w, 1, storeOf(p)), snapshot(p.base), "this tab discards the draft it still shows");
      expect(readRecord("versions", storeOf(p)).value.approved.map((c) => `${c.id}@${c.version}`), "W v1 is stored, finalized").toContain(`${p.w}@1`);
      expect(entries(p), "W's provenance is kept while W is stored").toContain(p.w);
    });

    it(`${ref} · control: discard of a block-made draft that nothing else holds removes exactly its entry, as before`, async () => {
      const p = copy(projects[ref]);
      const before = entries(p);
      must(await discardDraftVersion(await load(p), p.y, 1, storeOf(p)), "discard Y");
      expect(entries(p)).toEqual(before.filter((e) => e !== p.y));
    });

    it(`${ref} · fault injection: the entry this tab holds cannot be written back before its discard: nothing is discarded, X is not stored again without it`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      const before = snapshot(p.base);
      p.base.throwOnWrite.add(keyOf(p.id, "promotions"));
      const gone = await discardDraftVersion(mine, p.ordinary, p.ordinaryDraft, storeOf(p));
      p.base.throwOnWrite.clear();
      expect(gone.ok ? "discarded" : gone.reason).toMatch(/not discarded/);
      expect(snapshot(p.base), "nothing written: no draft discarded, X's draft not stored again").toBe(before);
    });
  }
});

/* ================================================================== L-4 */

describe("L-4 · an ordinary edit from a stale workspace does not store a block-made draft without its provenance (the review's B8 S3)", () => {
  for (const ref of REFS) {
    it(`${ref} · another tab discards X; this tab edits X: refused with reload guidance, nothing written; the receiving workspace after a reload holds no X`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      const before = snapshot(p.base);
      const e = await editDraft(mine, p.x, 1, (d) => void (d.summary = "Edited in a tab that did not see the discard."), storeOf(p));
      expect(e.ok ? "stored" : e.reason).toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written").toBe(before);
      const receiving = await load(p);
      expect(receiving.library.get(p.x, 1), "the discarded draft stays discarded").toBeUndefined();
      expect(entries(p)).not.toContain(p.x);
    });

    it(`${ref} · the same for every ordinary write that would store X again: an edit of another draft, a new draft, an approval`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await discardDraftVersion(await load(p), p.x, 1, storeOf(p)), "the other tab's discard");
      const before = snapshot(p.base);
      const edit = await editDraft(mine, p.ordinary, p.ordinaryDraft, (d) => void (d.summary = "Another draft, edited."), storeOf(p));
      expect(edit.ok ? "stored" : edit.reason, "edit of another draft").toMatch(RELOAD);
      const fresh = await createDraft(mine, p.f, storeOf(p));
      expect(fresh.ok ? "stored" : fresh.reason, "a new draft").toMatch(RELOAD);
      const approved = await approve(p, mine, p.ordinary, p.ordinaryDraft, "0.9.1");
      expect(approved.ok ? "approved" : approved.reason, "an approval").toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written").toBe(before);
      const receiving = await load(p);
      expect(receiving.library.get(p.x, 1)).toBeUndefined();
      expect(receiving.library.get(p.ordinary, p.ordinaryDraft)?.status, "the ordinary draft is as it was").toBe("draft");
    });

    // SW-1 (STALE-WRITES.md, the owner's assignment of 31 December 2026): this pinned the second half the other way. The other
    // tab's promotion stores a draft, which an edit from a tab that did not see it removed again, without a word.
    it(`${ref} · controls: a current tab edits as before; a tab that only missed another tab's new entry is refused, and edits after a reload`, async () => {
      const p = copy(projects[ref]);
      const mine = await load(p);
      must(await editDraft(mine, p.x, 1, (d) => void (d.summary = "Edited here."), storeOf(p)), "an edit in a current tab");
      const stale = await load(p);
      const theirs = must(await promoteBlockDraft(await load(p), await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p)), "another tab's promotion");
      const before = snapshot(p.base);
      const edit = (from: LoadedLibrary) => editDraft(from, p.ordinary, p.ordinaryDraft, (d) => void (d.summary = "Edited after another tab promoted."), storeOf(p));
      const late = await edit(stale);
      expect(late.ok ? "stored" : late.reason).toMatch(RELOAD);
      expect(snapshot(p.base), "nothing written").toBe(before);
      must(await edit(await load(p)), "an edit after a reload");
      expect(draftsStored(p), "the other tab's draft is still there").toContain(`${theirs.id}@1`);
    });
  }
});

/* ================================================================== F-5 */

describe("F-5 · persistent storage that becomes inaccessible is not session-only storage", () => {
  for (const ref of REFS) {
    it(`${ref} · a persistent workspace whose adapter is gone at the promotion: refused, nothing made`, async () => {
      const p = copy(projects[ref]);
      const loaded = await load(p);
      const before = snapshot(p.base);
      const made = await promoteBlockDraft(loaded, await blockOf(p.binding, "auth-form"), p.binding.label, null);
      expect(made.ok ? `made ${made.id} (${made.warning ?? "no warning"})` : made.reason).toMatch(/could not be saved|can’t be saved/);
      expect(snapshot(p.base)).toBe(before);
    });

    it(`${ref} · control: a workspace loaded without persistent storage keeps a promotion for the session, gated by what it holds`, async () => {
      const binding = bindingFor(project(`a63c-none-${ref}`, ref));
      const loaded = await loadLibrary(null, { binding });
      const made = must(await promoteBlockDraft(loaded, await blockOf(binding, "records-table"), binding.label, null), "session-only promotion");
      expect(made.warning ?? "").toMatch(/kept for this session only/);
      expect((await promotionBlockers(made.loaded, made.loaded.library.get(made.id, 1)!)).length).toBeGreaterThan(0);
    });
  }
});

/* ================================================================== F-6 */

describe("F-6 · the refusals say what happened once, plainly", () => {
  it("a promotion refused over an unreadable record: one reason, one consequence", async () => {
    const p = copy(projects.astryx);
    const loaded = await load(p);
    p.base.data.set(keyOf(p.id, "promotions"), "{not json");
    const made = await promoteBlockDraft(loaded, await blockOf(p.binding, "auth-form"), p.binding.label, storeOf(p));
    expect(made.ok).toBe(false);
    if (made.ok) return;
    expect(made.reason).toMatch(UNKNOWN);
    expect(made.reason.match(/\bso\b/g) ?? [], made.reason).toHaveLength(1);
    expect(made.reason).toMatch(/nothing was made/);
  });

  it("an approval refused at its late gate does not say 'nothing was approved' after 'Not approved'", async () => {
    const p = copy(projects.astryx);
    const loaded = await load(p);
    const versionsKey = keyOf(p.id, "versions");
    let armed = false;
    p.base.hooks.onRead = (k) => {
      if (armed && k === versionsKey) {
        armed = false;
        p.base.data.set(keyOf(p.id, "promotions"), "{damaged");
      }
    };
    const governor = await governorFor("none", undefined, "0.9.1", p.binding);
    const check = await checkVersion(governor, loaded.library.get(p.ordinary, p.ordinaryDraft)!, null);
    armed = true;
    const r = await approveVersion(loaded, governor, p.ordinary, p.ordinaryDraft, check, storeOf(p));
    expect(armed, "the late gate was reached").toBe(false);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toMatch(UNKNOWN);
    expect(`Not approved: ${r.reason}.`).not.toMatch(/nothing was approved/i);
  });

  it("Agents: the unknown-state reason is not followed by the block hint; a block's own items still are", async () => {
    const p = copy(projects.astryx);
    const loaded = await load(p);
    const unknown: EligibilityReason = { kind: "promotion", text: unreadablePromotions(loaded) } as EligibilityReason;
    for (const status of ["draft", "approved"] as const) {
      const path = reasonPath(unknown, status);
      expect(path.words, status).not.toMatch(/left open|block it came from|block left/);
      expect(path.words, status).toMatch(RELOAD);
    }
    const own = await promotionBlockers(loaded, loaded.library.get(p.x, 1)!);
    const known: EligibilityReason = { kind: "promotion", text: own[0]! } as EligibilityReason;
    expect(reasonPath(known, "draft").words).toMatch(/left open/);
  });
});

/* ================================================================== F-2 (L-5) and M8 */

describe("F-2 (L-5) · what may leave this device: missing origin information is not evidence of a packaged version", () => {
  const sendGate = (runtime as unknown as { promotionBlockersToSend?: (loaded: LoadedLibrary, d: CompositionDefinition) => Promise<string[]> }).promotionBlockersToSend;

  it("the Sample, record unreadable: a version adopted from the authority is held; a packaged version is not; known provenance holds a block-made version", async () => {
    expect(typeof sendGate, "runtime.promotionBlockersToSend").toBe("function");
    const base = memory();
    const store = base.store as KeyValueStore;
    const loaded = await loadLibrary(store, { world: "sample" });
    const packaged = loaded.library.get("hotel-results", 3)!;
    expect(runtime.originOf(loaded, "hotel-results@3")).toBe("packaged");
    // A version the authority stores that this device never held: adopted with no origin entry (connected/index.ts).
    const theirs = { ...structuredClone(packaged), version: 9, summary: `${packaged.summary} Made elsewhere.` } as CompositionDefinition;
    const adopted = (await adoptStored(loaded, [{ composition: theirs.id, version: 9, definition: theirs as unknown as Record<string, unknown> }])).loaded;
    const held = adopted.library.get("hotel-results", 9)!;
    expect(held, "adopted").toBeDefined();
    expect(adopted.origin.has("hotel-results@9"), "no origin entry for the adopted version").toBe(false);
    base.data.set(`${NAMESPACE}promotions`, "{not json");
    expect(await sendGate!(adopted, held), "adopted, unknown state").toEqual([expect.stringMatching(UNKNOWN)]);
    expect(await sendGate!(adopted, packaged), "packaged, unknown state (the accepted exemption)").toEqual([]);
    // The same number and composition as a packaged version, with different content, is not that packaged version.
    const lookalike = { ...structuredClone(packaged), summary: "Not the packaged text." } as CompositionDefinition;
    expect((await sendGate!(adopted, lookalike)).length, "a lookalike of a packaged version").toBeGreaterThan(0);
  });

  it("the Sample, record readable: a block-made version is held by its block's items; an ordinary device version is not", async () => {
    const base = memory();
    const store = base.store as KeyValueStore;
    let loaded = await loadLibrary(store, { world: "sample" });
    const made = must(await promoteBlockDraft(loaded, await blockOf(SAMPLE_BINDING, "records-table"), SAMPLE_BINDING.label, store), "promote");
    loaded = must(await editDraft(made.loaded, made.id, 1, emptied, store), "empty").loaded;
    expect((await sendGate!(loaded, loaded.library.get(made.id, 1)!)).length).toBeGreaterThan(0);
    expect(await sendGate!(loaded, loaded.library.get("hotel-results", 3)!)).toEqual([]);
  });
});

describe("M8 · an own project's versions are this device's whatever its origin map says (focused regression)", () => {
  for (const ref of REFS)
    it(`${ref} · record unreadable: with the origin map forged to "packaged", and emptied, every version is held and the draft is not approved`, async () => {
      const p = copy(projects[ref]);
      const loaded = await load(p);
      p.base.data.set(keyOf(p.id, "promotions"), "{not json");
      const keys = loaded.library.entries.flatMap((e) => e.versions.map((v) => `${v.id}@${v.version}`));
      for (const origin of [new Map(keys.map((k) => [k, "packaged" as const])), new Map<string, "packaged" | "device">()]) {
        const forged: LoadedLibrary = { ...loaded, origin };
        for (const e of forged.library.entries)
          for (const v of e.versions) expect(await promotionBlockers(forged, v), `${v.id}@${v.version}`).toEqual([expect.stringMatching(UNKNOWN)]);
        const r = await approve(copy(p), forged, p.ordinary, p.ordinaryDraft, "0.9.1");
        expect(r.ok ? "APPROVED" : "refused").toBe("refused");
      }
    });
});

/* ================================================================== the connected browser fixture */

/**
 * e2e/composer-local-a6-3a.spec.ts (local-only, connected Send) starts from these Sample records, as the real writers
 * store them: an ordinary device version finalized here; a block-made draft whose own check passes with a block item
 * unresolved; and a block-made version FINALIZED with its block items unresolved. A build before A6.3a could finalize
 * such a version over an unreadable record; here the same writer finalizes it while the record is absent, and the
 * record is then put back byte for byte.
 */
const CONNECTED_FIXTURE = new URL("../../../../e2e/a6-3a-connected-fixture.json", import.meta.url);
describe("the connected browser fixture", () => {
  it("is exactly what the real writers store in the Sample (A6_3A_WRITE_FIXTURE=1 writes it)", async () => {
    const { readFileSync, writeFileSync } = await import("node:fs");
    const base = memory();
    const store = base.store as KeyValueStore;
    const governor = await governorFor("none", undefined, "0.9.1", SAMPLE_BINDING);
    let loaded = await loadLibrary(store, { world: "sample" });
    const d = must(await createDraft(loaded, "hotel-results", store), "draft of hotel-results");
    const e = must(await editDraft(d.loaded, "hotel-results", d.version, (x) => void (x.summary = `${x.summary} Reviewed on this device.`), store), "edit");
    loaded = must(await approveVersion(e.loaded, governor, "hotel-results", d.version, await checkVersion(governor, e.loaded.library.get("hotel-results", d.version)!, null), store), "finalize hotel-results").loaded;
    const pr = must(await promoteBlockDraft(loaded, await blockOf(SAMPLE_BINDING, "records-table"), SAMPLE_BINDING.label, store), "promote records-table");
    loaded = must(await editDraft(pr.loaded, pr.id, 1, emptied, store), "empty records-table's example").loaded;
    const pg = must(await promoteBlockDraft(loaded, await blockOf(SAMPLE_BINDING, "guide-steps"), SAMPLE_BINDING.label, store), "promote guide-steps");
    loaded = must(await editDraft(pg.loaded, pg.id, 1, emptied, store), "empty guide-steps's example").loaded;
    const refused = await approveVersion(loaded, governor, pr.id, 1, await checkVersion(governor, loaded.library.get(pr.id, 1)!, null), store);
    expect(refused.ok, "the writer refuses records-table while its record is readable").toBe(false);
    const record = base.data.get(`${NAMESPACE}promotions`)!;
    base.data.delete(`${NAMESPACE}promotions`);
    const absent = await loadLibrary(store, { world: "sample" });
    must(await approveVersion(absent, governor, pr.id, 1, await checkVersion(governor, absent.library.get(pr.id, 1)!, null), store), "finalize records-table while its record is absent");
    base.data.set(`${NAMESPACE}promotions`, record);
    const final = await loadLibrary(store, { world: "sample" });
    expect(final.library.get(pr.id, 1)?.status).toBe("approved");
    expect((await promotionBlockers(final, final.library.get(pr.id, 1)!)).length, "records-table v1: block items unresolved").toBeGreaterThan(0);
    expect((await promotionBlockers(final, final.library.get(pg.id, 1)!)).length, "guide-steps v1: block item unresolved").toBeGreaterThan(0);
    expect(await promotionBlockers(final, final.library.get("hotel-results", d.version)!), "hotel-results: ordinary").toEqual([]);
    expect(runtime.originOf(final, "hotel-results@3"), "hotel-results v3 is packaged").toBe("packaged");
    const out = {
      ids: { device: { id: "hotel-results", version: d.version }, finalUnresolved: { id: pr.id, version: 1 }, draftUnresolved: { id: pg.id, version: 1 }, packaged: { id: "hotel-results", version: 3 } },
      records: Object.fromEntries((["versions", "drafts", "promotions"] as const).map((k) => [`${NAMESPACE}${k}`, base.data.get(`${NAMESPACE}${k}`)!])),
    };
    if (process.env.A6_3A_WRITE_FIXTURE) writeFileSync(CONNECTED_FIXTURE, `${JSON.stringify(out, null, 2)}\n`);
    expect(JSON.parse(readFileSync(CONNECTED_FIXTURE, "utf8"))).toEqual(out);
  });
});
