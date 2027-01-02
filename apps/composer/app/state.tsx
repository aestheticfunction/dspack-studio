"use client";

/**
 * Composer state: one context holding the project documents plus the latest
 * emit/validate results. Two EXECUTION modes (never identity — a browser
 * project is the user's project, not a demo):
 *   - "agent": a local project directory via the agent; saves write to disk.
 *   - "demo":  the project runs entirely in this browser — the working
 *              contract is base vocabulary + the project's persisted authored
 *              delta; other edits are session-only, stated plainly per view.
 * Files (or the delta store) are the source of truth; this state is a view.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  addTombstone,
  applyFreshFact,
  buildReadiness,
  callsFromReport,
  canRefineTurn,
  createCallRecorder,
  acceptedExampleEntry,
  sourceSystemOf,
  existingExampleFor,
  scriptedReplaySource,
  type ReplaySource,
  foldBuildEvents,
  ledgerStatus,
  parseFlows,
  refinementConversation,
  removeTombstone,
  restoreComponent,
  turnTimings,
  vocabularyGap,
  type BuildReadiness,
  type BuildTurnProgress,
  type ComposerFinding,
  type FlowPlan,
  type FreshFact,
  type GoalPlan,
  type LedgerStatus,
  type ModelCallRecord,
  type ProjectManifest,
  type TurnTimings,
} from "@dspack-studio/composer-core";
import {
  agentConnect,
  agentDiscover,
  agentEmit,
  agentModels,
  hostedModels,
  agentRediscover,
  agentSave,
  agentSaveExample,
  agentSaveFlows,
  agentSettle,
  probeAgent,
  streamProjectRun,
  streamAgentInline,
  type AgentResult,
  type ConnectPayload,
  type EmitPayload,
  type RediscoverReport,
  type ValidatePayload,
} from "./agent-client";
import { browserEmit, contractSurfaces, lintOneSurface, validateContract } from "./validation";
import { canonicalJson, classifyAgentSave, newOperationId, notSavedNotice, reconcileSave, type SaveOutcome, type UnconfirmedSave, type Verdict } from "./save-outcome";
import { streamHostedBuild } from "./hosted-build";
import {
  loadStoredProviders,
  saveStoredProviders,
  isLocalRef,
  localKindOf,
  modelOf,
  type StoredProviders,
  type ProviderConfig,
  type LocalKind,
} from "./providers";
import { planGoal } from "./planning";
import { loadExperimental, saveExperimental, type ExperimentalPreferences } from "./experimental";
import { loadBlockProvenance } from "./block-provenance";
import {
  bindStepSurface,
  emittedActionsBySurface,
  flowLint,
  loadFlows as loadFlowsStore,
  saveFlows as saveFlowsStore,
  type Flow,
  type StepBinding,
} from "./flows";
import { buildProjectExport, compositionsNotKeptWarning, downloadProjectExport, importedWithoutCompositionsNotice, parseProjectImport } from "./project-portability";
import { REFERENCES, REFERENCE_LIST, DEFAULT_REFERENCE, type Reference } from "./demo-data";
import {
  createProject,
  listProjects,
  getProject,
  touchProject,
  duplicateProject as dupStoredProject,
  removeProject as rmStoredProject,
  renameProject as renameStoredProject,
  getLastOpened,
  setLastOpened,
  saveVocab,
  loadVocab,
  saveExamplesDelta,
  loadExamplesDelta,
  mergeExamples,
  examplesDelta,
  nextChatExampleId,
  type ExampleEntry,
  type StoredProject,
  type ProjectSource,
  type ProjectVocab,
  type PreviewRegistry,
} from "./projects";

/**
 * SW-1 (docs/repositioning/d1-publication/functional/STALE-WRITES.md): in the experimental build, a page writes a project's journeys and
 * screens only while they are still what it last read or wrote, and changes the list of projects in turn with other tabs.
 * Taken where it is used and in that same step, never awaited, because a journey's edit changes the page at once. In the
 * true arm of the literal flag: a default build folds both away with what uses them (page-writes.ts). Not taken as this
 * file loads, so a unit test can load it as the redesigned interface does: `require` finds no TypeScript there.
 */
const pageWrites = () => (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? (require("./page-writes") as typeof import("./page-writes")) : null);
const projectList = () => (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? (require("./project-list") as typeof import("./project-list")) : null);

export type Mode = "demo" | "agent";

/** A1: said when a connected agent saved a screen but did not keep the source record Composer sent with it. */
export const SOURCE_NOT_RETAINED =
  "Screen saved, but the connected agent did not retain its source information. Update the local agent to preserve provenance on future saves.";

/** V6a: a notice's kind (V6.0.md, section 9). */
export type NoticeKind = "fact" | "confirmation" | "progress" | "refusal" | "failure";

/**
 * "Build a flow" composition state, held HERE rather than in the Build view.
 *
 * The view unmounts on every navigation (`{view === "build" && <BuildView/>}`),
 * and the product itself sends people away mid-composition — a pending step
 * reads "build it from Build and accept into this step". Held in the view, the
 * plan and its drive died on that round trip, per-step rebuild became
 * unreachable, and re-planning minted a SECOND flow beside the one already
 * created. This is in-progress WORKING state, not project data: it lives for
 * the session, is never persisted, and is cleared with the build thread when
 * the project changes.
 */
export interface FlowBuildState {
  flowId: string;
  /** Minted step ids, index-aligned with the frozen plan's steps. */
  stepIds: string[];
  running: boolean;
  /** The step the sequential driver is on, or null when it is not driving. */
  at: number | null;
}

export interface FlowComposition {
  /** "surface" = the ordinary single-surface composer; "flow" = plan a flow. */
  mode: "surface" | "flow";
  /** The whole-journey goal the planner decomposes. */
  goal: string;
  /** The proposed (and editable) outline, or null before planning. */
  plan: FlowPlan | null;
  /** The accepted plan's created flow + drive position, or null before accept. */
  build: FlowBuildState | null;
  /** The model calls the flow planner made for `plan` (one flow-plan
   *  operation; none for the deterministic outline). Each step's own planning
   *  call is recorded on the turn that built it. */
  planCalls?: ModelCallRecord[];
}

export const EMPTY_FLOW_COMPOSITION: FlowComposition = { mode: "surface", goal: "", plan: null, build: null };

/** One chat turn in the Build thread: the ask, its run, and its result. */
export interface BuildTurn {
  id: number;
  /** The user's GOAL, in their own words — not our intent taxonomy. */
  prompt: string;
  /** The governed context, INFERRED from the goal (or overridden in advanced). */
  intent: string;
  modelRef: string;
  /** True when this turn refined the previous surface (seed supplied). */
  refinement: boolean;
  /** The turn this one refined, for truthful example provenance (#42). */
  parentId?: number;
  progress: BuildTurnProgress;
  /** Component ids the ask needed but the owner has not approved (S2 evidence). */
  gaps: string[];
  accepted?: string; // the saved example id
  /** The flow step this accept re-bound, by title (P4 Phase B). */
  acceptedIntoStep?: string;
  /** The turn was a demo replay of a surface the project already had: nothing
   *  was saved, and `accepted` names that existing surface. */
  acceptedExisting?: boolean;
  /** "Build a flow" (Phase C): the step this turn was built FOR. Accept
   *  pre-targets it (the Phase B binding); the header select still wins. */
  flowStepHint?: { flowId: string; stepId: string; title: string };
  /** Structured findings from a refused Accept, rendered in place (#41). */
  acceptFindings?: ComposerFinding[];
  /** The example id this turn's acceptance was given before it was first sent. A retry of the same acceptance
   *  reuses it, so a lost answer can never lead to a second surface; cleared only when a different surface turns
   *  out to hold it, so that the next Accept is a new acceptance under a new id. */
  acceptIdentity?: string;
  /** A1, C-A1-2: the connected agent saved this turn's screen but did not keep the source record Composer sent. Said on
   *  the turn's own "Saved as" line, where the save is said and focus goes, not only in a notice far above it. */
  acceptSourceLost?: boolean;
  /** The inferred governed context + feasibility for this turn (goal-first). */
  plan?: GoalPlan;
  /** While the goal is being routed to a governed context. */
  planPending?: boolean;
  /** "surface" = a governed surface was generated; "vocab-gap" = the approved
   *  vocabulary cannot express the goal (the bridge toward catalog evolution). */
  kind?: "surface" | "vocab-gap";
  /** Every model call THIS turn made: its own planning call (never the reused
   *  plan's, so a refinement shows none) and its generation calls. Recorded
   *  at the transport boundary for in-browser runs; derived from the audit
   *  report for agent runs; undefined when an agent run ended without one. */
  calls?: ModelCallRecord[];
  /** Wall-clock timings from submit, set when the turn ends. */
  timings?: TurnTimings;
  /** Interface blocks (experimental): why this build was, or was not, offered blocks. */
  blockNote?: string;
  /** Demo replay (scripted mode): the ROOT sample this turn's thread played
   *  instead of generating from the request. Set on scripted turns that have
   *  one (a fresh replay, or a scripted edit of a replay thread). A scripted
   *  turn never applies its own words, whatever this holds. */
  replayOf?: ReplaySource;
  /** Replay ancestry: a model produced this turn's surface, but its thread
   *  began with a Demo replay of this sample. The turn is not a replay; the
   *  request typed before that replay is still not one it answers. */
  replayAncestor?: ReplaySource;
}

