/**
 * The experimental workspace's composition runtime: the R1a pipeline and host from composer-core, wired to
 * the packaged Astryx reference. Nothing here is a second schema or a second pipeline: the Library loads the
 * packaged sidecar with loadCompositions, holds its versions with createLibrary, approves each version with
 * recheck and instantiates through a host (packages/composer-core/src/compositions).
 *
 * This directory exists only in an experimental build (next.config.mjs aliases it to nothing otherwise).
 */
import { lintSurface } from "@aestheticfunction/dspack-gen/core";
import {
  approvalRecord,
  approvalStatus,
  createGovernor,
  createHost,
  createLibrary,
  loadCompositions,
  promotionIssues,
  recheck,
  requiredSidecarVersion,
  type Approval,
  type ApprovalState,
  type CompositionDefinition,
  type CompositionLibrary,
  type Governor,
  type Host,
  type LintReport,
  type ScenarioResult,
  type Toolchain,
  versionKey,
} from "@dspack-studio/composer-core/compositions";
import contractDoc from "../../astryx-project/astryx.dspack.json";
import profileDoc from "../../astryx-project/astryx.profile.json";
import shadcnContract from "../../shadcn-v3-project/shadcn-ui.dspack.json";
import shadcnProfile from "../../shadcn-v3-project/shadcn-v3.profile.json";
import { loadBlocks, type BlockDefinition } from "@dspack-studio/composer-core/blocks";
import blocksSidecar from "../blocks/astryx.blocks.json";
import shadcnBlocksSidecar from "../blocks/shadcn-v3.blocks.json";
import sidecar from "../compositions/astryx.compositions.json";
import { compositionsRead, SAMPLE } from "../../app/external-changes";
import type { ReferenceId, WorkspaceContext } from "./context";
import { placeSample, sampleAdditions, SAMPLE_EXCLUDED, type SampleSkip } from "./sample-world";
import { approvalRecordFor, readRecord, storedText, withApproval, writeRecord, type Conversion, type KeyValueStore, type Promotion, type ReadResult } from "./storage";

type Json = Record<string, any>;

/** The lint and emitter versions, given to the experimental build by next.config.mjs. Fails closed without them. */
export function buildToolchain(): Toolchain {
  const raw = process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN;
  if (!raw) throw new Error("the experimental build was made without its toolchain versions (NEXT_PUBLIC_COMPOSER_TOOLCHAIN)");
  return JSON.parse(raw) as Toolchain;
}

export const lint = (surface: unknown, contract: Json) => lintSurface(surface, contract as never) as unknown as LintReport;

/**
 * D1.3a: what a context's compositions are bound to (docs/repositioning/d1-publication/d13a/DESIGN.md, section 4).
 * The sample: the Astryx contract, its packaged compositions and the sample world. A project: its packaged
 * reference's base contract, bound with the reference and base digest of that reference's bundled blocks sidecar
 * (the binding Build's blocks already use), and no packaged compositions. Every validation, check, promotion and
 * host goes through exactly one binding; nothing else decides which contract a composition belongs to.
 */
export interface Binding {
  id: "sample" | ReferenceId;
  referenceId: ReferenceId;
  /** The design system's name, as a promotion records it. */
  label: string;
  contract: Json;
  profile: Json;
  /** The sidecar binding every composition in the context is validated against. */
  reference: Json;
  baseSha256: string;
  /** The packaged compositions sidecar: the sample's; none for a project. */
  packaged: typeof sidecar | null;
  /** The reference's bundled blocks sidecar. */
  blocks: Json;
}

export const SAMPLE_BINDING: Binding = Object.freeze({ id: "sample", referenceId: "astryx", label: "Astryx", contract: contractDoc as Json, profile: profileDoc as Json, reference: sidecar.reference as Json, baseSha256: sidecar.baseSha256, packaged: sidecar, blocks: blocksSidecar as Json });

