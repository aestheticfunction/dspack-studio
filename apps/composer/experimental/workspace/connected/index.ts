/**
 * The connected workspace (D1.1b), present only in the local-only artifact (out-local, built with
 * NEXT_PUBLIC_COMPOSER_LOCAL_RUNNER=1). Every other build replaces this module with connected-off.ts at build time
 * (next.config.mjs), so the deployable experimental artifact contains no authority client (PD17, AC2); the deploy
 * checks refuse an artifact that carries this module's markers (scripts/check-experimental-deploy.mjs).
 *
 * The Library joins the authority's stored definitions with the drafts and final versions on this device under PD14,
 * and draws every authority state from the authority's answers (model.ts).
 */
import { useSyncExternalStore } from "react";
import { createLibrary, versionKey, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";
import { validated, type LoadedLibrary } from "../runtime";
import { Connection, type ConnectionState } from "./connection";
import { approvalOf, highestStored, levelsOf, liveKey, placeOf, recordsOf, slugOf, statusOf, type Levels, type Observation, type Place, type Protocol, type PublicationRecord, type Status } from "./model";

export const LOCAL_RUNNER = true;
export { SCOPE_LABEL, ConnectedDialog, ConnectedPanel, PersonLabel, CONNECTED_CSS, copyText, type DialogSpec } from "./panel";
export { ConnectedAgents, AGENTS_CSS, chooseAgents } from "./agents";
export { approvalRequest } from "./model";
export type { Connection, ConnectionState, Outcome, Target } from "./connection";
export type { KeyKind, Place, Protocol, PublicationRecord, Reference, Status } from "./model";

/**
 * One connection per page. It is created, never configured: there is no address to set (boundary 6). The workspace
 * is remounted when the A2UI version changes; the connection is not, so a write whose outcome is not known stays held,
 * with its own A2UI version and target (B2).
 */
let page: Connection | null = null;
export function createConnection(): Connection {
  return (page ??= new Connection());
}

const NONE = () => () => {};
const NULL = () => null;
export function useConnectionState(c: Connection | null): ConnectionState | null {
  return useSyncExternalStore(c ? c.subscribe : NONE, c ? c.snapshot : NULL, NULL);
}

/**
 * The Library drawn from the authority's stored definitions, joined with this device's (PD14): a stored version the
 * device does not hold under that number is added, read through the same loader as every other version, so it can be
 * shown and checked here. A number the device already holds is never replaced: a different content under it is a
 * conflict, shown as one.
 */
export async function adoptStored(loaded: LoadedLibrary, stored: ReadonlyArray<{ composition: string; version: number; definition: Record<string, unknown> }> | null): Promise<{ loaded: LoadedLibrary; added: string[] }> {
  if (!stored) return { loaded, added: [] };
  const all = loaded.library.entries.flatMap((e) => e.versions);
  const have = new Set(all.map((v) => versionKey(v.id, v.version)));
  const added: CompositionDefinition[] = [];
  const issues: string[] = [];
  for (const s of stored) {
    if (have.has(versionKey(s.composition, s.version))) continue;
    const v = await validated(s.definition as unknown as CompositionDefinition);
    if (!v.ok) {
      issues.push(`${versionKey(s.composition, s.version)} on the authority can’t be shown here: ${v.issues[0]}`);
      continue;
    }
    // One at a time, so a version the device's own rules refuse (a draft below it) is reported, not forced in.
    const trial = createLibrary([...all, ...added, v.definition]);
    if (trial.issues.length > createLibrary([...all, ...added]).issues.length) {
      issues.push(`${versionKey(s.composition, s.version)} on the authority isn’t shown: ${trial.issues[trial.issues.length - 1]!.message}`);
      continue;
    }
    added.push(v.definition);
  }
  if (added.length === 0) return { loaded: issues.length ? { ...loaded, issues: [...loaded.issues, ...issues] } : loaded, added: [] };
  const { library } = createLibrary([...all, ...added]);
  return { loaded: { ...loaded, library, issues: [...loaded.issues, ...issues] }, added: added.map((d) => versionKey(d.id, d.version)) };
}

export interface ViewInput {
  state: ConnectionState;
  def: CompositionDefinition;
  origin: "packaged" | "device" | undefined;
  /** The device's hash of a final version; never a draft's. */
  deviceSha: string | undefined;
  protocol: Protocol;
  draftClause: string | null;
  draftReady: boolean;
  asksPrivate: boolean;
  /** Every number this composition has on this device (and as adopted from the authority). */
  versions: number[];
  names: (id: string) => string | undefined;
}

export interface View {
  place: Place;
  status: Status;
  /** The stored hash, when the version is on the authority with exactly this content. */
  sha: string | null;
  /** The group the "See what agents get" primary action asks about. (Stop publishing ends `status.primary.record`.) */
  askGroup: string | null;
  newer: number | null;
  next: number;
  observed: { o: Observation; levels: Levels; current: boolean } | null;
}

/** The version's place, its one status sentence and its one primary action (or none), from the answers held now. */
export function viewOf(i: ViewInput): View {
  const s = i.state;
  const place = placeOf(i.def, i.deviceSha, i.origin, s.definitions);
  const sha = place.kind === "stored" ? place.sha : null;
  const live = sha ? recordsOf(s.publications, i.def.id, i.def.version, sha).filter((r) => r.state === "live" && r.protocolVersion === i.protocol) : [];
  const groups = live.map((r) => slugOf(s.publications, r.audienceId)).filter((g): g is string => !!g);
  // The group asked most recently, among those this version is published to (B1): the sentence and its action are
  // about that group, never the first record. Within it, an answer with a full key before a find-only one.
  let observed: View["observed"] = null;
  const latest = s.observations.find((x) => groups.includes(x.group) && x.protocolVersion === i.protocol);
  if (latest) {
    const o = s.observations.find((x) => x.group === latest.group && x.protocolVersion === i.protocol && x.key.kind === "full") ?? latest;
    observed = { o, levels: levelsOf(o, i.def, sha, s.publications, i.names), current: o.liveKey === liveKey(s.publications) && !s.stale };
  }
  const later = observed?.levels.tasks.find((t) => t.selected && t.selected.version > i.def.version)?.selected?.version ?? null;
  const newer = later !== null && i.versions.includes(later) ? later : null;
  const next = Math.max(0, ...i.versions, highestStored(s.definitions, i.def.id)) + 1;
  const pending = s.pending[versionKey(i.def.id, i.def.version)] ?? null;
  const validation = sha ? (s.validations[`${i.def.id}@${i.def.version}:${sha}:${i.protocol}`] ?? null) : null;
  const status = statusOf({
    def: i.def,
    place,
    protocol: i.protocol,
    draftClause: i.draftClause,
    draftReady: i.draftReady,
    asksPrivate: i.asksPrivate,
    roles: s.session?.roles ?? [],
    authority: s.authority,
    publications: s.publications,
    stale: s.stale ? { since: s.readAt } : null,
    sessionChanged: s.sessionChanged,
    pending,
    validation,
    observed,
    newer,
    next,
    names: i.names,
  });
  // Before the first answer, nothing the authority decides is drawn (loading), except a draft's device facts.
  const loading = !s.started && place.kind !== "draft" ? { kind: "loading", sentence: "Asking the authority…", primary: null } : null;
  return { place, status: loading ?? status, sha, askGroup: groups[0] ?? null, newer, next, observed };
}

/**
 * A version's standing in a few words, for the picker and the list (connected): where it is and, on the authority,
 * what the authority's state says for the A2UI version in view. Never an approval on this device.
 */
export function shortOf(state: ConnectionState, def: { id: string; version: number; status: string }, deviceSha: string | undefined, origin: "packaged" | "device" | undefined, protocol: Protocol): string {
  const place = placeOf(def, deviceSha, origin, state.definitions);
  switch (place.kind) {
    case "draft":
      return place.from === "device" ? "Draft on this device" : "Draft in the sample";
    case "not-sent":
      return place.from === "sample" ? "In the sample · not sent" : "Final on this device · not sent";
    case "conflict":
      return "Different on the authority";
    case "unknown":
      // No answer about stored versions yet: asking, or, if the authority has not answered, not known (never "not sent").
      return state.stale ? "Not known yet" : "Asking the authority…";
    case "stored": {
      const a = approvalOf(state.authority, def.id, def.version, place.sha, protocol)?.state ?? "none";
      const live = recordsOf(state.publications, def.id, def.version, place.sha).some((r) => r.state === "live" && r.protocolVersion === protocol);
      if (a === "withdrawn") return "Approval withdrawn";
      if (live) return "Published";
      return a === "approved" ? `Approved for A2UI ${protocol}` : "On the authority · not approved";
    }
  }
}

/** Approved on the authority for the A2UI version in view, with exactly the content this device holds. */
export function approvedThere(state: ConnectionState, def: { id: string; version: number; status: string }, deviceSha: string | undefined, origin: "packaged" | "device" | undefined, protocol: Protocol): boolean {
  const place = placeOf(def, deviceSha, origin, state.definitions);
  return place.kind === "stored" && approvalOf(state.authority, def.id, def.version, place.sha, protocol)?.state === "approved";
}