export interface ComposerState {
  mode: Mode;
  agentUp: boolean;
  projectPath: string;
  manifest: ProjectManifest | null;
  contract: Record<string, any> | null;
  profile: Record<string, any> | null;
  ledger: LedgerStatus | null;
  /** The last rediscovery's full report; review surface, never auto-acted. */
  rediscovery: RediscoverReport | null;
  emit: EmitPayload | null;
  validate: ValidatePayload | null;
  busy: string | null;
  notice: string | null;
  /**
   * V6a (docs/repositioning/d1-publication/v6/V6.0.md, section 9): what the notice is, so the experimental build presents
   * it by kind: a fact or a confirmation is a toast that leaves; progress sits quietly; a refusal or a failure stays until
   * dismissed. No kind is the safe default, a notice that stays. The default build ignores it.
   */
  noticeKind: NoticeKind | null;
  /**
   * V6b (V6.0 section 9): the operation a notice belongs to ("keep:3"), so the experimental build clears a held failure
   * only when that same operation later succeeds. The default build ignores it.
   */
  noticeSubject: string | null;
  /** Clear the notice: the experimental build's Dismiss, and the toast leaving. */
  dismissNotice: () => void;
  /**
   * A1, C-A1-2: in the experimental and local-only builds, the warning that a connected agent saved a screen without its
   * source record, apart from the notice. The save is said as an ordinary confirmation; this stays, whole, until the
   * designer dismisses it, and each save that loses the record raises it anew (a new id). The default build says it on
   * the turn's own line and in its notice instead, and never sets this.
   */
  sourceWarning: { id: number; text: string } | null;
  dismissSourceWarning: () => void;
  /**
   * A6a: in the experimental and local-only builds, the warning that an imported file had compositions this build does
   * not keep (PORTABILITY.md decision P4). The import's "Opened …" toast shows its first sentence and leaves, so this is
   * said apart from it, whole, until the designer dismisses it; each such import raises it anew (a new id). Said on
   * import only: nothing records it on the project. The default build says it in the import's own notice instead, and
   * never sets this.
   */
  importWarning: { id: number; text: string } | null;
  dismissImportWarning: () => void;
  /**
   * A6a, review finding S1: in the default build, which import whose compositions were not kept is the latest, counted
   * from 1 (0 before the first). Each such import raises it, so the page can bring that import's disclosure into view
   * even when the notice's words are those of the one before it (a newer save of the same project). It names the
   * import, not the words: nothing acts on the notice's text. Said on import only, never stored. The experimental build
   * raises `importWarning` instead and leaves this at 0.
   */
  importDisclosure: number;
  /** V6b: give the notice from the experimental workspace, with its kind and the operation it belongs to. */
  notify: (text: string, kind?: NoticeKind, subject?: string) => void;
  selected: string | null; // contract component id
  setSelected: (id: string | null) => void;
  connect: (path: string) => Promise<void>;
  /** The governed design system the current demo/blank project builds from. */
  referenceId: string;
  /** Start a blank project from a packaged reference (shadcn/ui or Astryx). */
  loadReference: (id: string) => void;
  /** Example ids that come FROM the packaged reference (teaching material),
   *  for reference-sourced projects; null when every example is the project's
   *  own (imported bundles, agent repositories). Views group by this — the
   *  reference corpus must never masquerade as authored project content. */
  referenceExampleIds: Set<string> | null;
  /** Every packaged reference the project-start picker can offer. */
  references: Reference[];
  /* ---- Projects (first-class objects) ---- */
  /** All saved projects, most-recently-opened first. */
  projects: StoredProject[];
  /** The open project, or null on the hub (first run / after closing). */
  activeProject: StoredProject | null;
  /**
   * Create a named project from a governed source and open it. SW-1: in the experimental build the list of projects is
   * changed in turn with other tabs, so this, and each change of it below, answers once it is done; null or false when it
   * was not, which a notice has then said.
   */
  newProject: (input: { name: string; description?: string; source: ProjectSource }) => StoredProject | Promise<StoredProject | null>;
  /** Open a saved project by id (loads its vocabulary). */
  openProject: (id: string) => void;
  /** Return to the hub without a project loaded. */
  closeProject: () => void;
  /** `shown`: the name on screen where it was renamed (SW-1: another tab's rename since is not replaced). */
  renameProject: (id: string, name: string, shown?: string) => void | Promise<boolean>;
  duplicateProject: (id: string) => StoredProject | null | Promise<StoredProject | null>;
  deleteProject: (id: string) => void | Promise<boolean>;
  /** Import a project from an exported file (validates, stores, opens). */
  importProject: (text: string) => { ok: true; name: string } | { ok: false; error: string };
  /** Export a project to a downloadable, portable file. */
  exportProject: (id: string) => void;
  /** Interface blocks (experimental): a project's block provenance, which its project export and the beta's Catalog export carry. Always empty in default builds. */
  blockProvenanceFor: (projectId: string) => Record<string, unknown>;
  /** Open a packaged reference as a read-only EXAMPLE workspace (ephemeral —
   *  never in "Your projects", pristine on every open, session edits only). */
  openExample: (referenceId: string) => void;
  /** True while an example workspace is open. */
  isExample: boolean;
  /** Make the open example a real project (session-accepted work carried). */
  duplicateExample: () => StoredProject | null | Promise<StoredProject | null>;
  discover: () => Promise<void>;
  rediscover: () => Promise<void>;
  /** Persist the contract. Only `saved: true` may be described as done (see save-outcome.ts). */
  saveContract: (doc: Record<string, any>, intent?: { label: string; onConfirmed?: () => void }) => Promise<SaveOutcome>;
  /** A save whose answer was lost and could not be checked: what it was, while saves are paused. */
  unconfirmedSave: string | null;
  /** Read the project back to resolve an unconfirmed save. */
  checkSavedState: () => Promise<void>;
  saveProfile: (doc: Record<string, any>) => Promise<SaveOutcome>;
  /** Explicit deletion decisions (ledger v2): restore or tombstone an id. */
  resolveDeletion: (id: string, decision: "restore" | "tombstone") => Promise<void>;
  /** Explicit restoredConflict decisions, phrased as intent (ratified). */
  resolveConflict: (id: string, decision: "keep-nested" | "restore-top-level") => Promise<void>;
  clearTombstone: (id: string) => Promise<void>;
  /** Explicit acceptance of one fresh-side fact into a human-owned entry. */
  acceptFreshFact: (componentId: string, fact: FreshFact) => Promise<void>;
  runEmit: () => Promise<void>;
  runValidate: () => void;
  /* ---- Flows (P4: multi-step experiences over existing surfaces) ---- */
  /** The open project's flows: browser projects load them from the
   *  per-project store, repository projects from the manifest (Phase B);
   *  example workspaces load none. */
  flows: Flow[];
  /** The single save funnel: sets state and persists — browser projects
   *  through the quota-honest store, repository projects through the
   *  agent's schema-gated save-flow route. */
  /** Persist the flows (in agent mode, under the confirmed-save rule). Only `saved: true` may be described as done. */
  saveFlows: (next: Flow[]) => Promise<SaveOutcome>;
  /* ---- Build (chat-driven creation) ---- */
  buildTurns: BuildTurn[];
  buildBusy: boolean;
  buildModels: string[];
  /** Everything Build's model switch can offer (auto list + configured local). */
  selectableModels: string[];
  /** Whether a build can generate from the user's words: "replay-only" when the
   *  scripted twin is the only usable provider (every build is a demo replay);
   *  "unknown" until the model list has loaded. */
  generationAvailability: "unknown" | "replay-only" | "available";
  /** The active provider/model, shared between Settings and Build. */
  activeModel: string;
  setActiveModel: (m: string) => void;
  /** The run-time config for a configured local provider (null = hosted/scripted). */
  providerConfig: ProviderConfig | null;
  /** Remembered local-provider endpoints + models (no secrets). */
  configuredProviders: StoredProviders;
  /** The OpenAI-compatible credential, held in memory for the session only. */
  openaiKey: string;
  setOpenaiKey: (k: string) => void;
  /** Configure a local provider (remember endpoint + model, make it active). */
  configureLocalProvider: (kind: LocalKind, baseUrl: string, model: string) => void;
  /** Setup completeness for building; reason names the exact remaining work. */
  readiness: BuildReadiness;
  /** One build turn. Resolves with the turn's OUTCOME (computed from the
   *  turn's own event stream, never from state) so the Phase C flow driver
   *  can sequence steps and stop on failure; single-surface callers ignore
   *  it. `flowStepHint` tags the turn with the flow step it builds FOR. */
  runBuild: (input: {
    goal: string;
    modelRef: string;
    refine?: boolean | number;
    intentOverride?: string;
    flowStepHint?: { flowId: string; stepId: string; title: string };
    /** Experimental (V6 close R5): the plan a first request was made with, so Try again does not plan it again. */
    plan?: GoalPlan;
  }) => Promise<"passed" | "failed" | "vocab-gap" | "not-run">;
  /** Accept a turn as a worked example; the agent mints the id (#42). An
   *  optional flow-step binding re-points that step at the minted id (P4) —
   *  a STALE binding never fails the accept, it is reported in the notice. */
  /** V6b: `name`, when given, is the name the screen is kept under (the draft's Inspector); otherwise it is named as before. */
  acceptBuildTurn: (turnId: number, exampleId?: string, intoFlowStep?: StepBinding, name?: string) => Promise<void>;
  clearBuildThread: () => void;
  /** "Build a flow" composition, held above the view so navigating away and
   *  back does not destroy an in-progress plan (see FlowComposition). */
  flowComposition: FlowComposition;
  setFlowComposition: Dispatch<SetStateAction<FlowComposition>>;
  /** Interface blocks (experimental): the opt-in preference. Always off in default builds. */
  experimental: ExperimentalPreferences;
  setExperimental: (next: ExperimentalPreferences) => void;
}

const Ctx = createContext<ComposerState | null>(null);
export const useComposer = (): ComposerState => {
  const state = useContext(Ctx);
  if (!state) throw new Error("useComposer outside provider");
  return state;
};

/** The sample a fresh Demo replay plays for `intent`, as the turn names it. */
function sampleFor(contract: Record<string, unknown>, intent: string): ReplaySource | undefined {
  const source = scriptedReplaySource(contract.examples as Array<Record<string, unknown>> | undefined, intent);
  return source ? { id: source.id, ...(source.name ? { name: source.name } : {}), ...(source.prompt ? { prompt: source.prompt } : {}) } : undefined;
}