const PROJECT_BINDINGS: Record<ReferenceId, Binding> = {
  astryx: Object.freeze({ ...SAMPLE_BINDING, id: "astryx", packaged: null }),
  shadcn: Object.freeze({ id: "shadcn", referenceId: "shadcn", label: "shadcn/ui", contract: shadcnContract as unknown as Json, profile: shadcnProfile as unknown as Json, reference: shadcnBlocksSidecar.reference as Json, baseSha256: shadcnBlocksSidecar.baseSha256, packaged: null, blocks: shadcnBlocksSidecar as unknown as Json }),
};

/** The binding a context's compositions use. */
export const bindingFor = (c: WorkspaceContext): Binding => (c.kind === "sample" ? SAMPLE_BINDING : PROJECT_BINDINGS[c.referenceId]);

/** The contract as packaged, or with one rule edited for a session-only what-if (the sample's only). Never stored. */
export function contractFor(whatIf: "none" | "four-options", binding: Binding = SAMPLE_BINDING): Json {
  const doc = structuredClone(binding.contract) as Json;
  if (whatIf === "four-options" && binding.id === "sample") {
    const rule = (doc.rules as Json[]).find((r) => r.id === "rule.review-offers-alternatives");
    if (rule) rule.requiredSubComponents[0].min = 4;
  }
  return doc;
}

export async function governorFor(whatIf: "none" | "four-options" = "none", toolchain: Toolchain = buildToolchain(), messageVersion?: "0.9.1" | "1.0", binding: Binding = SAMPLE_BINDING): Promise<Governor> {
  return createGovernor({ contract: contractFor(whatIf, binding), profileJson: binding.profile, lintSurface: lint, toolchain, ...(messageVersion ? { messageVersion } : {}) });
}

export interface LoadedLibrary {
  /** What every version here is bound to (D1.3a). Absent only in records built before D1.3a: the sample's. */
  binding?: Binding;
  library: CompositionLibrary;
  /** Anything the loader or the version rules left out, as reasons. */
  issues: string[];
  /** Where each version comes from: the packaged sample, or this device (authoring). Keyed `<id>@<version>`. */
  origin: Map<string, "packaged" | "device">;
  /** The packaged versions as loaded, before this device's changes. */
  packaged: CompositionDefinition[];
  /**
   * The sample world, when loaded (D1.1a): the versions it added, the sample versions this device's own versions kept
   * out (each named in the Library), and the packaged draft it leaves out.
   */
  sample?: { added: string[]; skipped: SampleSkip[]; excluded: readonly { key: string; reason: string }[] };
  /**
   * A6.3a (D6): the store this library was read from (null: this session has no device storage, so what it holds is all
   * there is). The promotion gate reads the promotions record from it again at every use, so what a page loaded is not
   * authoritative indefinitely. Absent only in a library built by hand, which keeps what `stored` says.
   */
  source?: KeyValueStore | null;
  /** What the two authoring records held when read, and how they read. */
  stored: {
    drafts: CompositionDefinition[];
    approved: CompositionDefinition[];
    retired: string[];
    promotions?: Promotion[];
    conversions?: Conversion[];
    /** A6.3a (D6): how the promotions record read too. Absent only in a library built by hand: it read as stated. */
    status: { drafts: ReadResult<unknown>["status"]; versions: ReadResult<unknown>["status"]; promotions?: ReadResult<unknown>["status"] };
    /**
     * A6.1 (G2): the stored definitions this build could not open, exactly as stored. Their records read (the
     * envelope and every definition are well formed); this context's design system refuses them. They are left out
     * of the library and reported, and every write of their record keeps them (`draftsToStore`, `approvedToStore`).
     * A malformed record is not here: it keeps its own rule (storage.ts, `.preserved`).
     */
    unopened?: { drafts: CompositionDefinition[]; approved: CompositionDefinition[] };
    /**
     * SW-1 (STALE-WRITES.md): the two authoring records' text as this page last read or last successfully wrote it. A
     * write is made only while they are still that (authoring.ts, `staleDrafts`). Absent in a library built by hand, and
     * in one with no device storage.
     */
    read?: { drafts: string | null | undefined; versions: string | null | undefined };
  };
}

/**
 * A6.1 (origin safety): whether this library is an own project's. A project holds no packaged composition (D1.3a): its
 * binding has no packaged sidecar, and every version in it is this device's. Libraries built before D1.3a carry no
 * binding; they are the Sample's.
 */
export const ownProject = (loaded: Pick<LoadedLibrary, "binding">): boolean => !!loaded.binding && loaded.binding.id !== SAMPLE_BINDING.id;

/**
 * A6.1 (origin safety): where a version comes from, for every reader that decides or says anything about its approval.
 * In an own project it is always this device's, whatever the origin map says (present, missing, unexpected, or wrongly
 * "packaged"), so an own-project version never carries the packaged approval: its approvals are only those its own
 * authority records. In the Sample, as before: packaged unless recorded as this device's.
 */
export function originOf(loaded: Pick<LoadedLibrary, "binding" | "origin">, key: string): "packaged" | "device" {
  if (ownProject(loaded)) return "device";
  return loaded.origin.get(key) === "device" ? "device" : "packaged";
}

const NONE_UNOPENED = Object.freeze({ drafts: [] as CompositionDefinition[], approved: [] as CompositionDefinition[] });
/** A6.1 (G2): the stored definitions this build could not open, as stored. */
export const unopenedOf = (loaded: Pick<LoadedLibrary, "stored">): { drafts: readonly CompositionDefinition[]; approved: readonly CompositionDefinition[] } => loaded.stored.unopened ?? NONE_UNOPENED;

/** A6.1 (G2): the drafts record to write: every stored draft this build cannot open, as stored, then `drafts`. */
export const draftsToStore = (loaded: Pick<LoadedLibrary, "stored">, drafts: readonly CompositionDefinition[]): CompositionDefinition[] => [...unopenedOf(loaded).drafts, ...drafts];

/**
 * A6.1 (G2): the approved list of the versions record to write: every stored version this build cannot open, then
 * `approved`. F-1: an approval re-reads the record, kept versions included, and that list becomes the session's
 * `stored.approved`; so a kept version may already be in `approved`. One there with identical content is the same
 * definition and is not written again. A differing definition at the same id and version is never taken for it: both
 * are written, as stored, and the loader's rules decide what a later build makes of them. Copies a record already held
 * stay as they were; nothing here repairs a record.
 */
export function approvedToStore(loaded: Pick<LoadedLibrary, "stored">, approved: readonly CompositionDefinition[]): CompositionDefinition[] {
  const listed = new Set(approved.map((c) => JSON.stringify(c)));
  return [...unopenedOf(loaded).approved.filter((c) => !listed.has(JSON.stringify(c))), ...approved];
}

/**
 * A6.1 (G2): every composition id this context holds: each the library shows, and each held only by a stored definition
 * this build cannot open. A new composition, a conversion or a promotion never takes one of them.
 */
export function takenIds(loaded: Pick<LoadedLibrary, "library" | "stored">): Set<string> {
  const { drafts, approved } = unopenedOf(loaded);
  return new Set([...loaded.library.entries.map((e) => e.id), ...drafts.map((c) => c.id), ...approved.map((c) => c.id)]);
}

/**
 * The blocks a designer can promote (slice D): the packaged Astryx blocks the blocks loader accepts against
 * the same contract the compositions are bound to. Read only; a promotion works on a copy.
 */
const blocksCache = new Map<string, Promise<BlockDefinition[]>>();
export function promotableBlocks(binding: Binding = SAMPLE_BINDING): Promise<BlockDefinition[]> {
  let cached = blocksCache.get(binding.id);
  if (!cached) {
    cached = loadBlocks(binding.blocks, { baseContract: binding.contract }).then((l) => (l.binding === "ok" ? [...l.usable] : []));
    blocksCache.set(binding.id, cached);
  }
  return cached;
}