export function ComposerProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("demo");
  // The governed design system a demo/blank project builds from. Selecting a
  // different one loads that reference; it never forks the pipeline.
  const [referenceId, setReferenceId] = useState<string>(DEFAULT_REFERENCE);
  // Which example ids are the packaged reference's teaching material (vs the
  // project's own work). Null = every example belongs to the project.
  const [referenceExampleIds, setReferenceExampleIds] = useState<Set<string> | null>(null);
  // Projects are the entry point. `activeProjectId === null` means no project is
  // open — the app shows the Projects hub (first run / after closing).
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  // An open EXAMPLE workspace: a read-only reference project, held ephemeral —
  // never written to storage, never in "Your projects", pristine on every
  // open. Play is allowed (edits are session-only, as the banner says); the
  // way to keep anything is to duplicate it into your projects.
  const [exampleProject, setExampleProject] = useState<StoredProject | null>(null);
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [agentUp, setAgentUp] = useState(false);
  // Whether the first agent probe has answered: until then, "no agent" is a guess.
  const [agentProbed, setAgentProbed] = useState(false);
  const [projectPath, setProjectPath] = useState("");
  const [manifest, setManifest] = useState<ProjectManifest | null>(null);
  const [contract, setContract] = useState<Record<string, any> | null>(null);
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [ledger, setLedger] = useState<LedgerStatus | null>(null);
  const [rediscovery, setRediscovery] = useState<RediscoverReport | null>(null);
  const [emit, setEmit] = useState<EmitPayload | null>(null);
  const [validate, setValidate] = useState<ValidatePayload | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNoticeText] = useState<string | null>(null);
  const [noticeKind, setNoticeKind] = useState<NoticeKind | null>(null);
  const [noticeSubject, setNoticeSubject] = useState<string | null>(null);
  const setNotice = useCallback((text: string | null, kind?: NoticeKind, subject?: string) => {
    setNoticeText(text);
    setNoticeKind(text === null ? null : (kind ?? null));
    setNoticeSubject(text === null ? null : (subject ?? null));
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), [setNotice]);
  const notify = useCallback((text: string, kind?: NoticeKind, subject?: string) => setNotice(text, kind, subject), [setNotice]);
  // A1, C-A1-2: the experimental build's standing provenance warning (see `sourceWarning` above).
  const [sourceWarning, setSourceWarning] = useState<{ id: number; text: string } | null>(null);
  const sourceWarnings = useRef(0);
  const raiseSourceWarning = useCallback(() => {
    sourceWarnings.current += 1;
    setSourceWarning({ id: sourceWarnings.current, text: SOURCE_NOT_RETAINED });
  }, []);
  const dismissSourceWarning = useCallback(() => setSourceWarning(null), []);
  // A6a: the experimental build's import warning (see `importWarning` above).
  const [importWarning, setImportWarning] = useState<{ id: number; text: string } | null>(null);
  const importWarnings = useRef(0);
  const dismissImportWarning = useCallback(() => setImportWarning(null), []);
  // A6a, S1: the default build's import disclosures (see `importDisclosure` above).
  const [importDisclosure, setImportDisclosure] = useState(0);
  const setProjectNotice = setNotice;
  const [selected, setSelected] = useState<string | null>(null);
  const [extraSurfaces, setExtraSurfaces] = useState<Array<{ name: string; surface: unknown }>>([]);
  // The open project's flows (P4). Loaded per project id beside the examples
  // delta; [] for agent projects and example workspaces (Phase A).
  const [flows, setFlows] = useState<Flow[]>([]);
  // Serializes the ledger-decision actions: two rapid clicks would otherwise
  // both compute from the same stale contract closure and the second save
  // would silently drop the first decision. A ref, not state — the guard
  // must hold before React re-renders the disabled buttons.
  const decisionLock = useRef(false);
  // The contract the project last confirmed, read by a save to tell "not saved" from "saved" after a lost answer.
  const contractRef = useRef<Record<string, any> | null>(null);
  useEffect(() => {
    contractRef.current = contract;
  }, [contract]);
  const profileRef = useRef<Record<string, any> | null>(null);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  const flowsRef = useRef<Flow[]>([]);
  useEffect(() => {
    flowsRef.current = flows;
  }, [flows]);
  // A save whose answer was lost and could not be checked. Every further save waits for it (a ref, for the same
  // reason as decisionLock); the state renders the pause and the way out.
  const unconfirmedRef = useRef<UnconfirmedSave | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<UnconfirmedSave | null>(null);

  useEffect(() => {
    void probeAgent().then((up) => {
      setAgentUp(up);
      setAgentProbed(true);
    });
  }, []);

  const refreshLedger = useCallback(async (doc: Record<string, any> | null) => {
    setLedger(doc ? await ledgerStatus(doc) : null);
  }, []);

  /**
   * The live loop: every contract/profile change re-emits IN THE BROWSER
   * (the same published implementations the agent runs) so gates, coverage,
   * and fidelity are instant in both modes. The agent's emit remains the
   * twin that writes out/ on save.
   */
  const recomputeEmit = useCallback((doc: Record<string, any> | null, prof: Record<string, any> | null, extras: Array<{ name: string; surface: unknown }> = extraSurfaces) => {
    if (!doc || !prof) {
      setEmit(null);
      return;
    }
    try {
      setEmit(browserEmit(doc, prof, [...contractSurfaces(doc), ...extras]) as EmitPayload);
    } catch (e) {
      setNotice(`Emit failed in the browser: ${e instanceof Error ? e.message : String(e)}`, "failure");
    }
  }, [extraSurfaces]);

  /**
   * Start a project from a packaged governed design system (shadcn/ui or
   * Astryx). The reference supplies the base vocabulary — contract, profile,
   * and its worked examples as internal generation/teaching context — and the
   * PROJECT owns its authored delta (accepted builds, authored scenarios),
   * merged on top when a projectId is given. The canonical reference is never
   * mutated; the SAME in-browser pipeline runs over whichever reference is
   * chosen — the design system is data, not a code path.
   */
  const loadReference = useCallback((id: string, projectId?: string) => {
    const ref: Reference = REFERENCES[id] ?? REFERENCES[DEFAULT_REFERENCE];
    setReferenceId(ref.id);
    setMode("demo");
    setProjectPath("");
    setManifest(ref.manifest as ProjectManifest);
    const doc = structuredClone(ref.contract);
    const prof = structuredClone(ref.profile);
    const base = ((doc.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
    setReferenceExampleIds(new Set(base.map((e) => e.id)));
    if (projectId) {
      doc.examples = mergeExamples(base, loadExamplesDelta(projectId));
    }
    // Flows are the project's own work, like the examples delta; an example
    // workspace (no projectId) correctly gets none.
    setFlows(projectId ? loadFlowsStore(projectId) : []);
    setContract(doc);
    setProfile(prof);
    setExtraSurfaces(ref.extraSurfaces);
    recomputeEmit(doc, prof, ref.extraSurfaces);
    setRediscovery(null);
    setValidate(null);
    setSelected(null);
    clearBuildThread();
    void refreshLedger(doc);
  }, [refreshLedger, recomputeEmit]);

  /**
   * Open an imported project: its governed vocabulary travelled in a file and
   * lives inline (keyed by project id). Same in-browser pipeline as a reference
   * — the design system is data — but sourced from the import rather than a
   * bundled reference. A missing/corrupt payload lands on the hub, not a crash.
   */
  const loadImported = useCallback(
    (id: string, name: string) => {
      const vocab = loadVocab(id);
      if (!vocab) {
        setNotice("This imported project’s data could not be read — it may have been cleared. Re-import the file to restore it.", "failure");
        setActiveProjectId(null);
        setLastOpened(null);
        return;
      }
      setReferenceId(id);
      setMode("demo");
      setProjectPath("");
      setManifest({
        composerProject: "0.1",
        name,
        adapter: "imported",
        catalogIdBase: "https://composer.aesthetic-function.com/imported",
        contractPath: "contract.dspack.json",
        profilePath: "profile.json",
        outDir: "out",
        previewRegistry: vocab.previewRegistry,
      } as ProjectManifest);
      const doc = structuredClone(vocab.contract) as Record<string, any>;
      const prof = structuredClone(vocab.profile) as Record<string, any>;
      // Everything an imported bundle carries is the project's own; work
      // authored HERE since the import lives in the delta, merged on top.
      setReferenceExampleIds(null);
      doc.examples = mergeExamples(((doc.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[], loadExamplesDelta(id));
      setFlows(loadFlowsStore(id));
      setContract(doc);
      setProfile(prof);
      setExtraSurfaces([]);
      recomputeEmit(doc, prof, []);
      setRediscovery(null);
      setValidate(null);
      setSelected(null);
      clearBuildThread();
      setNotice(`Opened “${name}”. This project was imported; it works in this browser. Export again to move it on.`, "fact");
      void refreshLedger(doc);
    },
    [refreshLedger, recomputeEmit],
  );

  const connect = useCallback(
    async (path: string) => {
      setBusy("connecting");
      const result = await agentConnect(path);
      setBusy(null);
      if (!result.ok) {
        setNotice(`Connect failed: ${result.error}`, "failure");
        return;
      }
      const v = result.value;
      setMode("agent");
      setProjectPath(path);
      setReferenceExampleIds(null); // the contract on disk is the project's own
      // Repository projects carry their flows in project.json (Phase B): the
      // strict manifest schema admits the optional key, connect delivers it.
      setFlows(v.manifest.flows ?? []);
      setManifest(v.manifest);
      const doc = (v.contract as Record<string, any>) ?? null;
      const prof = (v.profile as Record<string, any>) ?? null;
      setContract(doc);
      setProfile(prof);
      setLedger(v.ledger);
      setExtraSurfaces(v.extraSurfaces ?? []);
      recomputeEmit(doc, prof, v.extraSurfaces ?? []);
      setRediscovery(null);
      setValidate(null);
      setSelected(null);
      clearBuildThread();
      setNotice(v.profileIssue ? `Connected. Profile issue: ${v.profileIssue}` : `Connected to ${path}.`, v.profileIssue ? undefined : "confirmation");
    },
    [recomputeEmit],
  );

  /* ---------------- Projects (first-class objects) ---------------- */

  /** Open a stored project by loading the vocabulary its source describes: a
   *  packaged reference is cloned fresh in the browser; an agent project is
   *  reconnected on the user's machine. Identity + recency persist. */
  const openProject = useCallback(
    (id: string) => {
      const p = getProject(id);
      if (!p) {
        setNotice("That project could not be found.");
        return;
      }
      setExampleProject(null);
      setActiveProjectId(p.id);
      setLastOpened(p.id);
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
        // SW-1: what is stored now is what this page reads below. The list keeps when it was opened, in its own turn and
        // without waiting here: the lock may be this very caller's (project-list.ts, `whileHolding`).
        pageWrites()!.reading(p.id);
        void projectList()!.opened(p.id, p.name, () => setProjects(listProjects()), (words) => setNotice(words, "failure"));
      } else touchProject(p.id);
      setProjects(listProjects());
      if (p.source.kind === "agent") {
        void connect(p.source.path);
      } else if (p.source.kind === "imported") {
        loadImported(p.id, p.name);
      } else {
        loadReference(p.source.referenceId, p.id);
        setNotice(`Opened “${p.name}”. This project works in your browser; connect the local agent to work on real files.`, "fact");
      }
    },
    [connect, loadReference, loadImported],
  );

  /** SW-1 (experimental): a project just made in its turn is opened; one that was not is said, and nothing opens. */
  const listed = (made: Promise<import("./project-list").ListResult>): Promise<StoredProject | null> =>
    made.then((r) => {
      setProjects(listProjects());
      if (!r.ok) {
        setNotice(r.words, "failure");
        return null;
      }
      openProject(r.project.id);
      return r.project;
    });

  const newProject = useCallback(
    (input: { name: string; description?: string; source: ProjectSource }) => {
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") return listed(projectList()!.create(input));
      const p = createProject(input);
      setProjects(listProjects());
      openProject(p.id);
      return p;
    },
    [openProject],
  );

  /**
   * Open a packaged reference as an EXAMPLE workspace: teaching material, not
   * the user's project. Ephemeral by design — no StoredProject, no lastOpened
   * (a reload lands wherever you actually work), pristine on every open, and
   * clearly labeled by the shell. Explore and edit freely; nothing is kept.
   */
  const openExample = useCallback(
    (refId: string) => {
      const ref = REFERENCES[refId];
      if (!ref) return;
      setActiveProjectId(null);
      setLastOpened(null);
      sessionProvenance.current = {};
      setExampleProject({
        id: `example-${ref.id}`,
        name: `${ref.label} example`,
        description: ref.blurb,
        source: { kind: "reference", referenceId: ref.id },
        createdAt: 0,
        updatedAt: 0,
        lastOpenedAt: 0,
      });
      loadReference(ref.id); // no projectId: pristine, no delta
      setNotice(`${ref.label} example opened — a read-only reference. Explore freely; duplicate it into your projects to keep anything.`, "fact");
    },
    [loadReference],
  );

  /**
   * Make the open example yours: a real project on the same reference. Work
   * accepted during the example session (its in-memory examples delta) comes
   * along — "duplicate to keep what you build" is a promise, not a reset.
   */
  const duplicateExample = useCallback(() => {
    const refId = exampleProject?.source.kind === "reference" ? exampleProject.source.referenceId : null;
    const ref = refId ? REFERENCES[refId] : null;
    if (!ref || !refId) return null;
    const base = ((ref.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
    const live = ((contract?.examples as ExampleEntry[] | undefined) ?? base) as ExampleEntry[];
    const delta = examplesDelta(base, live);
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      // SW-1: the kept screens first, then the list, in one turn; the block information once the project is there.
      const provenance = { current: sessionProvenance.current };
      return listed(
        projectList()!.create({ name: `My ${ref.label} project`, description: "", source: { kind: "reference", referenceId: refId } }, delta).then((r) => {
          if (r.ok)
            void import("../experimental/blocks-runtime")
              .then((runtime) => runtime.copyProvenance(runtime.memoryProvenanceStore(provenance), runtime.projectProvenanceStore(r.project.id), live))
              .catch(() => undefined);
          return r;
        }),
      );
    }
    const p = createProject({ name: `My ${ref.label} project`, description: "", source: { kind: "reference", referenceId: refId } });
    if (delta.length > 0) saveExamplesDelta(p.id, delta);
    // Interface blocks (experimental): the session's provenance comes along
    // too, once every write already queued for it has landed, pruned against
    // the examples the duplicate keeps.
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
      void import("../experimental/blocks-runtime")
        .then((runtime) => runtime.copyProvenance(runtime.memoryProvenanceStore(sessionProvenance), runtime.projectProvenanceStore(p.id), live))
        .catch(() => undefined);
    }
    setProjects(listProjects());
    openProject(p.id); // clears the example workspace, merges the delta
    return p;
  }, [exampleProject, contract, openProject]);

  /**
   * Import a project from an exported file: validate it (fail-closed — the
   * profile must load), store its governed vocabulary inline, and open it.
   * Returns a typed result so the hub can state a refusal in plain words.
   */
  const importProject = useCallback(
    (text: string): { ok: true; name: string } | { ok: false; error: string } => {
      const parsed = parseProjectImport(text);
      if (!parsed.ok) return parsed;
      const p = createProject({ name: parsed.name, description: parsed.description, source: { kind: "imported" } });
      if (!saveVocab(p.id, parsed.vocab)) {
        rmStoredProject(p.id);
        return { ok: false, error: "This project is too large to keep in the browser, or local storage is full." };
      }
      // Flows travelled in the file (P4): persist them beside the vocabulary.
      // The same rollback applies — rmStoredProject clears vocab AND flows —
      // so a failed import never leaves a project missing part of its work.
      if (parsed.flows.length > 0 && !saveFlowsStore(p.id, parsed.flows)) {
        rmStoredProject(p.id);
        return { ok: false, error: "This project is too large to keep in the browser, or local storage is full." };
      }
      // Interface blocks (experimental): provenance travels in the file and is
      // kept only as far as the bundled sidecars can vouch for it. A default
      // build never reads it. An imported project is never eligible for
      // blocks, so what it keeps is inert until it is opened as one.
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
        try {
          const raw = (JSON.parse(text) as { blockProvenance?: unknown }).blockProvenance;
          const examples = ((parsed.vocab.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
          if (raw && typeof raw === "object") {
            void import("../experimental/blocks-runtime")
              .then((runtime) => runtime.importProvenance(runtime.projectProvenanceStore(p.id), raw, examples))
              .catch(() => undefined);
          }
        } catch {
          /* the file already parsed once; nothing more to carry */
        }
      }
      setProjects(listProjects());
      openProject(p.id);
      // A6a (P4): no build keeps a file's compositions yet, so the import says so rather than dropping them in silence.
      // The default build says it in the import's own notice, in place of the "Opened …" one just given; the
      // experimental build, whose "Opened …" toast shows one sentence and leaves, in a warning that stays.
      if (parsed.compositions === "present") {
        if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
          importWarnings.current += 1;
          setImportWarning({ id: importWarnings.current, text: compositionsNotKeptWarning(parsed.name) });
        } else {
          setNotice(importedWithoutCompositionsNotice(parsed.name), "fact");
          setImportDisclosure((n) => n + 1);
        }
      }
      return { ok: true, name: parsed.name };
    },
    [openProject, setNotice],
  );

  /**
   * Interface blocks (experimental): a project's block provenance, for its
   * project export and the beta's Catalog export (docs/blocks/HOST-ACTIONS.md).
   * An Example session keeps its own in memory. Default builds read none.
   */
  const blockProvenanceFor = useCallback(
    (id: string): Record<string, unknown> =>
      process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? (exampleProject && id === exampleProject.id ? sessionProvenance.current : loadBlockProvenance(id)) : {},
    [exampleProject],
  );

  /**
   * Export a project to a downloadable file — its identity plus its governed
   * vocabulary, nothing machine-specific. The OPEN project exports exactly
   * what's loaded (this session's edits included); a reference or imported
   * project can export from its source without opening; an agent project must
   * be open, because its vocabulary lives on your machine through the agent.
   */
  const exportProject = useCallback(
    (id: string) => {
      const p = getProject(id);
      if (!p) {
        setNotice("That project could not be found.");
        return;
      }
      let vocab: ProjectVocab | null = null;
      if (id === activeProjectId && contract && profile) {
        // The live working contract is already base + authored delta.
        vocab = { contract, profile, previewRegistry: (manifest?.previewRegistry ?? "wireframe") as PreviewRegistry };
      } else if (p.source.kind === "reference") {
        const ref = REFERENCES[p.source.referenceId];
        if (ref) {
          // A closed project still takes its authored work with it: base
          // reference + the persisted delta, exactly what opening would show.
          const base = ((ref.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
          const merged = { ...ref.contract, examples: mergeExamples(base, loadExamplesDelta(id)) };
          vocab = { contract: merged, profile: ref.profile, previewRegistry: (ref.manifest?.previewRegistry ?? "wireframe") as PreviewRegistry };
        }
      } else if (p.source.kind === "imported") {
        const stored = loadVocab(id);
        if (stored) {
          const base = ((stored.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
          vocab = { ...stored, contract: { ...stored.contract, examples: mergeExamples(base, loadExamplesDelta(id)) } };
        }
      }
      if (!vocab) {
        setNotice("Open this project first to export it — its vocabulary lives on your machine, through the agent.");
        return;
      }
      // Flows ride along (F6, additive on 0.1): the OPEN project exports its
      // live flows exactly as it exports its live contract; a closed one
      // exports what its store holds — the same work opening would show.
      const projectFlows = id === activeProjectId ? flows : loadFlowsStore(id);
      // Interface blocks (experimental): provenance is project data and rides
      // along, additive like flows. Default builds export none.
      const blockProvenance = blockProvenanceFor(id);
      downloadProjectExport(
        buildProjectExport({ name: p.name, description: p.description, vocab, exportedAt: new Date().toISOString(), flows: projectFlows, blockProvenance }),
      );
    },
    [activeProjectId, contract, profile, manifest, flows, blockProvenanceFor],
  );

  /** Return to the hub without loading a project (ends an example session). */
  const closeProject = useCallback(() => {
    setActiveProjectId(null);
    setExampleProject(null);
    sessionProvenance.current = {};
    setLastOpened(null);
    setFlows([]);
    clearBuildThread();
  }, []);

  // SW-1: the flag's choice between two whole functions, so the default build keeps its own unchanged.
  const renameProject = useCallback(
    process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
      ? (id: string, name: string, shown?: string) =>
          projectList()!.rename(id, name, shown ?? getProject(id)?.name ?? name).then((r) => {
            setProjects(listProjects());
            if (!r.ok) setNotice(r.words, "failure");
            return r.ok;
          })
      : (id: string, name: string) => {
          renameStoredProject(id, name);
          setProjects(listProjects());
        },
    [],
  );

  const duplicateProject = useCallback((id: string) => {
    if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1")
      return projectList()!.duplicate(id, getProject(id)?.name ?? "The project").then((r) => {
        setProjects(listProjects());
        // D1.3a: a copy starts with no compositions and no approvals; an approval is a decision about one project, and is
        // not transferred.
        setNotice(r.ok ? `Duplicated as “${r.project.name}”. Compositions and their approvals stay with the original; the copy starts with none.` : r.words, r.ok ? "confirmation" : "failure");
        return r.ok ? r.project : null;
      });
    const dup = dupStoredProject(id);
    setProjects(listProjects());
    return dup;
  }, []);

  const deleteProject = useCallback(
    (id: string) => {
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1")
        return projectList()!.remove(id, getProject(id)?.name ?? "The project").then((r) => {
          setProjects(listProjects());
          if (!r.ok) {
            setNotice(r.words, "failure");
            return false;
          }
          // D1.3a: the project's compositions and device approvals go after the project entry, so an interrupted delete
          // leaves only unreachable records, never a listed project with its compositions missing.
          void import("../experimental/workspace/project-records").then((m) => m.removeProjectRecords(undefined, id));
          if (getLastOpened() === id) setLastOpened(null);
          if (id === activeProjectId) {
            setActiveProjectId(null);
            setLastOpened(null);
            setFlows([]);
            clearBuildThread();
          }
          return true;
        });
      rmStoredProject(id);
      setProjects(listProjects());
      if (id === activeProjectId) {
        setActiveProjectId(null);
        setLastOpened(null);
        setFlows([]);
        clearBuildThread();
      }
    },
    [activeProjectId],
  );

  /**
   * Settle an operation whose answer was lost, then read the project back. Settling fences the operation if it was
   * not applied, so it can no longer write, and the read-back that follows is conclusive. Null when the agent cannot
   * be reached for either step: the outcome stays unknown.
   */
  const settleAndRead = useCallback(
    async (pending: Pick<UnconfirmedSave, "opId" | "judge" | "adopt">): Promise<Verdict | null> => {
      const settled = await agentSettle(projectPath, pending.opId);
      if (!settled.ok) return null;
      const persisted = await agentConnect(projectPath);
      if (!persisted.ok) return null;
      pending.adopt(persisted.value);
      return pending.judge(persisted.value);
    },
    [projectPath],
  );

  /**
   * One write through the agent, under the confirmed-save rule shared by every project write: nothing is shown until
   * the agent confirms it; a refusal or a rejected request leaves the confirmed state; an answer that never arrived is
   * settled and read back before anything is said, and is never resent. While a write is unresolved, no other write
   * starts, since it would be computed from a state that may be stale.
   */
  const persistThroughAgent = useCallback(
    async <V extends { ok: boolean; findings?: Array<{ message: string }> }>(spec: {
      label: string;
      send: (opId: string) => Promise<AgentResult<V>>;
      onSaved: (value: V) => void;
      judge: (persisted: ConnectPayload) => Verdict;
      adopt: (persisted: ConnectPayload) => void;
      /** Returns what the confirmation adds, if anything (A1, C-A1-2: the source record was not kept). */
      onConfirmed?: () => void | string | Promise<void | string>;
    }): Promise<SaveOutcome> => {
      if (unconfirmedRef.current) {
        return { saved: false, reason: "failed", message: `saves are paused until Composer checks whether ${unconfirmedRef.current.label} was saved` };
      }
      const opId = newOperationId();
      const outcome = classifyAgentSave(await spec.send(opId));
      if (outcome.kind === "saved") {
        spec.onSaved(outcome.value);
        return { saved: true };
      }
      if (outcome.kind === "refused") return { saved: false, reason: "refused", messages: outcome.messages, findings: outcome.findings };
      if (outcome.kind === "failed") return { saved: false, reason: "failed", message: outcome.message, answered: true, ...(outcome.findings ? { findings: outcome.findings } : {}) };
      const pending: UnconfirmedSave = { label: spec.label, opId, judge: spec.judge, adopt: spec.adopt, onConfirmed: spec.onConfirmed };
      const found = await settleAndRead(pending);
      if (found === "saved") return { saved: true, reconciled: true };
      if (found === "not-saved") return { saved: false, reason: "failed", message: `${outcome.message}; the agent confirmed the operation was not applied, and the project is unchanged` };
      if (found === "changed") return { saved: false, reason: "failed", message: `${outcome.message}; the project changed meanwhile, and Composer now shows what is saved there` };
      unconfirmedRef.current = pending;
      setUnconfirmed(pending);
      return { saved: false, reason: "unconfirmed", message: outcome.message };
    },
    [settleAndRead],
  );

  /**
   * The single flows save funnel (P4): state first (the session always keeps
   * working), then persistence per execution mode — browser projects through
   * the per-project store (the same quota-honest pattern as the examples
   * delta in saveContract), repository projects through the agent's
   * schema-gated save-flow route (Phase B), which preserves every other
   * project.json field and echoes the re-parsed manifest back.
   */
  const saveFlows = useCallback(
    async (next: Flow[]): Promise<SaveOutcome> => {
      if (mode === "agent") {
        if (!projectPath) return { saved: false, reason: "failed", message: "no project is connected" };
        // The agent writes the parsed flows, so compare in that form.
        const normalized = (value: unknown) => {
          const parsed = parseFlows(value ?? []);
          return parsed.ok ? parsed.flows : value;
        };
        const previous = flowsRef.current;
        setNotice("Saving: the flows…", "progress");
        const saved = await persistThroughAgent({
          label: "saving the flows",
          send: (opId) => agentSaveFlows(projectPath, next, opId),
          onSaved: (value) => {
            const confirmed = (value.manifest?.flows ?? next) as Flow[];
            flowsRef.current = confirmed;
            setFlows(confirmed);
            if (value.manifest) setManifest(value.manifest);
          },
          judge: (disk) => reconcileSave(normalized(disk.manifest.flows), normalized(next), normalized(previous)),
          adopt: (disk) => {
            const confirmed = (disk.manifest.flows ?? []) as Flow[];
            flowsRef.current = confirmed;
            setFlows(confirmed);
            setManifest(disk.manifest);
          },
        });
        setNotice(saved.saved ? "Flows saved." : notSavedNotice("saving the flows", saved), saved.saved ? "confirmation" : "failure");
        return saved;
      }
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && activeProjectId) {
        // SW-1: asked immediately before the write below, with nothing awaited in between, and before the page changes.
        const refused = pageWrites()!.refusal(activeProjectId, "journeys");
        if (refused) {
          setNotice(refused, "refusal");
          return { saved: false, reason: "refused", messages: [refused] };
        }
      }
      setFlows(next);
      const p = activeProjectId ? getProject(activeProjectId) : null;
      if (p && p.source.kind !== "agent") {
        if (!saveFlowsStore(p.id, next)) {
          setNotice("Saved for this session, but this browser's storage is full — your flows won't survive a reload. Export the project to keep them.", "failure");
        }
      }
      // SW-1: what is stored now is what this page last wrote, or still what it read when the write failed.
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && p && p.source.kind !== "agent") pageWrites()!.wrote(p.id, "journeys");
      return { saved: true, inMemory: true };
    },
    [mode, projectPath, activeProjectId, persistThroughAgent],
  );

  if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
    // SW-1: another tab's write replaced a change this page made to the list of projects: said, never left looking done. (What
    // another tab changes of the open project is said under the application bar: experimental/shell/external-changes.tsx.) The flag is a build-time constant, so a build calls this hook on every render or on none.
    useEffect(
      () =>
        pageWrites()!.onReplaced(({ text }) => {
          setNotice(text, "failure");
          setProjects(listProjects());
          return true;
        }),
      [],
    );
  }
  /** Entry point: reopen the last project if there is one; otherwise land on
   *  the hub with nothing loaded (first run). Projects replaced the auto-demo. */
  const bootstrapped = useRef(false);
  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    setProjects(listProjects());
    const last = getLastOpened();
    if (last && getProject(last)) openProject(last);
  }, [openProject]);

  const discover = useCallback(async () => {
    if (unconfirmedRef.current) {
      setNotice(`Discovery writes the contract, so it waits until Composer checks whether ${unconfirmedRef.current.label} was saved.`);
      return;
    }
    if (mode !== "agent") {
      setNotice("Discovery runs dspack-export on your machine — connect a project through the local agent first.");
      return;
    }
    setBusy("discovering");
    const result = await agentDiscover(projectPath);
    setBusy(null);
    if (!result.ok) {
      // dspack-export's refusal table speaks verbatim (e.g. human-owned sections).
      setNotice(`Discovery refused: ${result.error}`);
      return;
    }
    setContract(result.value.contract as Record<string, any>);
    setLedger(result.value.ledger);
    setRediscovery(null);
    recomputeEmit(result.value.contract as Record<string, any>, profile);
    setNotice(`Discovery complete: ${result.value.log}`, "confirmation");
  }, [mode, projectPath, profile, recomputeEmit]);

  /**
   * Section-scoped rediscovery (dspack-export regenerateSections): refresh
   * tool-owned sections, preserve human-owned + governance, add newly
   * discovered components. Refusals are the tool's own words.
   */
  const rediscover = useCallback(async () => {
    if (unconfirmedRef.current) {
      setNotice(`Rediscovery writes the contract, so it waits until Composer checks whether ${unconfirmedRef.current.label} was saved.`);
      return;
    }
    if (mode !== "agent") {
      setNotice("Rediscovery re-runs dspack-export on your machine; connect through the local agent first.");
      return;
    }
    setBusy("rediscovering");
    const result = await agentRediscover(projectPath);
    setBusy(null);
    if (!result.ok) {
      setNotice(`Rediscovery refused: ${result.error}`);
      return;
    }
    const v = result.value;
    setContract(v.contract as Record<string, any>);
    setLedger(v.ledger);
    setRediscovery(v.report);
    recomputeEmit(v.contract as Record<string, any>, profile);
    const c = v.report.components;
    const decisions = c.deletedAwaitingDecision.length + c.restoredConflict.length;
    setNotice(
      `Rediscovery merged per entry: ${c.added.length} added, ${c.refreshed.length} refreshed, ${c.unchanged.length} unchanged, ` +
        `${c.preservedEnriched.length} preserved human-owned, ${c.removedWithSource.length} removed with source` +
        (v.report.migration ? ` (ledger migrated to v2, ${v.report.migration} section)` : "") +
        (decisions ? ` — ${decisions} decision(s) awaiting you below.` : "."),
    );
  }, [mode, projectPath, profile, recomputeEmit]);

  /** Show a contract the project has confirmed: the document, its ledger, and the live emit. */
  const showConfirmed = useCallback(
    (doc: Record<string, any>, confirmedLedger?: unknown) => {
      contractRef.current = doc;
      setContract(doc);
      if (confirmedLedger) setLedger(confirmedLedger as LedgerStatus);
      else void refreshLedger(doc);
      recomputeEmit(doc, profile);
    },
    [refreshLedger, recomputeEmit, profile],
  );

  /**
   * Persist the contract. In a browser project the document is the session's own (and its examples delta is stored
   * per project), so it applies at once. Through the agent, nothing is shown until the project confirms the write:
   * a refusal or a rejected request leaves the last confirmed document on screen, and an answer that never arrived is
   * reconciled against the file before anything is said. Only `saved: true` may be described as done.
   */
  const saveContract = useCallback(
    async (doc: Record<string, any>, intent?: { label: string; onConfirmed?: () => void }): Promise<SaveOutcome> => {
      if (mode !== "agent") {
        if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && activeProjectId) {
          // SW-1: as for journeys. Nothing below is awaited before the write.
          const refused = pageWrites()!.refusal(activeProjectId, "screens");
          if (refused) {
            setNotice(refused, "refusal");
            return { saved: false, reason: "refused", messages: [refused] };
          }
        }
        setContract(doc);
        void refreshLedger(doc);
        recomputeEmit(doc, profile);
        // The project's authored delta — worked examples added or edited on
        // top of its base vocabulary — persists per project id. Recomputed
        // fresh from live-vs-base on every save; the canonical reference (or
        // imported snapshot) is never mutated. Everything else about a
        // browser project's contract stays session-only, as the views say.
        const p = activeProjectId ? getProject(activeProjectId) : null;
        if (p && p.source.kind !== "agent") {
          const base =
            p.source.kind === "reference"
              ? (((REFERENCES[p.source.referenceId]?.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[])
              : (((loadVocab(p.id)?.contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[]);
          const live = ((doc.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
          if (!saveExamplesDelta(p.id, examplesDelta(base, live))) {
            setNotice("Saved for this session, but this browser's storage is full — your work won't survive a reload. Export the project to keep it.", "failure");
          }
          if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") pageWrites()!.wrote(p.id, "screens");
          // Interface blocks (experimental): provenance for an example that
          // vanished, or whose surface was edited, is dropped with the save.
          if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
            void import("../experimental/blocks-runtime")
              .then((runtime) => runtime.gcProvenance(runtime.projectProvenanceStore(p.id), live))
              .catch(() => undefined);
          }
        } else if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1") {
          // No stored project: an Example session, which keeps its provenance
          // in memory. A save prunes it the same way, so "duplicate to keep"
          // carries nothing stale; outside a session the map is empty.
          const live = ((doc.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[];
          void import("../experimental/blocks-runtime")
            .then((runtime) => runtime.gcProvenance(runtime.memoryProvenanceStore(sessionProvenance), live))
            .catch(() => undefined);
        }
        return { saved: true, inMemory: true };
      }
      const previous = contractRef.current;
      const saved = await persistThroughAgent({
        label: intent?.label ?? "this change",
        send: (opId) => agentSave(projectPath, "contract", doc, opId),
        onSaved: (value) => {
          showConfirmed(doc, value.ledger);
          setNotice("Contract saved.", "confirmation");
        },
        judge: (disk) => reconcileSave(disk.contract, doc, previous),
        adopt: (disk) => {
          if (disk.contract) showConfirmed(disk.contract as Record<string, any>, disk.ledger);
        },
        onConfirmed: intent?.onConfirmed,
      });
      return saved;
    },
    [mode, projectPath, refreshLedger, recomputeEmit, profile, activeProjectId, showConfirmed, persistThroughAgent],
  );

  /** Persist the emit profile, under the same confirmed-save rule as the contract. */
  const saveProfile = useCallback(
    async (doc: Record<string, any>): Promise<SaveOutcome> => {
      if (mode !== "agent") {
        setProfile(doc);
        recomputeEmit(contract, doc);
        return { saved: true, inMemory: true };
      }
      const previous = profileRef.current;
      setNotice("Saving: the profile…", "progress");
      const saved = await persistThroughAgent({
        label: "saving the profile",
        send: (opId) => agentSave(projectPath, "profile", doc, opId),
        onSaved: () => {
          profileRef.current = doc;
          setProfile(doc);
          recomputeEmit(contractRef.current, doc);
        },
        judge: (disk) => reconcileSave(disk.profile, doc, previous),
        adopt: (disk) => {
          profileRef.current = disk.profile as Record<string, any> | null;
          setProfile(disk.profile as Record<string, any> | null);
          recomputeEmit(contractRef.current, disk.profile as Record<string, any> | null);
        },
      });
      setNotice(saved.saved ? "Profile saved." : notSavedNotice("saving the profile", saved), saved.saved ? "confirmation" : "failure");
      return saved;
    },
    [mode, projectPath, contract, recomputeEmit, persistThroughAgent],
  );

  /**
   * Ledger-v2 decisions. Every one is a named human action on the contract
   * document — the tool computes the edit, the person authorizes it, the
   * ordinary save path (ledger-preserving, shape-gated) persists it.
   */
  const resolveDeletion = useCallback(
    async (id: string, decision: "restore" | "tombstone") => {
      if (!contract || decisionLock.current) return;
      decisionLock.current = true;
      setBusy(decision === "restore" ? "restoring" : "tombstoning");
      try {
      const result = decision === "restore" ? restoreComponent(contract, id) : addTombstone(contract, id);
      if (!result.ok) {
        setNotice(`Cannot ${decision} '${id}': ${result.reason}`);
        return;
      }
      const label = decision === "restore" ? `restoring '${id}'` : `tombstoning '${id}'`;
      const retire = () =>
        setRediscovery((r) =>
          r
            ? {
                ...r,
                components: {
                  ...r.components,
                  deletedAwaitingDecision: r.components.deletedAwaitingDecision.filter((d) => d !== id),
                  ...(decision === "tombstone" ? { suppressed: [...r.components.suppressed, id] } : {}),
                },
              }
            : r,
        );
      setNotice(`Saving: ${label}…`, "progress");
      const saved = await saveContract(result.document, { label, onConfirmed: retire });
      if (!saved.saved) {
        setNotice(notSavedNotice(label, saved), "failure");
        return;
      }
      retire();
      setNotice(
        decision === "restore"
          ? `'${id}' will be restored from source on the next rediscovery (deletion memory cleared).`
          : `'${id}' tombstoned: rediscovery will never re-add it. Remove the tombstone in the Repository view to undo.`,
      );
      } finally {
        decisionLock.current = false;
        setBusy(null);
      }
    },
    [contract, saveContract],
  );

  /**
   * The ratified restoredConflict outcomes, phrased as intent:
   * - keep nested: tombstone the id + retire the memory (a document edit
   *   saved through the ordinary ledger-preserving path); the conflict
   *   stops reporting on subsequent rediscoveries.
   * - restore top-level: a one-shot explicit intent passed to the tool —
   *   the entry returns from fresh extraction as tool-owned alongside the
   *   nested authored one. Refusals are the tool's words verbatim.
   * Not calling either is the third outcome: nothing changes, the memory
   * and the report persist.
   */
  const resolveConflict = useCallback(
    async (id: string, decision: "keep-nested" | "restore-top-level") => {
      if (!contract || decisionLock.current) return;
      decisionLock.current = true;
      setBusy(decision === "keep-nested" ? "keeping nested" : "restoring");
      try {
      if (decision === "keep-nested") {
        const result = addTombstone(contract, id);
        if (!result.ok) {
          setNotice(`Cannot keep '${id}' nested: ${result.reason}`);
          return;
        }
        const label = `keeping '${id}' nested`;
        const retire = () =>
          setRediscovery((r) =>
            r
              ? {
                  ...r,
                  components: {
                    ...r.components,
                    restoredConflict: r.components.restoredConflict.filter((c) => c.id !== id),
                    suppressed: [...r.components.suppressed, id],
                  },
                }
              : r,
          );
        setNotice(`Saving: ${label}…`, "progress");
        const saved = await saveContract(result.document, { label, onConfirmed: retire });
        if (!saved.saved) {
          setNotice(notSavedNotice(label, saved), "failure");
          return;
        }
        retire();
        setNotice(`Keeping '${id}' nested: rediscovery will never re-add the top-level entry (tombstoned; removable in the Repository view).`);
        return;
      }
      if (mode !== "agent") {
        setNotice("Restoring the top-level entry re-runs dspack-export on your machine; connect through the local agent first.");
        return;
      }
      const label = `restoring '${id}' top-level`;
      const retire = () =>
        setRediscovery((r) => (r ? { ...r, components: { ...r.components, restoredConflict: r.components.restoredConflict.filter((c) => c.id !== id) } } : r));
      setNotice(`Saving: ${label}…`, "progress");
      const restored = await persistThroughAgent({
        label,
        send: (opId) => agentRediscover(projectPath, [id], opId),
        onSaved: (v) => {
          showConfirmed(v.contract as Record<string, any>, v.ledger);
          setRediscovery(v.report);
        },
        // The tool merged from source, so the only claim to check is the one the person made: the entry is top-level.
        judge: (disk) => (((disk.contract?.components as Record<string, unknown> | undefined) ?? {})[id] !== undefined ? "saved" : "not-saved"),
        adopt: (disk) => {
          if (disk.contract) showConfirmed(disk.contract as Record<string, any>, disk.ledger);
        },
        onConfirmed: retire,
      });
      if (!restored.saved) {
        // The tool's refusal is its own words; anything else is a save that did not complete.
        setNotice(restored.reason === "failed" && restored.answered ? `Restore refused: ${restored.message}` : notSavedNotice(label, restored));
        return;
      }
      if (restored.reconciled) {
        retire();
        setNotice(`'${id}' restored as a top-level component (confirmed from the project after the agent's answer was lost).`);
        return;
      }
      setNotice(`'${id}' restored as a top-level component (tool-owned); your nested representation is untouched — both now exist.`);
      } finally {
        decisionLock.current = false;
        setBusy(null);
      }
    },
    [contract, mode, projectPath, saveContract, showConfirmed, persistThroughAgent],
  );

  const clearTombstone = useCallback(
    async (id: string) => {
      if (!contract || decisionLock.current) return;
      decisionLock.current = true;
      setBusy("removing tombstone");
      try {
      const result = removeTombstone(contract, id);
      if (!result.ok) {
        setNotice(`Cannot remove tombstone '${id}': ${result.reason}`);
        return;
      }
      const label = `removing the tombstone on '${id}'`;
      setNotice(`Saving: ${label}…`, "progress");
      const saved = await saveContract(result.document, { label });
      if (!saved.saved) {
        setNotice(notSavedNotice(label, saved), "failure");
        return;
      }
      setNotice(`Tombstone removed: the next rediscovery may re-add '${id}'.`, "confirmation");
      } finally {
        decisionLock.current = false;
        setBusy(null);
      }
    },
    [contract, saveContract],
  );

  /** Resolve an unconfirmed save: settle its operation, then read the project back. Saves resume only then. */
  const checkSavedState = useCallback(async () => {
    const pending = unconfirmedRef.current;
    if (!pending || decisionLock.current) return;
    decisionLock.current = true;
    setBusy("checking");
    try {
      const found = await settleAndRead(pending);
      if (found === null) {
        setNotice(`Composer still cannot reach the project to check whether ${pending.label} was saved. Saves stay paused; check again once the agent is running.`);
        return;
      }
      unconfirmedRef.current = null;
      setUnconfirmed(null);
      if (found === "saved") {
        // A1, C-A1-2: what the save's own confirmation would have added (that the source record was not kept) is said
        // with the check, not replaced by it. The experimental build keeps it in its standing warning instead.
        const note = await pending.onConfirmed?.();
        const added = typeof note === "string" && note && process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL !== "1" ? ` ${note}` : "";
        setNotice(`Checked: ${pending.label} was saved.${added}`, "confirmation");
      } else if (found === "not-saved") {
        setNotice(`Checked: ${pending.label} was not saved, and it can no longer be applied. Nothing changed in the project; you can try again.`);
      } else {
        setNotice(`Checked: the project changed while saving, and Composer now shows what is saved there. Review ${pending.label} and try again if it is still needed.`);
      }
    } finally {
      decisionLock.current = false;
      setBusy(null);
    }
  }, [settleAndRead]);

  const acceptFreshFact = useCallback(
    async (componentId: string, fact: FreshFact) => {
      if (!contract || decisionLock.current) return;
      decisionLock.current = true;
      setBusy("accepting");
      try {
      const result = applyFreshFact(contract, componentId, fact);
      if (!result.ok) {
        setNotice(`Cannot accept ${fact.path} on '${componentId}': ${result.reason}`);
        return;
      }
      const label = `accepting ${fact.path} into '${componentId}'`;
      const retire = () =>
        setRediscovery((r) =>
          r
            ? {
                ...r,
                components: {
                  ...r.components,
                  preservedEnriched: r.components.preservedEnriched.map((p) =>
                    p.id === componentId ? { ...p, freshDelta: p.freshDelta.filter((f) => f.path !== fact.path) } : p,
                  ),
                },
              }
            : r,
        );
      setNotice(`Saving: ${label}…`, "progress");
      const saved = await saveContract(result.document, { label, onConfirmed: retire });
      if (!saved.saved) {
        setNotice(notSavedNotice(label, saved), "failure");
        return;
      }
      retire();
      setNotice(`Accepted ${fact.path} into '${componentId}' (the entry stays human-owned).`, "confirmation");
      } finally {
        decisionLock.current = false;
        setBusy(null);
      }
    },
    [contract, saveContract],
  );

  /* ---------------- Build (chat-driven creation) ---------------- */
  const [buildTurns, setBuildTurns] = useState<BuildTurn[]>([]);
  // In-progress flow composition, lifted out of BuildView so the view can
  // unmount without taking the plan with it (see FlowComposition).
  const [flowComposition, setFlowComposition] = useState<FlowComposition>(EMPTY_FLOW_COMPOSITION);
  const [buildBusy, setBuildBusy] = useState(false);
  // Interface blocks (experimental; docs/BLOCKS.md). The preference reads as
  // off in default builds. A block an invariant failure disabled stays off
  // for the page session. An Example session's provenance lives in memory
  // and travels with "duplicate to keep".
  const [experimental, setExperimentalState] = useState<ExperimentalPreferences>(() => loadExperimental());
  const setExperimental = useCallback((next: ExperimentalPreferences) => {
    setExperimentalState(next);
    saveExperimental(next);
  }, []);
  const disabledBlocks = useRef(new Set<string>());
  const sessionProvenance = useRef<Record<string, unknown>>({});
  // The auto-select correction below must NOT run against the ["scripted"]
  // placeholder before the first real fetch: that list omits "hosted-ai", so
  // correcting against it would silently downgrade a stored, deliberately-
  // chosen Hosted to scripted on every reload. `loaded` lives in the SAME
  // state as the list it describes: as a ref it flipped the moment a fetch
  // landed, so an effect from a render computed just before (the agent coming
  // up) read loaded=true beside the stale placeholder and downgraded Hosted.
  // `withAgent`: whether the list was fetched with the agent's models joined in,
  // so a list fetched before the agent answered is never read as final.
  const [models, setModels] = useState<{ list: string[]; loaded: boolean; withAgent: boolean }>({ list: ["scripted"], loaded: false, withAgent: false });
  const buildModels = models.list;
  // Configured local providers (remembered endpoint + model per provider; NO
  // secret) and the active model ref persist across reloads. The OpenAI-
  // compatible key is held in memory for the session only — never written to
  // storage, never leaves for anywhere but the agent.
  const [storedProviders, setStoredProviders] = useState<StoredProviders>(() => loadStoredProviders());
  const [openaiKey, setOpenaiKey] = useState<string>("");
  const [activeModel, setActiveModelRaw] = useState<string>(() => loadStoredProviders().active ?? "");
  const buildStream = useRef<{ cancel(): void } | null>(null);
  const turnSeq = useRef(0);

  // Selecting a model persists it, so a reload reopens the same provider.
  const setActiveModel = useCallback((ref: string) => {
    setActiveModelRaw(ref);
    setStoredProviders((s) => {
      const next = { ...s, active: ref };
      saveStoredProviders(next);
      return next;
    });
  }, []);

  // Configure a local provider from Settings: remember its endpoint + model and
  // make it active. Any credential stays in memory via setOpenaiKey.
  const configureLocalProvider = useCallback((kind: LocalKind, baseUrl: string, model: string) => {
    const ref = `${kind}:${model}`;
    setStoredProviders((s) => {
      const next: StoredProviders = { ...s, [kind]: { baseUrl, model }, active: ref };
      saveStoredProviders(next);
      return next;
    });
    setActiveModelRaw(ref);
  }, []);

  // The run-time provider config is DERIVED from the active ref + the remembered
  // endpoint + the in-memory key — one source of truth, nothing to keep in sync.
  const providerConfig = useMemo<ProviderConfig | null>(() => {
    const kind = localKindOf(activeModel);
    if (!kind) return null;
    const remembered = kind === "ollama" ? storedProviders.ollama : storedProviders.openai;
    return {
      kind,
      model: modelOf(activeModel),
      ...(remembered?.baseUrl ? { baseUrl: remembered.baseUrl } : {}),
      ...(kind === "openai" && openaiKey ? { apiKey: openaiKey } : {}),
    };
  }, [activeModel, storedProviders, openaiKey]);

  useEffect(() => {
    // Both providers can be reachable at once, so offer the UNION. The hosted
    // ORIGIN alone decides whether "hosted-ai" is available (scripted alone, or
    // scripted + hosted-ai when the deployed AI Gateway Worker is live) — that
    // answer is independent of the agent, so hostedModels() is always consulted.
    // When the agent is up, its models (scripted + any local Ollama) join the
    // list. Net effect: Hosted stays selectable alongside Local whenever both
    // are reachable, instead of dropping out the moment the agent connects.
    let cancelled = false;
    const sources = agentUp ? [hostedModels(), agentModels()] : [hostedModels()];
    void Promise.all(sources).then((lists) => {
      if (cancelled) return;
      setModels({ list: [...new Set(lists.flat())], loaded: true, withAgent: agentUp });
    });
    return () => {
      cancelled = true;
    };
  }, [agentUp]);

  // Keep the active model valid: a configured LOCAL provider (any local ref) is
  // honored even when absent from the auto-discovered list; a valid current
  // choice (Hosted included, now that the union keeps it in the list) is left
  // alone; otherwise fall back to hosted (the wow moment) or scripted. Skip the
  // pre-fetch placeholder: correcting against ["scripted"] would clobber a
  // deliberately chosen Hosted before the real list arrives.
  useEffect(() => {
    if (!models.loaded) return;
    setActiveModelRaw((cur) => {
      if (cur && (buildModels.includes(cur) || isLocalRef(cur))) return cur;
      if (mode !== "agent" && buildModels.includes("hosted-ai")) return "hosted-ai";
      if (agentUp && buildModels.some((m) => m.startsWith("ollama:"))) return buildModels.find((m) => m.startsWith("ollama:"))!;
      return buildModels[0] ?? "scripted";
    });
  }, [models, buildModels, mode, agentUp]);

  // Can anything here generate from the user's words? Hosted counts when the
  // deployed Worker offers it; a local model counts only when the running
  // agent lists one, or an OpenAI-compatible provider has its session key (a
  // remembered provider setting alone is not a reachable model).
  // "unknown" until the agent probe has answered and the list reflects it, so
  // nothing is said that the next moment contradicts.
  const generationAvailability: ComposerState["generationAvailability"] =
    !agentProbed || !models.loaded || models.withAgent !== agentUp
      ? "unknown"
      : buildModels.includes("hosted-ai") || (agentUp && (buildModels.some(isLocalRef) || (!!storedProviders.openai && !!openaiKey)))
        ? "available"
        : "replay-only";

  // What Build's model switch offers: the auto list plus any configured local
  // provider and the current active ref (so an OpenAI/custom model is present).
  const selectableModels = useMemo(() => {
    const set = new Set<string>(buildModels);
    if (storedProviders.ollama) set.add(`ollama:${storedProviders.ollama.model}`);
    if (storedProviders.openai) set.add(`openai:${storedProviders.openai.model}`);
    if (activeModel) set.add(activeModel);
    return [...set];
  }, [buildModels, storedProviders, activeModel]);

  const readiness = useMemo(
    () => buildReadiness({ contract, profile, findings: emit ? emit.findings : null, emitOk: emit?.ok ?? false }),
    [contract, profile, emit],
  );

  const clearBuildThread = useCallback(() => {
    buildStream.current?.cancel();
    buildStream.current = null;
    setBuildTurns([]);
    setBuildBusy(false);
    // A1, C-A1-2: the provenance warning belongs to the project its save was made in.
    setSourceWarning(null);
    // A composition belongs to the project it was planned in — every caller of
    // this is a project transition (open, close, connect, import).
    setFlowComposition(EMPTY_FLOW_COMPOSITION);
  }, []);

  /**
   * One chat turn, GOAL-FIRST: the user describes an outcome; the Composer
   * (1) infers the governed context (intent) + judges whether the approved
   * vocabulary can express it, then (2) runs the unchanged deterministic
   * pipeline under that context. Intent is inferred, never a prerequisite. A
   * vocabulary gap becomes a conversational turn (loop #2), not a silent
   * failure. A refinement preserves the ORIGINAL goal's context and seeds the
   * prior surface; every gate runs again; prior turns stay for audit.
   */
  const runBuild = useCallback(
    async (input: {
      goal: string;
      modelRef: string;
      /** A change to a draft: `true` changes the newest draft that passed; in the experimental build, a draft's id
       * changes that draft (V6b's Try again repeats a change against the draft it was made from). */
      refine?: boolean | number;
      intentOverride?: string;
      flowStepHint?: { flowId: string; stepId: string; title: string };
      plan?: GoalPlan;
    }): Promise<"passed" | "failed" | "vocab-gap" | "not-run"> => {
      if (buildBusy) return "not-run";
      if (!contract || !profile) {
        setNotice("No project loaded yet.");
        return "not-run";
      }
      // A local provider runs through the agent; without it, don't silently
      // fall back to a different provider — say so and stop.
      if (isLocalRef(input.modelRef) && !agentUp) {
        // H3: where the agent runs is known, and where its model runs is not: its address can be another computer's, and Ollama can pass a
        // request on (DISCLOSURES.md, section 14). Said so in the redesigned interface; the public site's present one keeps its words.
        setNotice(
          process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
            ? "This model is reached through the local agent, which isn’t running. Start it (pnpm --filter agent dev), or choose Hosted or Scripted in Settings."
            : "This model runs on your machine through the local agent, which isn’t running. Start it (pnpm --filter agent dev), or choose Hosted or Scripted in Settings.",
        );
        return "not-run";
      }
      // Only a completed, passing turn can seed a refinement (#43).
      const prior = !input.refine
        ? undefined
        : process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && typeof input.refine === "number"
          ? buildTurns.find((t) => t.id === input.refine && canRefineTurn(t.progress))
          : [...buildTurns].reverse().find((t) => canRefineTurn(t.progress));
      if (input.refine && !prior) {
        setNotice("Nothing to refine yet — refinement starts from a completed build that passed its gates.");
        return "not-run";
      }
      setBuildBusy(true);
      // Every timing is measured from submit, planning included.
      const t0 = performance.now();
      const id = ++turnSeq.current;
      const turn: BuildTurn = {
        id,
        prompt: input.goal,
        intent: prior?.intent ?? "",
        modelRef: input.modelRef,
        refinement: !!prior,
        ...(prior ? { parentId: prior.id } : {}),
        ...(input.flowStepHint ? { flowStepHint: input.flowStepHint } : {}),
        progress: { status: "streaming", attempts: [] },
        gaps: [],
        kind: "surface",
        planPending: !prior,
      };
      setBuildTurns((prev) => [...prev, turn]);

      // --- BLOCKS (experimental; docs/BLOCKS.md): only an experimental build
      // with the preference on offers blocks, and only to a packaged reference
      // project or Example session on its unedited base, built in the
      // browser, and only what the beta's switch lists (read fresh for every
      // build). Any failure here means no blocks, said on the turn. Default
      // builds fold this whole branch away. ---
      type BlockRuntime = typeof import("../experimental/blocks-runtime");
      let runtime: BlockRuntime | null = null;
      let blockCtx: Awaited<ReturnType<BlockRuntime["blockContext"]>> | null = null;
      let blockNote: string | undefined;
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && experimental.blocks) {
        try {
          runtime = await import("../experimental/blocks-runtime");
          const source = (exampleProject ?? (activeProjectId ? getProject(activeProjectId) : null))?.source ?? null;
          const inBrowser = input.modelRef === "hosted-ai" || (mode !== "agent" && !isLocalRef(input.modelRef));
          const beta = await runtime.readBlocksBeta();
          blockCtx = await runtime.blockContext({ mode, source, inBrowser, contract, profile, disabled: disabledBlocks.current, beta });
          if (blockCtx.reason) blockNote = `No interface blocks for this build: ${blockCtx.reason}${blockCtx.detail ? ` (${blockCtx.detail})` : ""}.`;
        } catch (error) {
          runtime = null;
          blockCtx = null;
          blockNote = `Interface blocks were not offered: ${error instanceof Error ? error.message : String(error)}.`;
        }
      }

      // --- ROUTE: infer the governed context (fresh builds only; a refinement
      // keeps the original goal's context so it never re-routes mid-thread) ---
      let plan: GoalPlan;
      let planCalls: ModelCallRecord[] = [];
      let planMs: number | undefined;
      if (prior?.plan) {
        plan = prior.plan;
        // A refinement never inherits the first turn's block choice: its block
        // run, if any, is decided from the prior TRACE (blockRunFor), and the
        // context line must not claim a block this turn did not use.
        if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && plan.block) {
          const { block: _inherited, ...rest } = plan;
          plan = rest;
        }
      } else if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && input.plan) {
        // V6 close R5: Try again on a first request keeps the plan the request was made with. Planning it again would
        // spend a call and could read the same words as another purpose. Its block choice is made afresh, as for any run.
        const { block: _earlier, ...rest } = input.plan;
        plan = rest;
        if (runtime && blockCtx) plan = { ...plan, block: runtime.chooseBlock({ ctx: blockCtx, plan, intent: input.intentOverride ?? plan.intent, modelRef: input.modelRef, goal: input.goal }) };
      } else {
        ({ plan, calls: planCalls } = await planGoal(input.goal, input.modelRef, contract, blockCtx && blockCtx.offered.length > 0 ? { blocks: blockCtx.offered } : {}));
        planMs = performance.now() - t0;
        if (input.intentOverride)
          plan =
            process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
              ? // V4: a purpose chosen for the build (Options, a starter, a journey's step) replaces the planner's reason,
                // which names the context it would have worked out from the words, not the one used.
                { ...plan, intent: input.intentOverride, source: "model", reason: plan.intent === input.intentOverride ? plan.reason : "Chosen for this build." }
              : { ...plan, intent: input.intentOverride, source: "model" };
        // The block choice is made on the FINAL context: scripted selects
        // deterministically; a hosted answer is re-checked after an override.
        if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && runtime && blockCtx) {
          plan = { ...plan, block: runtime.chooseBlock({ ctx: blockCtx, plan, intent: input.intentOverride ?? plan.intent, modelRef: input.modelRef, goal: input.goal }) };
        }
      }
      const intent = input.intentOverride ?? plan.intent;
      // Demo replay: name the sample scripted mode will play, before it plays.
      // A refinement carries the thread's root sample: as `replayOf` when the
      // refinement is itself scripted (a replay), as `replayAncestor` when a
      // model applies it (not a replay, but its thread began with one). When
      // a block may be chosen, the sample is only known once the run ends.
      const threadRoot = prior ? (prior.replayOf ?? prior.replayAncestor) : undefined;
      const mayPlayBlock = !!runtime && !!blockCtx && !blockCtx.reason;
      let replayOf: ReplaySource | undefined;
      let replayAncestor: ReplaySource | undefined;
      if (input.modelRef === "scripted") {
        replayOf = prior ? threadRoot : mayPlayBlock ? undefined : sampleFor(contract, intent);
      } else if (threadRoot) {
        replayAncestor = threadRoot;
      }
      setBuildTurns((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, plan, intent, planPending: false, calls: planCalls, ...(blockNote ? { blockNote } : {}), ...(replayOf ? { replayOf } : {}), ...(replayAncestor ? { replayAncestor } : {}) }
            : t,
        ),
      );

      // --- GAP: the approved vocabulary cannot express this goal. No generation
      // is attempted (inventing a component would violate governance); the gap
      // is surfaced conversationally as the bridge toward catalog evolution. ---
      if (!prior && plan.feasible === false && plan.missingCapability) {
        const timings = turnTimings([], { totalMs: performance.now() - t0, ...(planMs !== undefined ? { planMs } : {}) });
        setBuildTurns((prev) =>
          prev.map((t) => (t.id === id ? { ...t, kind: "vocab-gap", progress: { status: "finished", attempts: [] }, timings } : t)),
        );
        buildStream.current = null;
        setBuildBusy(false);
        return "vocab-gap";
      }

      // --- BLOCK RUN (experimental): a fresh build with a selected block, a
      // compact refinement, a visible switch, or null, which is today's path
      // with no trace. ---
      let blockRun: Awaited<ReturnType<BlockRuntime["blockRunFor"]>> = null;
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && runtime && blockCtx) {
        try {
          blockRun = await runtime.blockRunFor({
            ctx: blockCtx,
            choice: plan.block ?? { id: null, reason: "the planner did not answer the block question", source: "omitted" },
            intent,
            goal: input.goal,
            preferenceOn: experimental.blocks,
            ...(prior ? { prior: { prompt: prior.prompt, progress: prior.progress } } : {}),
          });
        } catch (error) {
          blockRun = null;
          const note = `Interface blocks were not used: ${error instanceof Error ? error.message : String(error)}.`;
          setBuildTurns((prev) => prev.map((t) => (t.id === id ? { ...t, blockNote: note } : t)));
        }
      }

      // --- GENERATE: the SAME deterministic pipeline, now under the inferred
      // context. Two homes (agent over your files; browser over the demo);
      // both stream identical AG-UI events into foldBuildEvents. ---
      const events: Array<Record<string, unknown>> = [];
      // The same events, stamped on arrival, for the turn's timings.
      const stamped: Array<{ atMs: number; event: Record<string, unknown> }> = [];
      // In-browser runs record every call at the transport boundary (the
      // record of truth); agent runs have no such boundary here, so their
      // calls are read from the audit report.
      const recorder = createCallRecorder();
      let inBrowserRun = false;
      const turnCalls = (progress: BuildTurnProgress): ModelCallRecord[] | undefined => {
        if (inBrowserRun) return [...planCalls, ...recorder.calls];
        if (!progress.report) return progress.status === "streaming" ? planCalls : undefined;
        return [...planCalls, ...callsFromReport(progress.report, { refinement: !!prior })];
      };
      const update = () => {
        const progress = foldBuildEvents(events);
        const calls = turnCalls(progress);
        setBuildTurns((prev) => prev.map((t) => (t.id === id ? { ...t, progress, gaps: vocabularyGap(progress), calls } : t)));
      };
      const runInput = {
        path: projectPath,
        // Fresh builds generate from the model's clean restatement of the goal;
        // refinements carry the raw instruction against the prior surface.
        prompt: prior ? input.goal : plan.restated,
        intent,
        modelRef: input.modelRef,
        // A configured LOCAL provider (Ollama/OpenAI-compatible) rides along so
        // the agent runs the request against your own model.
        ...(providerConfig ? { provider: providerConfig } : {}),
        ...(prior ? { conversation: refinementConversation(prior.prompt, prior.progress.surface) } : {}),
      };
      // Route by PROVIDER first, so the invariant holds wherever a ref is
      // selectable. Hosted became offerable alongside local models the moment
      // the agent is up (the union above), and it must ALWAYS run through the
      // in-browser AI Gateway twin (/api/propose) — never the agent, which has
      // no "hosted-ai" adapter and would fail on it. One pipeline, four homes:
      //   • hosted-ai              → the in-browser twin (/api/propose), any mode;
      //   • agent project          → the agent over your files (/project/run);
      //   • hosted/reference + LOCAL → the agent over the browser-supplied
      //     vocabulary (/generate) — how a hosted project runs your own model;
      //   • hosted/reference + scripted → the in-browser twin.
      const inBrowser = (inp: typeof runInput, handlers: Parameters<typeof streamHostedBuild>[1]) => {
        inBrowserRun = true;
        return streamHostedBuild(inp, handlers, { contract, profile }, { recorder, ...(blockRun ? { block: blockRun } : {}) });
      };
      const runStream =
        input.modelRef === "hosted-ai"
          ? inBrowser
          : mode === "agent"
            ? streamProjectRun
            : isLocalRef(input.modelRef)
              ? (inp: typeof runInput, handlers: Parameters<typeof streamHostedBuild>[1]) =>
                  streamAgentInline(inp, handlers, { contract, profile })
              : inBrowser;
      await new Promise<void>((resolve) => {
        buildStream.current = runStream(runInput, {
          onEvent: (event) => {
            events.push(event);
            stamped.push({ atMs: performance.now() - t0, event });
            update();
          },
          onError: (message) => {
            const event = { type: "RUN_ERROR", message };
            events.push(event);
            stamped.push({ atMs: performance.now() - t0, event });
            update();
            resolve();
          },
          onComplete: () => resolve(),
        });
      });
      buildStream.current = null;
      // The turn is over: settle its calls (a failed request records on
      // throw, after the last event) and its timings.
      const final = foldBuildEvents(events);
      const timings = turnTimings(stamped, { totalMs: performance.now() - t0, ...(planMs !== undefined ? { planMs } : {}) });
      const finalCalls = turnCalls(final);
      // A fresh scripted build whose sample waited on the block choice: the
      // block's own example call when a block played, the purpose's sample
      // otherwise.
      const lateReplay: ReplaySource | undefined =
        input.modelRef === "scripted" && !prior && mayPlayBlock
          ? final.block?.outcome === "block"
            ? (() => {
                const blockId = String((final.block as { selected?: { id?: string } }).selected?.id ?? "");
                return { id: `block:${blockId}`, name: `The ${blockId} block's example` };
              })()
            : sampleFor(contract, intent)
          : undefined;
      setBuildTurns((prev) => prev.map((t) => (t.id === id ? { ...t, calls: finalCalls, timings, ...(lateReplay ? { replayOf: lateReplay } : {}) } : t)));
      // A block whose template failed a deterministic check is disabled for
      // the rest of the page session: the defect is in the data, not the goal.
      if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && final.block?.outcome === "invariant-failure") {
        disabledBlocks.current.add(String((final.block as { selected?: { id?: string } }).selected?.id ?? ""));
      }
      setBuildBusy(false);
      // The turn's outcome, from ITS OWN event stream (state would be stale
      // in this closure): the Phase C driver sequences on it.
      return final.outcome === "passed" ? "passed" : "failed";
    },
    [mode, projectPath, buildBusy, buildTurns, contract, profile, providerConfig, agentUp, experimental, exampleProject, activeProjectId],
  );

  /**
   * Accept = the server-side fail-closed save: the agent re-lints the
   * surface and refuses anything unresolved; a passing save lands the
   * result as a worked example bound to the turn's intent — the ONLY save
   * format — and immediately joins that intent's few-shot corpus.
   */
  const acceptBuildTurn = useCallback(
    async (turnId: number, exampleId?: string, intoFlowStep?: StepBinding, keptName?: string) => {
      if (!contract || decisionLock.current) return;
      // V6b: every notice this acceptance gives belongs to it, so a failure it raised is cleared only by its own success.
      const keeping = `keep:${turnId}`;
      const setNotice = (text: string | null, kind?: NoticeKind) => setProjectNotice(text, kind, keeping);
      const named = keptName?.trim() ? keptName.trim().slice(0, 80) : undefined;
      const turn = buildTurns.find((t) => t.id === turnId);
      if (!turn?.progress.surface || turn.progress.outcome !== "passed") {
        setNotice("Only a fully completed, gate-green run can be accepted.");
        return;
      }
      decisionLock.current = true;
      setBusy("accepting build result");
      try {
        // Truthful provenance: walk back to the ORIGINAL ask and record only
        // the words a model applied (#42). A Demo replay never reads the
        // words typed; a thread that began with one is recorded under its
        // root sample (acceptedExampleEntry), because the few-shot corpus
        // pairs an example's prompt with its surface.
        const thread: Array<{ prompt: string; applied: boolean }> = [];
        for (let t: BuildTurn | undefined = turn; t; t = t.parentId ? buildTurns.find((x) => x.id === t!.parentId) : undefined) {
          thread.unshift({ prompt: t.prompt, applied: t.modelRef !== "scripted" });
        }
        const root = turn.replayOf ?? turn.replayAncestor;
        const recorded = (savedId: string) =>
          // A1: a kept demo replay records its example as an `x-source` record, naming this project's design system.
          acceptedExampleEntry({ id: savedId, intent: turn.intent, thread, surface: turn.progress.surface, ...(root ? { root } : {}), system: sourceSystemOf(contract) });

        /**
         * Accept-into-step (P4 Phase B), applied INSIDE the decision lock at
         * the point where the minted id is known, in both branches: the
         * targeted step's surfaceId becomes the accepted example, through
         * the ordinary saveFlows funnel. A STALE binding (flow or step gone
         * since the build started) binds nothing and only annotates the
         * notice — an accept never fails for it.
         */
        const bindStep = async (savedId: string): Promise<{ note: string; stepTitle?: string }> => {
          if (!intoFlowStep) return { note: "" };
          const bound = bindStepSurface(flowsRef.current, intoFlowStep, savedId);
          if (!bound.step) return { note: " The chosen flow step no longer exists, so nothing was re-bound." };
          const saved = await saveFlows(bound.flows);
          if (!saved.saved) {
            return { note: ` The surface is saved, but binding it into flow step '${bound.step.title}' was not saved (${saved.reason === "refused" ? saved.messages.join("; ") : saved.message}); bind it again from the flow editor.` };
          }
          return { note: ` Flow step '${bound.step.title}' now shows this surface.`, stepTitle: bound.step.title };
        };

        // A demo replay of a surface this project already has would only add
        // a second prompt for the same surface (a duplicate few-shot pairing):
        // nothing is saved. A flow step it was built for is pointed at the
        // existing surface instead, so a flow can still be completed.
        if (turn.modelRef === "scripted") {
          const already = existingExampleFor(contract.examples as ExampleEntry[] | undefined, turn.intent, turn.progress.surface);
          if (already) {
            // V5 (experimental): a screen's id is under Technical details, not in the notice (V5.0 criterion 6).
            const label = already.name
              ? process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
                ? `“${already.name}”`
                : `“${already.name}” (${already.id})`
              : already.id;
            if (!intoFlowStep) {
              setNotice(`Nothing added: this demo replay is already in your project as ${label}.`);
              return;
            }
            const bound = await bindStep(already.id);
            setBuildTurns((prev) =>
              prev.map((t) =>
                t.id === turnId
                  ? { ...t, accepted: already.id, acceptedExisting: true, acceptFindings: undefined, ...(bound.stepTitle ? { acceptedIntoStep: bound.stepTitle } : {}) }
                  : t,
              ),
            );
            setNotice(`Nothing new saved: this demo replay is already in your project as ${label}.${bound.note.replace("this surface", "it")}`);
            return;
          }
        }

        if (mode !== "agent") {
          // Browser projects accept in the browser: the same deterministic
          // gate the agent applies, run here — S1–S3 over the project
          // contract, an authored intent, a collision-free id — then the
          // surface joins the project's authored delta (persisted per
          // project; the canonical reference is never touched). The agent is
          // for writing to a real repository on disk, not a prerequisite for
          // owning browser-authored work.
          const intents = ((contract.intents as Array<{ id: string }> | undefined) ?? []).map((i) => i.id);
          if (!intents.includes(turn.intent)) {
            setNotice(`Accept refused: '${turn.intent}' is not an intent this project's contract authors (${intents.join(", ") || "none"}).`);
            return;
          }
          const existing = (((contract.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[]).map((e) => e.id);
          const requested = exampleId?.trim() ?? "";
          if (requested && !/^ex\.[a-z0-9][a-z0-9-]*$/.test(requested)) {
            setNotice("Accept refused: the example id must be kebab-case with the 'ex.' prefix.");
            return;
          }
          if (requested && existing.includes(requested)) {
            setNotice(`Accept refused: '${requested}' already exists in this project; accepting never overwrites an example. Choose another id, or leave it blank.`);
            return;
          }
          const id = requested || nextChatExampleId(existing);
          const findings = lintOneSurface(id, turn.progress.surface, contract).filter((f) => f.severity === "error");
          if (findings.length > 0) {
            setNotice(`Accept refused: ${findings.map((f) => `${f.gate} ${f.code}: ${f.message}`).join(" · ").slice(0, 400)}`);
            setBuildTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, acceptFindings: findings } : t)));
            return;
          }
          // The surface's TITLE is the goal that produced it — what a person
          // reads in Preview, Surfaces, and flow pickers. Provenance is not
          // lost: the minted `ex.chat-N` id carries it (B7).
          const entry: ExampleEntry = named ? { ...recorded(id), name: named } : recorded(id);
          const doc = structuredClone(contract);
          doc.examples = [...(((doc.examples as ExampleEntry[] | undefined) ?? []) as ExampleEntry[]), entry];
          const stored = await saveContract(doc);
          // SW-1: refused, so it is not kept: the draft stays as it was, and the notice says why.
          if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && !stored.saved) {
            setNotice(stored.reason === "refused" ? stored.messages.join(" ") : stored.message, "refusal");
            return;
          }
          // Interface blocks (experimental): provenance for an accepted block
          // surface, written only when the surface IS the expansion; the
          // accept never waits on it.
          if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && turn.progress.block) {
            const examples = (doc.examples as ExampleEntry[]) ?? [];
            const projectId = activeProjectId;
            void import("../experimental/blocks-runtime")
              .then(async (runtime) => {
                // Bound to the project's packaged reference, whatever the
                // switch says now: the block already ran on this turn.
                const source = (exampleProject ?? (projectId ? getProject(projectId) : null))?.source ?? null;
                const bound = await runtime.blockBinding(source);
                if (!bound) return;
                await runtime.recordProvenance({
                  store: projectId ? runtime.projectProvenanceStore(projectId) : runtime.memoryProvenanceStore(sessionProvenance),
                  exampleId: id,
                  trace: turn.progress.block,
                  accepted: turn.progress.surface,
                  sidecar: bound.sidecar,
                  examples,
                });
              })
              .catch(() => undefined);
          }
          const bound = await bindStep(id);
          setBuildTurns((prev) =>
            prev.map((t) =>
              t.id === turnId ? { ...t, accepted: id, acceptFindings: undefined, ...(bound.stepTitle ? { acceptedIntoStep: bound.stepTitle } : {}) } : t,
            ),
          );
          // V6b: a kept draft is confirmed by its name (a toast); into a step, it says which. A binding that failed stays.
          if (process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" && activeProjectId && (!bound.note || bound.stepTitle)) {
            setNotice(`Kept “${entry.name}”${bound.stepTitle ? `, now step “${bound.stepTitle}”` : ""}. It is one of your screens now, and context the next build learns from.`, "confirmation");
            return;
          }
          setNotice(
            (activeProjectId
              ? process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
                ? `Saved “${entry.name}” to this project — it is one of your screens now, and context the next build learns from.`
                : `Saved “${entry.name}” (${id}) to this project — it is one of your surfaces now, and context the next '${turn.intent}' build learns from.`
              : process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"
                ? `Saved “${entry.name}” for this session — duplicate this example into your projects to keep it.`
                : `Saved “${entry.name}” (${id}) for this session — duplicate this example into your projects to keep it.`) + bound.note,
            bound.note ? undefined : "confirmation",
          );
          return;
        }

        // A stable identity for this acceptance, fixed before anything is sent: the id the person chose, else the id an
        // earlier attempt of this same acceptance was given, else the next free id in the confirmed contract.
        const examplesOf = (doc: Record<string, any> | null) => ((doc?.examples as Array<Record<string, unknown>> | undefined) ?? []);
        const chosen = exampleId?.trim() ?? "";
        const identity = chosen || turn.acceptIdentity || nextChatExampleId(examplesOf(contractRef.current).map((e) => String(e.id)));
        setBuildTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, acceptIdentity: identity } : t)));
        const { id: _unused, ...fields } = named ? { ...recorded(identity), name: named } : recorded(identity);
        const sent = { id: identity, ...fields, surface: turn.progress.surface as Record<string, unknown> }; // the goal IS the surface's title (B7)
        // The example exactly as the agent writes it (apps/agent/src/project.ts exampleEntry).
        const intended: Record<string, unknown> = {
          id: identity,
          intent: String(sent.intent ?? ""),
          ...(sent.name ? { name: String(sent.name) } : {}),
          prompt: String(sent.prompt ?? ""),
          ...(sent.description ? { description: String(sent.description) } : {}),
          surface: sent.surface,
          // A1: the agent writes a well-formed source record as sent (apps/agent/src/project.ts exampleEntry).
          ...(sent["x-source"] ? { "x-source": sent["x-source"] } : {}),
        };
        // A1, the mixed-version warning: a local agent older than A1 writes the entry without the source record Composer
        // sent, and answers without it. The screen is saved; its source information is not. Composer says both, and
        // never retries, rewrites the file or reconstructs the record.
        const sentSource = sent["x-source"] as unknown;
        let sourceDropped = false;
        const keptSource = (entry: Record<string, unknown> | undefined) =>
          sentSource === undefined || (entry?.["x-source"] !== undefined && canonicalJson(entry["x-source"]) === canonicalJson(sentSource));
        const label = `accepting '${identity}'`;
        // V6b (L2): the experimental build's progress names the screen, not its id.
        const saying = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1" ? `Saving “${String(sent.name ?? identity)}”…` : `Saving: ${label}…`;
        const finish = async (savedName: string | undefined): Promise<string | undefined> => {
          const bound = await bindStep(identity);
          const lost = sourceDropped;
          setBuildTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? { ...t, accepted: identity, acceptFindings: undefined, ...(bound.stepTitle ? { acceptedIntoStep: bound.stepTitle } : {}), ...(lost ? { acceptSourceLost: true } : {}) }
                : t,
            ),
          );
          // A1, C-A1-2: the save is said as a save, and never as a failure. That its source record was not kept is said
          // where the designer will see it: the default build on the turn's own focused "Saved as" line and in its
          // notice; the experimental and local-only builds in a warning that stays, whole, until dismissed, apart from
          // the ordinary confirmation (which is a toast that leaves).
          const experimental = process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1";
          if (lost && experimental) raiseSourceWarning();
          if (experimental && (!bound.note || bound.stepTitle)) {
            setNotice(`Kept “${savedName ?? identity}”${bound.stepTitle ? `, now step “${bound.stepTitle}”` : ""}. It is one of your screens now, in your repository.`, "confirmation");
            return lost ? SOURCE_NOT_RETAINED : undefined;
          }
          setNotice(
            (experimental
              ? `Saved “${savedName ?? identity}” to your repository — it is one of your screens now, and context the next build learns from.`
              : `Saved “${savedName ?? identity}” (${identity}) to your repository — it is one of your surfaces now, and context the next '${turn.intent}' build learns from.`) +
              bound.note +
              (lost && !experimental ? ` ${SOURCE_NOT_RETAINED}` : ""),
            bound.note ? undefined : "confirmation",
          );
          return lost ? SOURCE_NOT_RETAINED : undefined;
        };
        setNotice(saying, "progress");
        const accepted = await persistThroughAgent({
          label,
          send: (opId) => agentSaveExample(projectPath, sent as never, opId),
          onSaved: (v) => {
            sourceDropped = !keptSource(v.example as Record<string, unknown> | undefined);
            const doc = structuredClone(contractRef.current ?? contract);
            doc.examples = [...examplesOf(doc).filter((e) => e.id !== identity), (v.example ?? intended) as Record<string, unknown>];
            showConfirmed(doc, v.ledger);
          },
          judge: (disk) => {
            const found = examplesOf(disk.contract as Record<string, any> | null).find((e) => e.id === identity);
            if (!found) return "not-saved";
            if (canonicalJson(found) === canonicalJson(intended)) return "saved";
            // A1: the same screen without the record Composer sent is this save, written by an agent older than A1.
            if (sentSource !== undefined && found["x-source"] === undefined) {
              const { "x-source": _record, ...withoutRecord } = intended;
              if (canonicalJson(found) === canonicalJson(withoutRecord)) {
                sourceDropped = true;
                return "saved";
              }
            }
            return "changed";
          },
          adopt: (disk) => {
            if (disk.contract) showConfirmed(disk.contract as Record<string, any>, disk.ledger);
          },
          onConfirmed: () => finish(intended.name as string | undefined),
        });
        if (!accepted.saved) {
          const findings = accepted.reason === "refused" || accepted.reason === "failed" ? accepted.findings : undefined;
          // A different surface already holds the identity Composer gave this acceptance (another window, or work not
          // yet seen here). Nothing was written; the next Accept is a new acceptance under a new id.
          const heldElsewhere = !chosen && (findings?.some((f) => f.code === "example-exists") || (accepted.reason === "failed" && !accepted.answered && examplesOf(contractRef.current).some((e) => e.id === identity)));
          if (heldElsewhere) {
            if (findings?.length) {
              const disk = await agentConnect(projectPath);
              if (disk.ok && disk.value.contract) showConfirmed(disk.value.contract as Record<string, any>, disk.value.ledger);
            }
            setBuildTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, acceptIdentity: undefined, acceptFindings: findings ?? [] } : t)));
            setNotice(`Accept refused: '${identity}' already holds a different surface in this project, so nothing was written. Accept again to save this surface under a new id.`);
            return;
          }
          if (findings?.length) {
            // Structured gate reasons, never a bare HTTP status (#41).
            setNotice(`Accept refused: ${findings.map((f) => `${f.gate} ${f.code}: ${f.message}`).join(" · ").slice(0, 400)}`);
            setBuildTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, acceptFindings: findings } : t)));
            return;
          }
          setNotice(accepted.reason === "refused" ? `Accept refused: ${accepted.messages.join("; ")}` : notSavedNotice(label, accepted), accepted.reason === "refused" ? "refusal" : "failure");
          return;
        }
        await finish(intended.name as string | undefined);
      } finally {
        decisionLock.current = false;
        setBusy(null);
      }
    },
    [contract, profile, projectPath, buildTurns, recomputeEmit, mode, saveContract, activeProjectId, flows, saveFlows, raiseSourceWarning],
  );

  const runEmit = useCallback(async () => {
    if (mode !== "agent") {
      setNotice("The catalog re-emits automatically in this browser on every change. Connect the local agent to write the emitted files into your repository.");
      return;
    }
    setBusy("emitting");
    const result = await agentEmit(projectPath);
    setBusy(null);
    if (!result.ok) {
      setNotice(`Emit failed: ${result.error}`, "failure");
      return;
    }
    setEmit(result.value);
    setNotice(result.value.ok ? "Emitted: catalog gates green." : "Emitted with failures — see Checks.", result.value.ok ? "confirmation" : undefined);
  }, [mode, projectPath]);

  /**
   * Validation runs FULLY in the browser in both modes now: the dspack
   * harness is importable (spec lib), S1–S3 come from dspack-gen/core, and
   * the wording is the CLI's by construction. Synchronous and instant.
   */
  const runValidate = useCallback(() => {
    if (!contract) return;
    const findings: ComposerFinding[] = [...validateContract(contract)];
    for (const { name, surface } of contractSurfaces(contract)) {
      findings.push(...lintOneSurface(name, surface, contract));
    }
    // Flow-lint (P4): validates the project's flows as REFERENCES over the
    // emit corpus — dangling surfaces, duplicate ids, reserved `on` targets,
    // advance names against emitted actions. Additive: with no flows, the
    // findings are byte-identical to before flows existed.
    if (flows.length > 0) {
      const corpus = emit?.surfaces ?? contractSurfaces(contract);
      findings.push(
        ...flowLint(flows, {
          exampleIds: new Set(corpus.map((s) => s.name)),
          actionsBySurface: emittedActionsBySurface(emit?.surfaces ?? []),
        }),
      );
    }
    setValidate({ ok: findings.every((f) => f.severity !== "error"), findings });
  }, [contract, emit, flows]);

  const activeProject: StoredProject | null =
    exampleProject ?? (activeProjectId ? projects.find((p) => p.id === activeProjectId) ?? getProject(activeProjectId) : null);

  const value = useMemo<ComposerState>(
    () => ({
      mode,
      agentUp,
      projectPath,
      manifest,
      contract,
      profile,
      ledger,
      rediscovery,
      emit,
      validate,
      busy,
      notice,
      noticeKind,
      noticeSubject,
      dismissNotice,
      sourceWarning,
      dismissSourceWarning,
      importWarning,
      dismissImportWarning,
      importDisclosure,
      notify,
      selected,
      setSelected,
      connect,
      referenceId,
      loadReference,
      referenceExampleIds,
      references: REFERENCE_LIST,
      projects,
      activeProject,
      newProject,
      openProject,
      closeProject,
      renameProject,
      duplicateProject,
      deleteProject,
      importProject,
      exportProject,
      blockProvenanceFor,
      openExample,
      isExample: exampleProject !== null,
      duplicateExample,
      discover,
      rediscover,
      saveContract,
      unconfirmedSave: unconfirmed?.label ?? null,
      checkSavedState,
      saveProfile,
      resolveDeletion,
      resolveConflict,
      clearTombstone,
      acceptFreshFact,
      runEmit,
      runValidate,
      flows,
      saveFlows,
      buildTurns,
      buildBusy,
      buildModels,
      selectableModels,
      generationAvailability,
      activeModel,
      setActiveModel,
      providerConfig,
      configuredProviders: storedProviders,
      openaiKey,
      setOpenaiKey,
      configureLocalProvider,
      readiness,
      runBuild,
      acceptBuildTurn,
      clearBuildThread,
      flowComposition,
      setFlowComposition,
      experimental,
      setExperimental,
    }),
    [mode, agentUp, projectPath, manifest, contract, profile, ledger, rediscovery, emit, validate, busy, notice, noticeKind, noticeSubject, dismissNotice, sourceWarning, dismissSourceWarning, importWarning, dismissImportWarning, importDisclosure, notify, selected, connect, referenceId, loadReference, referenceExampleIds, projects, activeProject, newProject, openProject, closeProject, renameProject, duplicateProject, deleteProject, importProject, exportProject, blockProvenanceFor, openExample, exampleProject, duplicateExample, discover, rediscover, saveContract, unconfirmed, checkSavedState, saveProfile, resolveDeletion, resolveConflict, clearTombstone, acceptFreshFact, runEmit, runValidate, flows, saveFlows, buildTurns, buildBusy, buildModels, selectableModels, generationAvailability, activeModel, setActiveModel, providerConfig, storedProviders, openaiKey, configureLocalProvider, readiness, runBuild, acceptBuildTurn, clearBuildThread, flowComposition, experimental, setExperimental],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