/** The block a composition was promoted from on this device, if any. */
export function promotionOf(loaded: LoadedLibrary, id: string): Promotion | undefined {
  return loaded.stored.promotions?.find((p) => p.composition === id);
}

/**
 * A6.3a corrections (F-1): whether two entries say the same thing about one composition: the same block, version,
 * reference and source. Entries that differ in any of these are two accounts of where it came from.
 */
export function samePromotion(a: Promotion, b: Promotion): boolean {
  return a.composition === b.composition && a.block === b.block && a.version === b.version && a.reference === b.reference && a.source?.surface === b.source?.surface && a.source?.expansionDigest === b.source?.expansionDigest;
}

/**
 * A6.3a corrections (F-1): one account of this library's provenance, used alike by the gate and by both writers. Every
 * entry this library holds, and every entry the stored record holds that this library lacks (another tab's promotion
 * since it loaded): neither side is dropped because the other no longer lists it. Where the two hold different entries
 * for one composition, neither is chosen: the composition is named in `conflicts`, the gate holds it, and the writers
 * write nothing until a reload reads what is stored. This settles no other concurrency: two tabs' drafts are still
 * written last-writer-wins, as before.
 */
export function reconcilePromotions(held: readonly Promotion[], stored: readonly Promotion[]): { promotions: Promotion[]; conflicts: string[] } {
  const conflicts = held.filter((h) => stored.some((s) => s.composition === h.composition && !samePromotion(h, s))).map((h) => h.composition);
  const mine = new Set(held.map((p) => p.composition));
  return { promotions: [...held, ...stored.filter((p) => !mine.has(p.composition))], conflicts };
}

/**
 * A6.3a (D6): what is known about where this library's compositions came from. Known: the promotions record read (or
 * is absent: nothing was ever promoted here), and its entries are what this library holds plus any the record adds
 * (reconcilePromotions; another tab's discard never makes this one forget an entry it holds). Unknown: the record is
 * there but cannot be read (malformed, written by another version, or storage refused the read); nothing it holds can
 * be relied on, so no composition of this device can be shown to be free of a block's unresolved items.
 *
 * Read from `store` now, by default the store the library was read from: a record that became unreadable, or readable
 * again, since the library loaded counts at once. A session with no device storage (null) holds all there is. A
 * library built by hand (no source) keeps the status it states.
 */
export type PromotionState = { known: true; promotions: Promotion[]; conflicts: string[] } | { known: false; status: "malformed" | "incompatible" | "unavailable" | "expected-missing" };
export function promotionState(loaded: LoadedLibrary, store: KeyValueStore | null | undefined = loaded.source): PromotionState {
  const held = loaded.stored.promotions ?? [];
  if (store === null) return { known: true, promotions: held, conflicts: [] };
  let now: PromotionsRead["status"] = loaded.stored.status.promotions ?? "ok";
  let stored: Promotion[] = [];
  if (store !== undefined) {
    const read = promotionsRead(store);
    now = read.status;
    if (read.status === "ok") stored = read.promoted;
  }
  if (now !== "ok" && now !== "missing") return { known: false, status: now };
  return { known: true, ...reconcilePromotions(held, stored) };
}

/**
 * A6.3b (RD-5; A6.3-D14's open question): the promotions record as the gate and its writers read it. A restore always
 * writes it, so for a project that holds a restore record a missing promotions record is not a genuine absence (A6-D12):
 * it reads "expected-missing", which the gate and the writers treat as a record that cannot be read. Every other project
 * reads exactly as `readRecord` says, a genuinely absent record included (A6.3-D6).
 */
export type PromotionsRead = { status: "ok"; promoted: Promotion[] } | { status: "missing"; promoted: [] } | { status: "malformed" | "incompatible" | "unavailable" | "expected-missing" };
export function promotionsRead(store: KeyValueStore): PromotionsRead {
  const read = readRecord("promotions", store);
  if (read.status === "ok") return { status: "ok", promoted: read.value.promoted };
  if (read.status !== "missing") return { status: read.status };
  return readRecord("restore", store).status === "missing" ? { status: "missing", promoted: [] } : { status: "expected-missing" };
}

/** A6.3a (D6): the blocker of every composition of this device while the promotions record cannot be read. */
export function unreadablePromotions(loaded: Pick<LoadedLibrary, "binding">): string {
  return `${ownProject(loaded) ? "This project’s" : "The Sample’s"} block information can’t be read, so Composer can’t tell whether this composition was made from a block with items to resolve.`;
}

/**
 * A6.3a corrections (F-1): the blocker of a composition for which this page and the stored record hold different block
 * information. Neither is chosen; a reload reads what is stored, and the existing rules decide from it.
 */
export function conflictingPromotions(loaded: Pick<LoadedLibrary, "binding">): string {
  return `This page and ${ownProject(loaded) ? "this project’s" : "the Sample’s"} saved block information name different blocks for this composition, so Composer can’t tell which block’s items apply. Reload the page to read what is saved.`;
}

/**
 * What still blocks approving a promoted composition: each block action its elements emit must be declared,
 * and no element may have an id computed from data (composer-core promotion.ts). Empty for a composition that
 * was not promoted, or once everything is resolved. If the block can no longer be found, approval stays
 * blocked rather than passing unchecked.
 *
 * A6.3a (D6): the promotions record is read again here (promotionState). While it cannot be read, every composition of
 * this device is blocked, whether or not it was promoted, approved versions included: their approval records are not
 * touched, and the existing rules decide again once the record can be read. Packaged versions are never promoted here
 * (a promotion never takes a packaged id), so they are not blocked.
 */
export async function promotionBlockers(loaded: LoadedLibrary, definition: CompositionDefinition, store: KeyValueStore | null | undefined = loaded.source): Promise<string[]> {
  const state = promotionState(loaded, store);
  if (!state.known) return originOf(loaded, versionKey(definition.id, definition.version)) === "packaged" ? [] : [unreadablePromotions(loaded)];
  if (state.conflicts.includes(definition.id)) return [conflictingPromotions(loaded)];
  const p = state.promotions.find((x) => x.composition === definition.id);
  if (!p) return [];
  const block = (await promotableBlocks(loaded.binding)).find((b) => b.id === p.block && b.version === p.version);
  if (!block) return [`The block it was promoted from (${p.block} v${p.version}) is not available, so its actions cannot be checked.`];
  return promotionIssues(definition, block.actions ?? [], block.constraints);
}

/**
 * A6.3a corrections (F-2, L-5): the promotion gate for a definition about to leave this device (connected Send). The
 * same gate, with one difference: the packaged exemption holds only for a version this library loaded from the package,
 * with exactly that content. A version with no origin entry, such as one adopted from the authority
 * (connected/index.ts, adoptStored), is not thereby packaged, and is held as this device's would be. Elsewhere the
 * exemption is as it was.
 */
export async function promotionBlockersToSend(loaded: LoadedLibrary, definition: CompositionDefinition): Promise<string[]> {
  const key = versionKey(definition.id, definition.version);
  const text = JSON.stringify(definition);
  const packaged = originOf(loaded, key) === "packaged" && loaded.packaged.some((c) => versionKey(c.id, c.version) === key && JSON.stringify(c) === text);
  return promotionBlockers(packaged ? loaded : { ...loaded, origin: new Map(loaded.origin).set(key, "device") }, definition);
}

/**
 * Whether one definition is a valid composition of the packaged reference: the same loader, contract and
 * checks a packaged composition goes through (loadCompositions), so authoring adds no second validator.
 */
export async function definitionIssues(definition: CompositionDefinition, binding: Binding = SAMPLE_BINDING): Promise<string[]> {
  const r = await validated(definition, binding);
  return r.ok ? [] : r.issues;
}

/**
 * The definition as the loader reads it back, or why it is not valid. The document version is the oldest that
 * can hold it (0.2 unless it uses a 0.3 field), so a 0.2 definition is judged exactly as before.
 */
export async function validated(definition: CompositionDefinition, binding: Binding = SAMPLE_BINDING): Promise<{ ok: true; definition: CompositionDefinition } | { ok: false; issues: string[] }> {
  const probe = { compositionsSidecar: requiredSidecarVersion(definition), status: definition.status, reference: binding.reference, baseSha256: binding.baseSha256, blocks: [], compositions: [definition] };
  const loaded = await loadCompositions(probe, { baseContract: binding.contract });
  if (loaded.usable.length === 1) return { ok: true, definition: loaded.usable[0]! };
  return { ok: false, issues: [...loaded.issues, ...loaded.disabled.flatMap((d) => d.issues)] };
}

/**
 * The packaged versions, with this device's authoring applied: versions approved here, drafts kept here (a
 * draft created here, or an edited copy of a packaged draft), and packaged drafts discarded here. A stored
 * version that no longer validates is left out and reported; the packaged versions are never changed.
 *
 * `world: "sample"` is what the workspace shows (sample-world.ts): the packaged versions with the authority's
 * synthetic, non-private and reviewed test definitions beside them, and without the packaged Hotel results v2 draft.
 * A device version is never overwritten by a sample version; each one it keeps out is reported. The default,
 * "packaged", is the sidecar alone.
 */
export async function loadLibrary(store: KeyValueStore | null = null, options: { world?: "packaged" | "sample"; binding?: Binding } = {}): Promise<LoadedLibrary> {
  const binding = options.binding ?? SAMPLE_BINDING;
  // The sample world belongs to the sample alone; a project starts from no packaged composition (D1.3a).
  const inSample = options.world === "sample" && binding.packaged !== null;
  const excluded = new Set(inSample ? SAMPLE_EXCLUDED.map((x) => x.key) : []);
  const base = inSample ? { ...sidecar, compositions: sidecar.compositions.filter((c) => !excluded.has(versionKey(c.id, c.version))) } : binding.packaged;
  // A project has no packaged sidecar (a sidecar must hold a composition): only what this device keeps for it.
  const loaded = base ? await loadCompositions(base, { baseContract: binding.contract }) : { usable: [] as CompositionDefinition[], disabled: [] as Array<{ composition: string; issues: string[] }>, issues: [] as string[] };
  // SW-1: the text first. A record that changed between the two reads would then be refused, never taken for read.
  const read = store ? { drafts: storedText("drafts", store), versions: storedText("versions", store) } : undefined;
  // F-1: from here on the page can tell another tab's change of them from its own (external-changes.ts).
  if (store && read) compositionsRead((store as { project?: string }).project ?? SAMPLE, read);
  const drafts = readRecord("drafts", store);
  const versions = readRecord("versions", store);
  const promotions = readRecord("promotions", store);
  // A3: where a composition made from a kept screen came from. A malformed or unreadable record reads as none.
  const conversions = readRecord("conversions", store);
  const issues = [...loaded.issues, ...loaded.disabled.map((d) => `${d.composition}: ${d.issues.join("; ")}`)];
  // A6.1 (G2): a stored definition this design system refuses is left out of the library and kept as stored.
  const unopened = { drafts: [] as CompositionDefinition[], approved: [] as CompositionDefinition[] };
  const valid = async (list: CompositionDefinition[], what: string, left: CompositionDefinition[]) => {
    const kept: CompositionDefinition[] = [];
    for (const c of list) {
      const found = await definitionIssues(c, binding);
      if (found.length === 0) kept.push(c);
      else {
        left.push(c);
        issues.push(`${what} ${versionKey(c.id, c.version)} on this device was left out of the library and kept as stored: ${found[0]}`);
      }
    }
    return kept;
  };
  // In a project the definition's literal says only that its content is final (A6-D1); the Sample's words are unchanged.
  const approved = await valid(versions.value.approved, binding.id === SAMPLE_BINDING.id ? "approved version" : "finalized version", unopened.approved);
  const approvedKeys = new Set(approved.map((c) => versionKey(c.id, c.version)));
  // A draft left behind by an approval whose cleanup did not finish is superseded by the approved version.
  const storedDrafts = (await valid(drafts.value.drafts, "draft", unopened.drafts)).filter((c) => !approvedKeys.has(versionKey(c.id, c.version)));
  const replaced = new Set([...approvedKeys, ...storedDrafts.map((c) => versionKey(c.id, c.version)), ...versions.value.retired]);
  let sample: LoadedLibrary["sample"];
  let added: CompositionDefinition[] = [];
  if (inSample) {
    // Read through the same loader and document as the packaged versions, so each hashes as the authority's parse does.
    const s = await loadCompositions({ ...sidecar, compositions: sampleAdditions(sidecar) }, { baseContract: contractDoc as Json });
    issues.push(...s.issues, ...s.disabled.map((d) => `sample ${d.composition}: ${d.issues.join("; ")}`));
    const placed = placeSample([...s.usable], { drafts: storedDrafts, approved });
    added = placed.load;
    sample = { added: added.map((c) => versionKey(c.id, c.version)), skipped: placed.skipped, excluded: SAMPLE_EXCLUDED };
  }
  const packaged = [...loaded.usable.filter((c) => !replaced.has(versionKey(c.id, c.version))), ...added];
  const { library, issues: versionRules } = createLibrary([...packaged, ...approved, ...storedDrafts]);
  const origin = new Map<string, "packaged" | "device">();
  for (const c of packaged) origin.set(versionKey(c.id, c.version), "packaged");
  for (const c of [...approved, ...storedDrafts]) origin.set(versionKey(c.id, c.version), "device");
  return {
    binding,
    library,
    issues: [...issues, ...versionRules.map((i) => `${i.key}: ${i.message}`)],
    origin,
    packaged: [...loaded.usable, ...added],
    ...(sample ? { sample } : {}),
    source: store,
    stored: { drafts: storedDrafts, approved, retired: versions.value.retired, promotions: promotions.value.promoted, conversions: conversions.value.converted, status: { drafts: drafts.status, versions: versions.status, promotions: promotions.status }, unopened, ...(read ? { read } : {}) },
  };
}

export interface VersionCheck {
  definition: CompositionDefinition;
  /** Present when every scenario behaves as declared under the current governor. */
  approval: Approval | null;
  scenarios: ScenarioResult[];
  /** What the record stored on this device for this A2UI version said before this check: current, or made under other pins. */
  previous: ApprovalState;
  /** The A2UI version this check gated. */
  messageVersion?: string;
  /** Other A2UI versions this device holds check records of for this version (evidence only, never approval). */
  otherProtocols?: string[];
}

/**
 * Re-check one version under the governor, in its A2UI version. The stored record of that A2UI version is read for
 * comparison only. It is replaced only when this re-check passes; a failed re-check leaves the last valid record as
 * it was, and records of other A2UI versions are never touched. A check is evidence: it never records a person's
 * approval, and never moves an approval from one A2UI version to another.
 */
export async function checkVersion(governor: Governor, definition: CompositionDefinition, store?: KeyValueStore | null): Promise<VersionCheck> {
  const stored = readRecord("approvals", store);
  const { record, others } = approvalRecordFor(stored.value, definition, governor.messageVersion);
  const previous = await approvalStatus(record, governor, definition);
  const r = await recheck(governor, definition);
  if (r.approval && stored.status !== "incompatible") writeRecord("approvals", withApproval(stored.value, approvalRecord(r.approval)), store);
  return { definition, approval: r.approval ?? null, scenarios: r.scenarios, previous, messageVersion: governor.messageVersion, otherProtocols: others };
}

/** A host for one version, approved by its re-check. A session id is generated by the host itself. */
export async function hostFor(governor: Governor, check: VersionCheck): Promise<Host> {
  const host = await createHost({ governor, compositions: [check.definition] });
  if (check.approval) host.approve(check.definition.id, check.approval);
  return host;
}
