"use client";

/**
 * The Composition Library: the first application integration of the approved canvas-first workspace
 * (docs/repositioning/prototypes/composer-workspace.html, owner decisions 11 and 18), refined designer-first
 * (D0, docs/repositioning/DESIGNER-FIRST-PROPOSAL.md), with the first authoring increment (A1 to A4,
 * docs/repositioning/m1/authoring/README.md): create and discard a draft, edit its details, parameters and
 * examples (editors.tsx), run its checks, and approve it on this device (authoring.ts).
 *
 * What a designer meets first answers five questions: what am I designing, what does it look like, how does
 * it behave with different data, does it satisfy the design rules, and what can I do next. Ids, hashes,
 * gate names, toolchain versions and raw payloads stay available under "Technical details", closed.
 *
 * Real: the packaged compositions and their versions (versions.ts), each version checked against its
 * declared examples on load (recheck), a host per version (createHost) that governs every instance the
 * canvas shows, rendering through Composer's own canvas and Astryx registry (the Preview path), the
 * refusal and needs-a-new-check states as the host reports them, and the selection and first-run guide kept
 * in experimental storage (storage.ts).
 * Running a journey and its actions is the Playground (playground.tsx), the other destination of this frame.
 *
 * D1.1a (docs/repositioning/d1-publication/PLAN.md §3.1): the workspace says the truth about its scope and each
 * version's standing. One scope label ("Astryx sample · This device only"); three segments (Compositions,
 * Playground, Agents); one version picker, one status sentence that opens the Publish panel, and at most one
 * primary action; approval names the A2UI version it records and says where it was given ("on this device", "in
 * the sample"). The Library loads the sample world (sample-world.ts), so a fresh profile's first run succeeds.
 * Not here: publishing. The Publish panel says it needs a connected authority and offers no control for it.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
// C5a: the stylesheet of shadcn/ui's form controls (./registries.ts), compiled from their own package and loaded only
// here, the experimental workspace's root: every view that can draw them (Library, gallery, corpus, Playground) is in it.
import "@dspack-studio/shadcn-form-renderers/styles.css";
import { type A2uiClientAction, type OutboundActionMessage } from "@dspack-studio/a2ui-ingest";
import { ProtocolCanvas } from "./protocol-canvas";
import { useHeaderHeight, useLayout, useMinWidth, useModalSheet, useSheetEscape, useTallEnough, type Layout } from "./frame";
import { useStickyClearance } from "./sticky-clearance";
import { CorpusView } from "./corpus";
import {
  createHost,
  createSessionId,
  findInStructure,
  guardHolds,
  instanceElements,
  statesWithElement,
  structureOf,
  instantiate,
  pinsFor,
  redactEvent,
  samePins,
  surfaceIdFor,
  versionKey,
  type CompositionDefinition,
  type Governor,
  type Guard,
  type Host,
  type Instance,
  type Scenario,
  type ShowResult,
} from "@dspack-studio/composer-core/compositions";
import { canvasScopeFor, registryFor, wireframedNames } from "./registries";
import { ShownNoteText, shownSentence, useShownPress } from "./shown-note";
import type { ShownPress } from "@dspack-studio/shadcn-form-renderers";
import { bindingFor, checkVersion, definitionIssues, governorFor, hostFor, loadLibrary, originOf as originIn, ownProject, promotableBlocks, promotionBlockers, promotionBlockersToSend, promotionState, takenIds, type LoadedLibrary, type VersionCheck } from "./runtime";
import { authorityDatabase, contextKey, SAMPLE_CONTEXT, scopedStore, type WorkspaceContext } from "./context";
import { A2UI_VERSION_KEY, conversionDay, conversionNeeds, conversionOf } from "./conversion";
import { CONVERSION_PANEL_CSS, ConversionDetails } from "./conversion-panel";
import { DATA_FIELDS_CSS, DataFieldsEditor, type DataEdit } from "./data-fields-panel";
import { fieldLabel, missingValueSaid } from "./data-fields";
import { skipSentence } from "./sample-world";
import { approveVersion, createDraft, discardDraftVersion, editDraft, plainDataReason, promoteBlockDraft } from "./authoring";
import { AcceptedList, BlockList, mapEdit, PromotionDetails, removeEdit } from "./promotion-panel";
import { takeCompositionOpen, takeCompositionStart, type CompositionStart } from "../shell/places";
import { CheckRun } from "./content-editor";
import { acceptedSurfaces, promoteAcceptedSurface, type AcceptedSurface } from "./build-blocks";
import type { BlockDefinition } from "@dspack-studio/composer-core/blocks";
import { DetailsEditor, ExamplesEditor, ParametersEditor } from "./editors";
import { applyInputChange, describeInteractionChanges, interactionIssues, withoutMasks } from "./interaction";
import { ElementInspector, type ItemContext } from "./element-inspector";
import { SelectionLayer } from "./selection-layer";
import { COMPONENT_LABEL, elementName, elementSummary, StructurePanel } from "./structure-panel";
import { STAGE } from "./appearance";
import { TemplateTools, type TemplateToolsHandle } from "./template-tools";
import { ActionFlow, StatesEditor } from "./state-editor";
import { Icon } from "./icons";
import { checksClauseOf, standingOf as standingFor, versionStatus, type DraftFacts, type VersionFacts } from "./version-status";
import { usePlacedClear, type Box } from "./confirm-place";
import { MoreTools, VersionMenu, pressedBox, type VersionAction } from "./version-menu";
import { emptyHistory, plan, record, restoreTracked, settle, type History } from "./undo-history";
import { applyContent, applyInsert, assignId as assignElementId, contentProblem, moveNode, optionalNote, paletteFor, plainTemplateIssue, removeNode, renameId as renameElementId, SHADCN_OPTION, statesShowing, type Insertable } from "./template-editing";
import { blankComposition, createComposition, drawnBy } from "./new-composition";
import { FromBlockEmpty, NewCompositionDialog } from "./new-composition-form";
import { RestoreLine, RESTORE_LINE_CSS } from "./restore-line";
import { CompositionGallery } from "./gallery-view";
import { promotionIssues, repeatElement, transitionIssues, uniqueId, type Position } from "@dspack-studio/composer-core/compositions";
import { definitionDifferences, RULE_LEADS, SAMPLE_NAMES, VERSION_CHANGES } from "./presentation";
import { browserStore, DEFAULT_PREFS, KEYS, readRecord, writeRecord, type LibraryPrefs, type ReadResult } from "./storage";
import { actionDiagnostic } from "./action-diagnostic";
import { approvedProtocols, approveProtocolChange, browserAuthority, protocolApproval, type Authority, type AuthorityRecord } from "./authority";
import { agentEligibility, type Eligibility } from "./eligibility";
import { safetyIssues } from "@dspack-studio/composer-core/authority";
import { declarationsOf } from "@dspack-studio/composer-core/discovery";
import { DiscoveryPanel, type LastResolution } from "./discovery-panel";
import type { CompositionReference } from "./discovery";
import { AgentSimulation } from "./agent-simulation";
import type { ReasonPlace } from "./project-agents";
import { newKeep, PlaygroundView, type PlaygroundKeep, type PlaygroundLaunch } from "./playground";
import { acceptedBeforeWithdrawal, keptCommitments, type ListableStore } from "./commitments";
import { applyAuthority, restoreApproval, shaOf, withdrawApproval } from "./withdrawal";
// D1.1b: the connected workspace. Only the local-only artifact carries it; every other build gets connected-off.ts in
// its place (next.config.mjs), whose LOCAL_RUNNER is false and which draws nothing and asks nothing.
import {
  adoptStored,
  AGENTS_CSS,
  approvalRequest,
  approvedThere,
  chooseAgents,
  CONNECTED_CSS,
  ConnectedAgents,
  ConnectedDialog,
  ConnectedPanel,
  copyText,
  createConnection,
  LOCAL_RUNNER,
  PersonLabel,
  SCOPE_LABEL,
  shortOf as connectedShort,
  useConnectionState,
  viewOf,
  type DialogSpec,
  type Outcome as ConnectedOutcome,
  type Reference as ConnectedReference,
} from "./connected";

type Json = Record<string, any>;
type WhatIf = "none" | "four-options";
type Panel = "library" | "inspector";
/** V3.8: each side panel's width bounds, and the canvas's own minimum, which both panels together leave it. */
const PANEL_BOUNDS: Record<Panel, readonly [number, number]> = { library: [220, 440], inspector: [280, 520] };
const CANVAS_MIN = 480;
/** A draft adds an Examples tab; its Design tab is editable (M1 authoring). Publish is the version's standing (D1.1a). */
type Tab = "design" | "examples" | "checks" | "publish";
/** `disconnected`: no answer arrived from the runner; superseded once the authority answers again (N8). */
type Notice = { tone: "ok" | "warn" | "bad"; text: string; disconnected?: boolean };

// ---- Plain language ----------------------------------------------------------------------------------------

const PURPOSE: Record<string, string> = {
  "data-collection": "Collect information",
  "transactional-review": "Review before a transaction",
  "destructive-action": "Confirm a consequential action",
};
const purposeLabel = (p: string) => PURPOSE[p] ?? humanize(p);
const short = (h: string) => h.slice(0, 12);

/** "hotelId" -> "hotel id", "new_search" -> "new search", "rule.review-offers-alternatives" -> "review offers alternatives". */
function humanize(name: string): string {
  return name
    .replace(/^rule\./, "")
    .replace(/[_.-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .trim();
}
const sentence = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** A6.3a corrections (F-6): a sentence continued after a colon: its first word in lower case, unless it is a name such as A2UI. */
const clause = (s: string) => s.replace(/^([A-Z])(?=[a-z’'])/, (c) => c.toLowerCase());

/**
 * A status sentence that wraps as a sentence should: each "·" ends a line instead of starting the next, an A2UI
 * version's name ("A2UI 0.9.1") is never split, and a count stays with its noun ("1 example fails"; V3, decision 16).
 * Only where lines may break changes; the text is the same.
 */
const KEEP_TOGETHER = /(A2UI [\d.]*\d ·|\S+ ·|A2UI [\d.]*\d|\d+ examples? fails?)/;
const KEPT = new RegExp(`^${KEEP_TOGETHER.source}$`);
function wrappingSentence(s: string): ReactNode[] {
  return s
    .split(KEEP_TOGETHER)
    .filter(Boolean)
    .map((part, i) => (KEPT.test(part) ? <span key={i} className="cl-keep">{part}</span> : part));
}
/** An example's human name: its own `title`, else the sample label (presentation.ts), else its id in words. */
const scenarioName = (s: Scenario, compositionId: string) => s.title ?? SAMPLE_NAMES[compositionId]?.[s.id] ?? sentence(humanize(s.id));

/** A rule's rationale, without its parenthetical scope notes: the part a designer needs. */
function plainRationale(rationale: string | undefined): string | null {
  if (!rationale) return null;
  const cut = rationale.indexOf(" (");
  return (cut > 0 ? rationale.slice(0, cut) : rationale).trim();
}

function plainGuard(guard: Guard): string {
  if ("always" in guard) return "always applies";
  if ("present" in guard) return `needs ${humanize(guard.present)}`;
  if ("empty" in guard) return `needs no ${humanize(guard.empty)}`;
  if ("minItems" in guard) return `needs at least ${guard.minItems.min} ${humanize(guard.minItems.path)}`;
  return guard.all.map(plainGuard).join(" and ");
}

function plainValue(key: string, value: unknown): string {
  if (value === "[sensitive]") return `${humanize(key)} (private: not shown, never kept)`;
  if (value === "" || value === undefined) return `${humanize(key)} (empty)`;
  return `${humanize(key)} ${typeof value === "string" ? value : JSON.stringify(value)}`;
}

function typeLabel(spec: Json): string {
  const t = String(spec.type ?? "");
  if (t === "array") return "a list";
  if (t === "integer" || t === "number") return "a number";
  if (t === "object") return "a group of values";
  if (t === "boolean") return "yes or no";
  return "text";
}

/** The visible label of the component that sent an action, read from the instance's own messages. */
function controlLabel(instance: Instance | null, componentId: string): string | null {
  if (!instance) return null;
  for (const m of instance.messages as Json[]) {
    for (const c of (m.updateComponents?.components ?? []) as Json[]) {
      if (c.id === componentId) return typeof c.label === "string" ? c.label : typeof c.confirmLabel === "string" ? c.confirmLabel : null;
    }
  }
  return null;
}

// ---- Layout: shared with Build's journeys (frame.ts) ----------------------------------------------------

interface Ready {
  loaded: LoadedLibrary;
  governors: Map<WhatIf, Governor>;
  /** The latest check of each version under each rule set: what the canvas and the inspector both read (R2). */
  checks: Map<WhatIf, Map<string, VersionCheck>>;
  hosts: Map<string, Host>;
  storage: ReadResult<LibraryPrefs>["status"];
  /** The authority's record as last read (safeguards R1, R2): withdrawals, with their generations and history. */
  authority: AuthorityRecord;
  /** For each version this tab approved (or re-checked), the authority generation read before that check. */
  approvalGen: Map<string, number>;
  /** Versions another tab restored: this tab uses them only after its own checks pass here. */
  restoredElsewhere: Set<string>;
  /** Each approved version's definition hash, for reading its protocol approvals (authority.ts) when labelling. */
  shas: Map<string, string>;
}

/**
 * The four guided examples of the first-run guide: each changes the selection, nothing else. They use the sample
 * world's versions (D1.1a); where the device kept its own version instead, the composition's approved one is shown.
 */
const GUIDE: Array<{ id: string; title: string; detail: string; composition: string; version: number; scenario: string }> = [
  { id: "data", title: "See a screen with real data", detail: "Hotel results, filled with three hotels an agent found.", composition: "hotel-results", version: 4, scenario: "three" },
  { id: "rules", title: "See what the design rules prevent", detail: "The same screen with one hotel: not a real choice, so it is not shown.", composition: "hotel-results", version: 4, scenario: "one" },
  { id: "private", title: "See why a version can’t reach agents", detail: "Hotel search v1 asks for a private member number, so agents can’t use it. v2 leaves it out.", composition: "hotel-search", version: 1, scenario: "ready" },
  { id: "confirm", title: "Try a confirmation step", detail: "Choose a hotel, then press Reserve: Composer shows what it would send. Nothing is booked.", composition: "hotel-results", version: 4, scenario: "confirm" },
];

/**
 * The A2UI version this workspace renders (P2b, experimental build only). 0.9.1 is the default and what every
 * public build renders; 1.0 is an opt-in inside this experimental workspace. The workspace is keyed on it, so a
 * switch starts new sessions with their own hosts: a session is one version (composer-core host.ts).
 */
/** What the open project accepted in Build (D1.3a): its own provenance record and its own examples, handed in by the shell. */
export type BuildAccepted = { provenance: Record<string, unknown>; examples: ReadonlyArray<{ id?: unknown; name?: unknown; surface?: unknown }> };

/** `onBuild`: V4.1 (K4), the way from a project's Compositions back to its Build, where exploring happens. */
export function ProtocolWorkspace({ start = "library", context = SAMPLE_CONTEXT, accepted, onBuild }: { start?: Destination; context?: WorkspaceContext; accepted?: BuildAccepted; onBuild?: () => void } = {}) {
  const [a2uiVersion, setVersion] = useState<A2uiProtocol>(() => {
    try {
      return sessionStorage.getItem(PROTOCOL_KEY) === "1.0" ? "1.0" : "0.9.1";
    } catch {
      return "0.9.1";
    }
  });
  // A switch remounts the workspace (new sessions in the new version). It keeps the destination the person was on,
  // and tells the new workspace it was switched to, so focus returns to the selector and the change is said (N3).
  const where = useRef<Destination>(start);
  const [switched, setSwitched] = useState<{ from: A2uiProtocol; to: A2uiProtocol } | null>(null);
  const choose = (v: A2uiProtocol) => {
    if (v === a2uiVersion) return;
    try {
      sessionStorage.setItem(PROTOCOL_KEY, v);
    } catch {
      // Kept for this page only.
    }
    setSwitched({ from: a2uiVersion, to: v });
    setVersion(v);
  };
  return <LibraryWorkspace key={`${contextKey(context)}|${a2uiVersion}`} context={context} accepted={accepted} start={where.current} a2uiVersion={a2uiVersion} onVersion={choose} switched={switched} onDestination={(d) => void (where.current = d)} onBuild={onBuild} />;
}

type Destination = "library" | "playground" | "agents" | "corpus";

/**
 * This device's own evaluation in the Agents segment (D1.1a). Connected (D1.2), it is kept, closed, under the group's
 * answer: what the Playground on this device can use is a different question from what a group's agents are told.
 */
function DeviceEvaluation({ connected, a2uiVersion, children }: { connected: boolean; a2uiVersion: A2uiProtocol; children: ReactNode }) {
  if (!connected) return <>{children}</>;
  return (
    <details className="cl-tech cl-agents__device" data-testid="agents-device">
      <summary>What the Playground on this device can use</summary>
      <p className="cl-dim" data-testid="agents-device-scope">
        A local evaluation, from this device&rsquo;s approvals, for A2UI {a2uiVersion}: which versions a simulated agent in the Playground could use now. It is not the authority&rsquo;s answer, and no group&rsquo;s agents see it.
      </p>
      {children}
    </details>
  );
}

/** The workspace's three segments (D1.1a, item 7). The Corpus is reference material, reached from the Compositions panel. */
const SEGMENTS: Array<[Destination, string]> = [
  ["library", "Compositions"],
  ["playground", "Playground"],
  ["agents", "Agents"],
];

/** What a version switch reset, said once the new workspace is ready (P2b review N3). */
export const switchedText = (from: string, to: string) =>
  `Now showing A2UI ${to}. New sessions started: nothing on screen was carried over from ${from}. Agents use a composition only in an A2UI version it is approved for.`;

type A2uiProtocol = "0.9.1" | "1.0";

const PROTOCOL_KEY = A2UI_VERSION_KEY;


/**
 * Renderer-generated action messages seen in this tab, for the P2b evidence (experimental build only): only the
 * allowlisted form (action-diagnostic.ts), the context redacted. The raw message is never kept.
 */
function noteActionMessage(message: OutboundActionMessage, redacted: { context: Json }) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { __a2uiActionMessages?: unknown[] };
  (w.__a2uiActionMessages ??= []).push(actionDiagnostic(message, redacted.context));
}

export function LibraryWorkspace({
  start = "library",
  a2uiVersion = "0.9.1",
  onVersion,
  switched = null,
  onDestination,
  context = SAMPLE_CONTEXT,
  accepted,
  onBuild,
}: { start?: Destination; a2uiVersion?: A2uiProtocol; onVersion?: (v: A2uiProtocol) => void; switched?: { from: A2uiProtocol; to: A2uiProtocol } | null; onDestination?: (d: Destination) => void; context?: WorkspaceContext; accepted?: BuildAccepted; onBuild?: () => void } = {}) {
  // D1.3a: the context this workspace works in, fixed for its lifetime (the shell keys the workspace on it). The sample
  // keeps everything it had; a project keeps its records under its own id, binds to its design system, and has no
  // Playground, Agents, connection or publication (DESIGN.md, sections 4 and 9).
  const isSample = context.kind === "sample";
  const binding = bindingFor(context);
  const deviceStore = () => scopedStore(browserStore() as (ListableStore & { removeItem?(key: string): void }) | null, context) as ReturnType<typeof browserStore>;
  const layout = useLayout();
  const headerHeight = useHeaderHeight();
  const tall = useTallEnough();
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<LibraryPrefs>(DEFAULT_PREFS);
  const [open, setOpen] = useState<Record<Panel, boolean>>({ library: true, inspector: false });
  // Decision 18, amended (J2): from 1280 px a designer may choose to keep Structure and the inspector open
  // together, in compact widths. One panel at a time stays the default; the choice lasts for the session.
  const pairable = useMinWidth(1280);
  const [pairChosen, setPairChosen] = useState(false);
  const paired = layout === "medium" && pairable && pairChosen;
  const together = layout === "wide" || paired;
  // V3 (decision 15): when the window narrows below where both panels may stay open together, the one opened last
  // stays and the other closes, as opening one would; the canvas keeps its share (V3.6) and the toolbar its toggles.
  // Until V3 both stayed open, and at 1024 px the canvas was 404 px wide and the inspector covered the toggles.
  const lastOpened = useRef<Panel>("library");
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open.inspector && !wasOpen.current.inspector) lastOpened.current = "inspector";
    else if (open.library && !wasOpen.current.library) lastOpened.current = "library";
    wasOpen.current = open;
    if (!together && open.library && open.inspector) setOpen(lastOpened.current === "inspector" ? { library: false, inspector: true } : { library: true, inspector: false });
  }, [open, together]);
  // V3.8: a side panel's width, as the designer set it with its handle (this session); null keeps the default.
  const [panelWidth, setPanelWidth] = useState<Record<Panel, number | null>>({ library: null, inspector: null });
  const [room, setRoom] = useState(() => (typeof document === "undefined" ? 1440 : document.documentElement.clientWidth));
  useEffect(() => {
    const measure = () => setRoom(document.documentElement.clientWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const [whatIf, setWhatIf] = useState<WhatIf>("none");
  const [shown, setShown] = useState<ShowResult | null>(null);
  // Which version the shown result belongs to: until a newly selected version's answer arrives, the last one
  // is not read as its instance (a promoted composition shares no state with the one shown before it).
  const [shownKey, setShownKey] = useState<string | null>(null);
  const [showing, setShowing] = useState(false);
  // `name` is null for a button that sends nothing (an Astryx confirmation's "Not now"): the note says so (D0.1).
  // C5b: `shown` is set when a person tried to change a shown control (a value no action carries): the note says why
  // nothing changed, in the same place, and a later press of a button replaces it.
  const [lastAction, setLastAction] = useState<{ name: string | null; label: string | null; context: Json; consequential: boolean; envelope?: string; shown?: ShownPress } | null>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState("");
  const [announce, setAnnounce] = useState("");
  const [tab, setTab] = useState<Tab>("design");
  const [fitWidth, setFitWidth] = useState(false);
  const [guide, setGuide] = useState(false);
  /** The application bar's places for the workspace (V1): its destinations and live region, and the Sample's chip. */
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [idSlot, setIdSlot] = useState<HTMLElement | null>(null);
  const request = useRef(0);
  const canvasHeading = useRef<HTMLHeadingElement>(null);
  const toggles = useRef<Record<Panel, HTMLButtonElement | null>>({ library: null, inspector: null });
  const panels = useRef<Record<Panel, HTMLElement | null>>({ library: null, inspector: null });
  // D1.3a: an empty project's canvas has no toolbar, so no panel toggles; its own button opens the list instead, and
  // takes focus back when the list closes (AC60: New composition is reachable on a phone).
  const emptyOpen = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ design: null, examples: null, checks: null, publish: null });
  // Authoring (A1 to A4): the version being checked, a notice for the last authoring step, and an open
  // confirmation. Edits run one at a time against the latest library, so fast typing never loses a change.
  const [checking, setChecking] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const arrival = useRef<Notice | null>(null);
  const [confirm, setConfirm] = useState<"discard" | null>(null);
  // V4: the New composition dialog, and the gallery's heading, where focus goes when the gallery opens.
  const [creating, setCreating] = useState(false);
  // V6b (V6.0 section 5): a screen's Reuse section in Build starts a composition from it. Read once, when Compositions
  // opens; New composition opens from the screen's block where it has one, else blank.
  const startFrom = useRef<CompositionStart | null>(null);
  const [startWay, setStartWay] = useState<"blank" | "block" | undefined>(undefined);
  const [startFill, setStartFill] = useState<{ name: string; purpose: string; screen: string } | undefined>(undefined);
  // V6c: a component's In use list in Design system opens one of the project's compositions. Read once, when it opens.
  const openFrom = useRef<{ id: string; version: number; made?: true } | null>(null);
  useEffect(() => {
    startFrom.current = takeCompositionStart();
    openFrom.current = takeCompositionOpen();
  }, []);
  const galleryHeading = useRef<HTMLHeadingElement>(null);
  /** The version menu's button: where focus returns after a version action that leaves the menu (V4.0, C1). */
  const versionButton = useRef<HTMLButtonElement | null>(null);
  // The approval dialog (D1.1a, item 9): approving a draft, or an approved version for the A2UI version in use. It
  // names that A2UI version in its title, its text and its button; focus returns to what opened it.
  const [approving, setApproving] = useState<{ kind: "draft" | "protocol"; busy: boolean } | null>(null);
  // A4 review O4: a data field typed into the form but not added. Approval is of the stored draft: the dialog says so.
  const [unfinishedField, setUnfinishedField] = useState(false);
  const approveOpener = useRef<HTMLElement | null>(null);
  const statusButton = useRef<HTMLButtonElement | null>(null);
  // Approval lifecycle on an approved version (decision 34): an open confirmation, and an operation in progress.
  const [lifecycle, setLifecycle] = useState<"withdraw" | "restore" | null>(null);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  // IS-RL-6: the box of the control elsewhere (the version menu, the canvas) whose press opened the confirmation.
  const [lifecyclePressed, setLifecyclePressed] = useState<Box | null>(null);
  // D1.1b: one connection per page, in the local-only artifact; null (and nothing asked) in every other build.
  const connection = useMemo(() => (isSample ? createConnection() : null), []);
  const cstate = useConnectionState(connection);
  const connectedOn = LOCAL_RUNNER && !!connection && !!cstate;
  /**
   * V3.4: the Sample keeps its Publish panel, which says that publication needs a connected authority and, connected,
   * draws only from the authority's answers. A project has no Approval tab: what it said is in the Checks tab's
   * Approval section, after the checks it follows.
   */
  const publishTab = isSample || connectedOn;
  const [cdialog, setCdialog] = useState<{ spec: DialogSpec; busy: boolean } | null>(null);
  const cdialogOpener = useRef<HTMLElement | null>(null);
  const [previewing, setPreviewing] = useState(false);
  // Advanced authoring: one selection shared by the structure, the canvas and the inspector. It names a template
  // element (definition-level, never a rendered id), and the item picked on the canvas when the element repeats.
  const [selection, setSelection] = useState<{ key: string; item: number | null } | null>(null);
  const [leftView, setLeftView] = useState<"compositions" | "structure">("compositions");
  // The workspace destination (Interactive Playground): the Library, or the Playground, in the same frame.
  // A5: a project has Compositions and, within the same place, Agents (A5.md, decision D1); never a Playground or the Corpus.
  const [destination, setDestination] = useState<Destination>(isSample ? start : start === "agents" ? "agents" : "library");
  useEffect(() => onDestination?.(destination), [destination, onDestination]);
  // After a version switch (N3): focus goes back to the selector the person used, and the change is shown and said
  // once the new workspace is ready (a live region that exists before its text changes).
  const versionSelect = useRef<HTMLSelectElement | null>(null);
  const [switchNote, setSwitchNote] = useState<string | null>(null);
  const switchFocused = useRef(false);
  const switchSaid = useRef(false);
  const [launch, setLaunch] = useState<PlaygroundLaunch>(null);
  const launchN = useRef(0);
  // The Playground's session outlives a visit to the Library, until the designer starts another.
  const playgroundKeep = useRef<PlaygroundKeep>(newKeep());
  /** Change destination; on a phone, an open sheet belongs to the destination left behind, so it closes. */
  const go = (to: Destination) => {
    if (layout === "narrow") setOpen({ library: false, inspector: false });
    // A notice belongs to what the designer just did in the Library; it is not carried into another destination
    // or back, where the state it describes may since have changed (T10).
    setNotice(null);
    // The Playground opens in Experience on a first run: the conversation beside the screen (J3).
    if (to === "playground" && destination !== "playground" && layout !== "narrow") setOpen(playgroundKeep.current.mode === "inspect" ? { library: layout === "wide", inspector: true } : { library: true, inspector: false });
    // Another destination opens at its own top (V1.11): the bar is sticky, so on a narrow layout, where the page
    // scrolls, it can be pressed far down the last one.
    if (to !== destination) window.scrollTo(0, 0);
    // A5: a simulation belongs to the Agents it was opened from.
    if (to !== "agents") setSimulating(null);
    setDestination(to);
  };
  // The last reference a simulated agent resolved: kept while the designer works elsewhere, so it can be asked again.
  const [discoveryLast, setDiscoveryLast] = useState<LastResolution>(null);
  // A5: "Try it as an agent would", on a project's Agents: the exact reference it was opened for, and the card to return to.
  const [simulating, setSimulating] = useState<CompositionReference | null>(null);
  const [simulationFrom, setSimulationFrom] = useState<string | null>(null);
  /** A5: a project's Agents, from Compositions; its heading takes focus, as another place's does. */
  // A5 corrections (S7): arriving on a project's Agents, its heading takes focus once the view is drawn, and only if focus
  // has not moved since the press (it is still on what was pressed, which is gone now, or nowhere). No timer: an effect
  // of this arrival, which a later visit or a control the designer chose meanwhile is never overridden by.
  const arriving = useRef<Element | null | false>(false);
  const openAgents = () => {
    setSimulating(null);
    setSimulationFrom(null);
    arriving.current = document.activeElement;
    go("agents");
  };
  useEffect(() => {
    if (destination !== "agents" || arriving.current === false) return;
    const from = arriving.current;
    arriving.current = false;
    const now = document.activeElement;
    if (now && now !== document.body && now !== from && now.isConnected) return;
    document.getElementById("cl-agents-title")?.focus();
  }, [destination]);
  // A5: the bar's Compositions, pressed on a project's Agents, returns to Compositions (Agents is a view of that place).
  const destinationRef = useRef(destination);
  destinationRef.current = destination;
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    if (isSample) return;
    const onPlace = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== "compositions" || destinationRef.current !== "agents") return;
      setSimulating(null);
      goRef.current("library");
    };
    document.addEventListener("ab:place", onPlace);
    return () => document.removeEventListener("ab:place", onPlace);
  }, []);
  const [selectMode, setSelectMode] = useState(false);
  // V2: whether an element has been picked on the canvas since Select was turned on. Until then the stage's line
  // says what Select does, even when something is already selected from Structure.
  const [pickedInSelect, setPickedInSelect] = useState(false);
  const [structureState, setStructureState] = useState<string | null>(null);
  // Visual template editing: where keyboard focus goes after an edit, and a session-only undo history per draft.
  const [treeFocus, setTreeFocus] = useState<{ key: string; n: number } | null>(null);
  // Undo history (decision 62): element and structure edits only. Each step records the template, inputs and
  // actions before and after it, never the draft's details, parameters or examples, and it belongs to one draft
  // lifecycle: it is cleared when that draft is discarded or approved, or a new draft is created.
  const history = useRef(new Map<string, History>());
  // The result of the latest element or structure edit, undo or redo: shown in the Structure toolbar and said
  // in its own live region, so a preview message never overwrites it (F6).
  const [editStatus, setEditStatus] = useState<{ text: string; tone: "ok" | "bad"; n: number } | null>(null);
  // Condition 4: a check starting (or finishing on the draft as it is) makes "the checks need to run again" obsolete.
  const [checkRun, setCheckRun] = useState(0);
  // The blocks a designer can promote (slice D), read once; null until read.
  const [blocks, setBlocks] = useState<BlockDefinition[] | null>(null);
  // D1.3a: a project promotes only its own accepted Build blocks (unit 5); the sample keeps the packaged reference's.
  // The blocks of this context's design system, as its binding loads them: the sample offers them to promote; a
  // project promotes only what it accepted in Build (below), but its promoted drafts are checked against them.
  useEffect(() => void promotableBlocks(binding).then(setBlocks, () => setBlocks([])), []);
  // D1.3a (AC54): a project's own accepted Build surfaces that are a block's exact expansion. Read once, from what the
  // shell handed in for the open project; the sample has none.
  const [surfaces, setSurfaces] = useState<AcceptedSurface[]>([]);
  // V6b: whether they have been read, so a composition started from a screen knows whether that screen has a block.
  const [surfacesRead, setSurfacesRead] = useState(false);
  useEffect(() => {
    if (isSample || !accepted) {
      setSurfacesRead(true);
      return;
    }
    let live = true;
    acceptedSurfaces(binding, accepted).then(
      (s) => {
        if (!live) return;
        setSurfaces(s);
        setSurfacesRead(true);
      },
      () => {
        if (!live) return;
        setSurfaces([]);
        setSurfacesRead(true);
      },
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Once the compositions are loaded and the surfaces read, a composition started from a screen opens New composition.
  // (Before any early return below: a hook after one would change the hook count between renders.)
  useEffect(() => {
    if (!ready || !surfacesRead || startFrom.current === null) return;
    const from = startFrom.current;
    startFrom.current = null;
    setStartWay(surfaces.some((x) => x.surface === from.screenId) ? "block" : "blank");
    setStartFill({ name: from.name, purpose: from.purpose, screen: from.name });
    setCreating(true);
  }, [ready, surfacesRead, surfaces]);
  const [promoStatus, setPromoStatus] = useState<{ text: string; tone: "ok" | "bad" } | null>(null);
  // Agent eligibility (safeguards R4): evaluated whenever the library, the selection or the record changes, from
  // the authority as it is now; never stored.
  const [eligibility, setEligibility] = useState<{ key: string; value: Eligibility } | null>(null);
  const toolsRef = useRef<TemplateToolsHandle>(null);
  const revealSelection = useRef(false);
  const [, setHistoryTick] = useState(0);
  const readyRef = useRef<Ready | null>(null);
  const authorityRef = useRef<Authority | null>(null);
  const editQueue = useRef<Promise<unknown>>(Promise.resolve());
  const lastValid = useRef(new Map<string, Instance>());
  const previewSession = useRef(createSessionId());
  const previewCounter = useRef(0);
  const guideRef = useRef<HTMLElement>(null);
  const actionSeen = useRef(false);
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipEdges, setChipEdges] = useState({ start: false, end: false });
  /** Which edges of the example chips have more beyond them, so a scrolling row says so (D0.1). */
  const measureChips = useCallback(() => {
    const el = chipsRef.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setChipEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);
  /** Scroll the selected example fully into the row, clear of the edges' chevrons (C2). Only the row scrolls. */
  const revealSelectedChip = useCallback(() => {
    const el = chipsRef.current;
    const on = el?.querySelector<HTMLElement>(".cl-chip--on");
    if (!el || !on) return;
    const row = el.getBoundingClientRect();
    const r = on.getBoundingClientRect();
    const clear = 32;
    if (r.left < row.left + (el.scrollLeft > 1 ? clear : 0)) el.scrollLeft -= row.left + clear - r.left;
    else if (r.right > row.right) el.scrollLeft += r.right - row.right + clear;
    measureChips();
  }, [measureChips]);
  /** A pointer pages the examples from an edge's chevron. */
  const pageChips = (direction: 1 | -1) => {
    const el = chipsRef.current;
    if (el) el.scrollBy({ left: direction * Math.max(80, el.clientWidth - 72), behavior: "smooth" });
  };

  // The bar may load after the workspace, and changes its places with its context; it says so (app-bar.tsx).
  useEffect(() => {
    const find = () => {
      setSlot(document.getElementById("cl-header-slot"));
      setIdSlot(document.getElementById("cl-header-id"));
    };
    find();
    document.addEventListener("ab:slots", find);
    return () => document.removeEventListener("ab:slots", find);
  }, []);
  // A notice is about the composition it was said for (T10). A3: one said on arriving at a composition (made from a
  // screen just now) is shown once that composition is the one on screen.
  useEffect(() => {
    setNotice(arrival.current);
    arrival.current = null;
  }, [prefs.composition]);
  // D1.2: a version opened from the Agents view says which answer it was opened from, once it is in view.
  const [fromAgents, setFromAgents] = useState<string | null>(null);
  useEffect(() => {
    if (!fromAgents) return;
    setNotice({ tone: "ok", text: fromAgents });
    setAnnounce(fromAgents);
    setFromAgents(null);
  }, [fromAgents, prefs.composition, prefs.version]);

  // Load: the packaged versions, each checked under the packaged rules, a host per version.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const store = deviceStore();
        const stored = readRecord("library", store);
        const onboarding = readRecord("onboarding", store);
        const governor = await governorFor("none", undefined, a2uiVersion, binding);
        // The sample world (D1.1a): the packaged versions, with the reviewed sample versions beside them.
        let loaded = await loadLibrary(store, { world: "sample", binding });
        // Connected (D1.1b, PD14): the authority's stored versions the device lacks join the Library before any check
        // runs, so each is checked and shown like every other version.
        if (connection) {
          await connection.refresh();
          loaded = (await adoptStored(loaded, connection.snapshot().definitions)).loaded;
        }
        // The authority is read before any check runs: each approval below is bound to this generation (R2).
        const authority = await browserAuthority(store, authorityDatabase(context));
        authorityRef.current = authority;
        const generation = (await authority.read()).generation;
        const checks = new Map<string, VersionCheck>();
        const hosts = new Map<string, Host>();
        for (const entry of loaded.library.entries) {
          for (const v of entry.versions) {
            // A check stores its record in either version: the record's pins name the version it gated
            // (Pins.messageVersion), so a 1.0 check never stands for a 0.9.1 one, and the other way round.
            const check = await checkVersion(governor, v, store);
            checks.set(versionKey(v.id, v.version), check);
            hosts.set(versionKey(v.id, v.version), await hostFor(governor, check));
          }
        }
        // Withdrawals recorded on this device apply before anything is shown (decision 34), read again now.
        const approvalGen = new Map([...hosts.keys()].map((k) => [k, generation]));
        const record = await authority.read();
        const standing = await applyAuthority(record, loaded.library.entries.flatMap((e) => e.versions.map((v) => ({ definition: v, host: hosts.get(versionKey(v.id, v.version)), approvalGeneration: generation }))));
        // Unreadable authorization evidence (safeguards R1): no approval on this device is used until it can be read.
        if (authority.blockAll) for (const [k, h] of hosts) {
          const [id] = k.split("@");
          if (loaded.library.get(id!, Number(k.split("@")[1]))?.status === "approved" && !h.isWithdrawn(id!)) h.withdraw(id!);
        }
        if (cancelled) return;
        // Open on the first composition agents could use (one with an approved version), not on a packaged draft.
        const first = loaded.library.entries.find((e) => e.approved) ?? loaded.library.entries[0];
        const known = stored.value.composition ? loaded.library.get(stored.value.composition, stored.value.version ?? 0) : undefined;
        // V4: Compositions opens where it was left, the gallery or a composition. A project starts on its gallery; the
        // Sample on its first composition, where its guide begins. V6c: opened from Design system's In use, on that one.
        const asked = openFrom.current && loaded.library.get(openFrom.current.id, openFrom.current.version) ? openFrom.current : null;
        const opened = asked ? "editor" : (stored.value.opened ?? (isSample ? "editor" : "gallery"));
        const start: LibraryPrefs = asked
          ? { ...DEFAULT_PREFS, panel: stored.value.panel, composition: asked.id, version: asked.version, opened }
          : known
          ? { ...stored.value, opened }
          : { ...DEFAULT_PREFS, panel: stored.value.panel, composition: first?.id ?? null, version: first ? (first.approved ?? first.versions[0]!).version : null, opened };
        setPrefs(start);
        // The guide walks the sample's own compositions; a project has none of them (D1.3a).
        const firstRun = isSample && !onboarding.value.dismissed;
        setGuide(firstRun);
        // A phone starts on the canvas alone. Wider screens reopen the side panel last used; on a first run, the
        // Compositions panel, where the guide is.
        const narrow = !window.matchMedia("(min-width: 900px)").matches;
        // A3: a composition made from a screen opens with its Inspector, where what is left to author is listed, as a
        // promoted draft does; made just now, it says so once.
        const converted = asked ? conversionOf(loaded, asked.id) : undefined;
        if (converted) {
          setTab("design");
          setTimeout(() => document.getElementById("cl-conversion-section")?.scrollIntoView({ block: "start" }), 120);
          if (asked!.made) {
            const name = loaded.library.get(asked!.id, asked!.version)!.name;
            arrival.current = { tone: "ok", text: `“${name}” is now a draft composition, v1, made from the screen “${converted.screen.name}”. The screen is unchanged. What is left to author is in the inspector.` };
            setAnnounce(`Made ${name}, a draft composition, from the screen ${converted.screen.name}.`);
          }
        }
        setOpen(converted ? { library: false, inspector: true } : narrow ? { library: false, inspector: false } : !firstRun && start.panel === "inspector" ? { library: false, inspector: true } : { library: true, inspector: false });
        const shas = new Map<string, string>();
        for (const e of loaded.library.entries) for (const v of e.versions) if (v.status === "approved") shas.set(versionKey(v.id, v.version), await shaOf(v));
        if (cancelled) return;
        setReady({ loaded, governors: new Map([["none", governor]]), checks: new Map([["none", checks]]), hosts, storage: stored.status, authority: record, approvalGen, restoredElsewhere: new Set(standing.restoredElsewhere), shas });
      } catch (error) {
        if (!cancelled) setFailed(error instanceof Error ? error.message : String(error));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = chipsRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    revealSelectedChip();
    const observer = new ResizeObserver(revealSelectedChip);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready, prefs.composition, prefs.version, prefs.scenario, layout, open.library, open.inspector, revealSelectedChip]);

  // Narrow screens start with the canvas alone.
  const narrowSeen = useRef(false);
  useEffect(() => {
    if (layout === "narrow" && !narrowSeen.current) {
      narrowSeen.current = true;
      setOpen({ library: false, inspector: false });
    }
  }, [layout]);

  readyRef.current = ready;
  useEffect(() => {
    if (!switched || switchFocused.current || !slot || !versionSelect.current) return;
    switchFocused.current = true;
    versionSelect.current.focus();
  });
  useEffect(() => {
    if (!switched || switchSaid.current || (!ready && !failed)) return;
    switchSaid.current = true;
    // The visible notice and the header's own live region (the destination's live region is left to the
    // destination, which may announce its own loading at the same moment).
    setSwitchNote(switchedText(switched.from, switched.to));
  }, [switched, ready, failed]);
  const definition: CompositionDefinition | undefined = ready && prefs.composition && prefs.version ? ready.loaded.library.get(prefs.composition, prefs.version) : undefined;
  // A6.3a (D6): the project's block information (its promotions record), read as stored now at every render, never only
  // as this page loaded it. While it cannot be read, approval and agent use of this device's versions are unavailable;
  // Try again reads it once more (promotionTick), and what agents may use is worked out again when it changes.
  const [promotionTick, setPromotionTick] = useState(0);
  const promotionRead = ready ? promotionState(ready.loaded) : null;
  const promotionsKnown = promotionRead?.known ?? true;
  useEffect(() => {
    const authority = authorityRef.current;
    if (!ready || !definition || !authority) return;
    let live = true;
    const k = versionKey(definition.id, definition.version);
    void (async () => {
      const record = await authority.read();
      const value = await agentEligibility({
        definition,
        host: ready.hosts.get(k),
        check: ready.checks.get("none")?.get(k),
        governor: ready.governors.get("none")!,
        authority,
        record,
        approvalGeneration: ready.approvalGen.get(k),
        promotionBlockers: await promotionBlockers(ready.loaded, definition),
        // A6.1: an own project's version is always this device's, whatever its origin entry says (never the sample's approval).
        origin: originIn(ready.loaded, k),
        own: !isSample,
      });
      if (live) setEligibility({ key: k, value });
    })();
    return () => {
      live = false;
    };
  }, [ready, definition, promotionsKnown, promotionTick]);
  const key = definition ? versionKey(definition.id, definition.version) : "";
  // One authoritative result per version and rule set; undefined means not checked under these rules yet.
  const check = ready?.checks.get(whatIf)?.get(key);
  // A draft's check counts only for the exact definition it checked: an edit makes a new definition (A3).
  const checkCurrent = !!check && check.definition === definition;
  const scenario = definition?.scenarios.find((s) => s.id === prefs.scenario) ?? definition?.scenarios[0];
  // A selection belongs to one composition; it survives a change of version or example (its key is stable).
  useEffect(() => {
    setSelection(null);
    setStructureState(null);
    setSelectMode(false);
  }, [definition?.id]);
  useEffect(() => setStructureState(null), [scenario?.id, prefs.state]);
  // A selection names an element of the draft as it is now: one an edit or undo removed leaves no stale selection.
  useEffect(() => {
    if (selection && definition && statesWithElement(definition, selection.key).length === 0) setSelection(null);
  }, [definition, selection]);
  useEffect(() => {
    if (!selectMode) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelectMode(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectMode]);

  const persist = useCallback((next: LibraryPrefs) => {
    setPrefs(next);
    writeRecord("library", next, deviceStore());
  }, []);

  // Show the selection through its version's host. Late answers to earlier selections are dropped.
  // A draft edited since its last check has no approval to show it with; it is previewed instead, through the
  // same pipeline (instantiate), labelled as not checked, with the last valid preview kept when an edit cannot
  // be shown (A2). Nothing runs from a preview: actions only ever show what they would send.
  const preview = !!definition && definition.status === "draft" && whatIf === "none" && !(checkCurrent && check?.approval);
  useEffect(() => {
    if (!ready || !definition || !scenario) return;
    const mine = ++request.current;
    setShowing(true);
    setLastAction(null);
    const input = { data: scenario.data as Json, ...(prefs.state ? { state: prefs.state } : {}) };
    const what = `${definition.name}, version ${definition.version}, with ${scenarioName(scenario, definition.id)}`;
    if (preview) {
      const governor = ready.governors.get("none")!;
      void instantiate(governor, definition, { surfaceId: surfaceIdFor(definition.id, previewSession.current, ++previewCounter.current), data: input.data, state: input.state }).then((r) => {
        if (mine !== request.current) return;
        if (r.ok) lastValid.current.set(key, r.instance);
        setShown((r.ok ? { ok: true, instance: r.instance } : { ok: false, refusal: r, kept: lastValid.current.get(key) ?? null }) as ShowResult);
        setShownKey(key);
        setPreviewing(true);
        setShowing(false);
        setAnnounce(r.ok ? `Previewing ${what}, not checked yet.` : `${what} cannot be shown: ${(r.stage === "expand" ? missingValueSaid(definition, input, r.reason)?.why : null) ?? plainRationale(r.reason) ?? r.stage}.`);
      });
      return;
    }
    void (async () => {
      // Authorization-sensitive: consult the authority itself first, not only the last message from another tab.
      if (definition.status === "approved") await syncAuthority();
      // A draft edited since its last check has no host until its checks run; under a rule try-out it gets an
      // unapproved one, which shows nothing new until checked (needs-recheck), as every version does there.
      let host = ready.hosts.get(key);
      if (!host) {
        host = await createHost({ governor: ready.governors.get(whatIf)!, compositions: [definition] });
        ready.hosts.set(key, host);
      }
      return host.show(definition.id, input);
    })().then((r) => {
      if (mine !== request.current) return;
      if (r.ok) lastValid.current.set(key, r.instance);
      setShown(r);
      setShownKey(key);
      setPreviewing(false);
      setShowing(false);
      setAnnounce(r.ok ? `Showing ${what}.` : `${what} is not shown: ${r.refusal.stage === "withdrawn" ? "its approval is withdrawn on this device" : r.refusal.stage === "needs-recheck" ? "it needs a new check" : "the design rules refuse it"}.`);
    });
  }, [ready, key, definition, scenario, prefs.state, whatIf, preview]);

  const focusCanvasOnPhone = () => {
    if (layout === "narrow") {
      setOpen({ library: false, inspector: false });
      setTimeout(() => canvasHeading.current?.focus(), 0);
    }
  };

  const select = (composition: string) => {
    if (!ready) return;
    const entry = ready.loaded.library.entry(composition)!;
    persist({ ...prefs, composition, version: (entry.approved ?? entry.versions[0]!).version, scenario: null, state: null, opened: "editor" });
    focusCanvasOnPhone();
  };

  /** V4: every composition as a gallery, remembered for the next visit; a card opens one in the editor. */
  const openGallery = () => {
    setSelectMode(false);
    persist({ ...prefs, opened: "gallery" });
    setAnnounce("Showing every composition.");
    setTimeout(() => galleryHeading.current?.focus(), 0);
  };
  const openFromGallery = (composition: string) => {
    if (!ready) return;
    const entry = ready.loaded.library.entry(composition)!;
    persist({ ...prefs, composition, version: (entry.approved ?? entry.versions[0]!).version, scenario: null, state: null, opened: "editor" });
    setTimeout(() => canvasHeading.current?.focus(), 0);
  };

  const takeGuide = (step: (typeof GUIDE)[number]) => {
    // Where the device kept its own version in place of a sample one, the composition's approved version is shown.
    const target = ready?.loaded.library.get(step.composition, step.version) ?? ready?.loaded.library.entry(step.composition)?.approved;
    if (!target) return;
    persist({ ...prefs, composition: step.composition, version: target.version, scenario: step.scenario, state: null, opened: "editor" });
    setAnnounce(step.detail);
    focusCanvasOnPhone();
  };

  const dismissGuide = () => {
    setGuide(false);
    writeRecord("onboarding", { dismissed: true });
  };

  const showGuide = () => {
    setGuide(true);
    writeRecord("onboarding", { dismissed: false });
    if (!open.library) togglePanel("library");
    setTimeout(() => guideRef.current?.focus(), 0);
  };

  /** The phone's first-run link: open the Compositions sheet at the guide. */
  const openGuide = () => {
    togglePanel("library");
    setTimeout(() => guideRef.current?.focus(), 0);
  };

  const togglePanel = (panel: Panel) => {
    const next = !open[panel];
    const other: Panel = panel === "library" ? "inspector" : "library";
    // Below 1440 px, one side panel at a time (decision 18), unless the designer chose both from 1280 px (J2);
    // on a phone, panels are modal sheets over the canvas.
    setOpen(together ? { ...open, [panel]: next } : ({ [panel]: next, [other]: false } as Record<Panel, boolean>));
    if (next) {
      persist({ ...prefs, panel });
      if (layout === "narrow") setTimeout(() => panels.current[panel]?.focus(), 0);
    }
  };

  const closeDrawer = (panel: Panel) => {
    setOpen({ ...open, [panel]: false });
    // After the commit: until then the toggle is still inert behind the modal sheet and cannot take focus.
    setTimeout(() => (toggles.current[panel] ?? (panel === "library" ? emptyOpen.current : null))?.focus(), 0);
  };

  /**
   * Switch rule sets (R2). Every host is governed by the new rules at once. A host gets an approval back only
   * when a check under exactly these rules issued it for exactly that version and its pins still match;
   * otherwise it shows nothing new until checked. So restoring the packaged rules restores the packaged
   * check's authorization, and nothing from the try-out survives into the packaged rules.
   */
  const changeRules = async (next: WhatIf) => {
    if (!ready) return;
    const governor = ready.governors.get(next) ?? (await governorFor(next, undefined, a2uiVersion, binding));
    ready.governors.set(next, governor);
    for (const e of ready.loaded.library.entries) {
      for (const v of e.versions) {
        const k = versionKey(v.id, v.version);
        const host = ready.hosts.get(k);
        if (!host) continue;
        host.setGovernor(governor);
        const issued = ready.checks.get(next)?.get(k)?.approval;
        if (issued && samePins(issued.pins, await pinsFor(governor, v))) host.approve(v.id, issued);
      }
    }
    setWhatIf(next);
  };

  /**
   * Run checks (A3): re-check every example of the selected version under the current rules. A draft gets a
   * fresh host for the exact definition checked, approved only if every example behaves as expected.
   */
  const recheckNow = async () => {
    if (!ready || !definition) return;
    const governor = ready.governors.get(whatIf)!;
    setChecking(key);
    setNotice(null);
    setCheckRun((n) => n + 1);
    setEditStatus(null);
    setPromoStatus(null);
    setAnnounce("Running the checks…");
    // A try-out is never stored: its check writes no record, and it is kept only for this session.
    const [result] = await Promise.all([checkVersion(governor, definition, whatIf === "none" ? deviceStore() : null), new Promise((r) => setTimeout(r, 250))]);
    const latest = readyRef.current ?? ready;
    if (definition.status === "draft") latest.hosts.set(key, await hostFor(governor, result));
    else if (result.approval) latest.hosts.get(key)!.approve(definition.id, result.approval);
    const forRules = latest.checks.get(whatIf) ?? new Map<string, VersionCheck>();
    forRules.set(key, result);
    latest.checks.set(whatIf, forRules);
    setChecking(null);
    // An edit made while the checks ran still needs them: only a check of the draft as it is clears what it said.
    if (definition.status !== "draft" || JSON.stringify(latestDraft()) === JSON.stringify(definition)) {
      setCheckRun((n) => n + 1);
      setEditStatus(null);
      setPromoStatus(null);
    }
    const failed = result.scenarios.filter((x) => !x.matches).length;
    setAnnounce(result.approval ? `Checks pass: all ${result.scenarios.length} examples behave as expected.` : `Checks fail: ${failed} of ${result.scenarios.length} examples do not behave as expected.`);
    // A new object, so the selection is shown again through the (possibly re-approved) host.
    setReady({ ...latest });
  };

  // ---- Authoring (A1, A2, A4) ---------------------------------------------------------------------------------

  /**
   * Put a new library in place. A rebuilt library holds fresh frozen copies of every version, so versions are
   * compared by content: an unchanged version keeps its host and its checks (re-pointed at the new copy); a
   * changed or removed one loses both, and must be checked again.
   */
  const adopt = (current: Ready, loaded: LoadedLibrary): Ready => {
    const next: Ready = { ...current, loaded };
    for (const e of current.loaded.library.entries)
      for (const v of e.versions) {
        const k = versionKey(v.id, v.version);
        const now = loaded.library.get(v.id, v.version);
        if (now && JSON.stringify(now) === JSON.stringify(v)) {
          for (const m of next.checks.values()) {
            const c = m.get(k);
            if (c && c.definition === v) m.set(k, { ...c, definition: now });
          }
        } else {
          next.hosts.delete(k);
          for (const m of next.checks.values()) m.delete(k);
        }
      }
    return next;
  };

  // Connected (D1.1b, PD14): a version the authority came to store after load (another person's) joins the Library,
  // checked here like every other version. A number the device already holds is never replaced (adoptStored).
  const storedList = cstate?.definitions ?? null;
  useEffect(() => {
    if (!connection || !ready || !storedList) return;
    let live = true;
    void (async () => {
      const current = readyRef.current ?? ready;
      const a = await adoptStored(current.loaded, storedList);
      if (!live || a.added.length === 0) return;
      const governor = current.governors.get("none")!;
      const next = adopt(current, a.loaded);
      const shas = new Map(next.shas);
      for (const k of a.added) {
        const [id, n] = [k.slice(0, k.lastIndexOf("@")), Number(k.slice(k.lastIndexOf("@") + 1))];
        const v = a.loaded.library.get(id, n);
        if (!v) continue;
        const check = await checkVersion(governor, v, deviceStore());
        next.checks.get("none")!.set(k, check);
        next.hosts.set(k, await hostFor(governor, check));
        shas.set(k, await shaOf(v));
      }
      if (!live) return;
      next.shas = shas;
      readyRef.current = next;
      setReady({ ...next });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedList, !!ready]);

  /** Open the inspector without touching the stored selection (the caller persists it). */
  const showInspector = () => {
    if (open.inspector) return;
    setOpen(together ? { ...open, inspector: true } : { library: false, inspector: true });
    // Where the Structure panel closes as the inspector opens, focus goes with the work (F8).
    if (layout === "narrow" || (!together && open.library)) setTimeout(() => panels.current.inspector?.focus(), 0);
  };

  const startDraft = async () => {
    if (!ready || !definition) return;
    // From the version on screen (D1.1a): a sample version, or an older approved one, is the draft's starting point.
    const r = await createDraft(ready.loaded, definition.id, deviceStore(), definition.status === "approved" ? definition.version : undefined);
    if (!r.ok) return setNotice({ tone: "bad", text: sentence(r.reason) });
    forgetHistory(versionKey(definition.id, r.version));
    setReady(adopt(ready, r.loaded));
    persist({ ...prefs, version: r.version, scenario: null, state: null, panel: "inspector" });
    setTab("design");
    showInspector();
    setNotice(r.warning ? { tone: "warn", text: r.warning } : { tone: "ok", text: `Draft v${r.version} created from v${definition.version}. ${staysApproved(definition)}.` });
    setAnnounce(`Draft v${r.version} created. Edit it in the inspector.`);
  };

  /** Slice D: promote a block into a new draft composition, then open it with its "From a block" section. */
  const promoteNow = (block: BlockDefinition) => promoteWith(block.name, (loaded) => promoteBlockDraft(loaded, block, binding.label, deviceStore()));
  /** D1.3a: an accepted Build surface of this project, promoted the same way, with where it came from recorded. */
  const promoteSurfaceNow = (surface: AcceptedSurface) => promoteWith(surface.name, (loaded) => promoteAcceptedSurface(loaded, surface, deviceStore()));
  const promoteWith = async (
    named: string,
    run: (loaded: LoadedLibrary) => Promise<{ ok: true; loaded: LoadedLibrary; id: string; version: number; warning?: string } | { ok: false; reason: string }>,
  ): Promise<string | null> => {
    const current = readyRef.current ?? ready;
    if (!current) return "The library is not loaded.";
    const r = await run(current.loaded);
    if (!r.ok) return sentence(r.reason);
    const next = adopt(current, r.loaded);
    readyRef.current = next;
    setReady(next);
    persist({ ...prefs, composition: r.id, version: r.version, scenario: null, state: null, panel: "inspector", opened: "editor" });
    setTab("design");
    setSelection(null);
    showInspector();
    setNotice(r.warning ? { tone: "warn", text: r.warning } : { tone: "ok", text: `“${named}” is now a draft composition, v1. The block is unchanged. Resolve what the block’s actions need in the inspector before it can be approved.` });
    setAnnounce(`Promoted ${named} to a draft composition.`);
    setTimeout(() => document.getElementById("cl-promotion-section")?.scrollIntoView({ block: "start" }), 120);
    return null;
  };

  /** D1.3a: a new composition from scratch, in a project (AC51). Stored as a draft and opened like a promotion. */
  const createNow = async (input: { name: string; purpose: string }): Promise<string | null> => {
    const current = readyRef.current ?? ready;
    if (!current) return "The library is not loaded.";
    let made: CompositionDefinition;
    try {
      // A6.1 (G2): never an id kept on this device for a definition this build cannot open.
      made = blankComposition(binding, input, [...takenIds(current.loaded)]);
    } catch (e) {
      return `${sentence((e as Error).message)}.`;
    }
    const r = await createComposition(current.loaded, made, deviceStore());
    if (!r.ok) return `${sentence(r.reason)}.`;
    const next = adopt(current, r.loaded);
    // Its checks run as it opens (AC51), under the design system's own rules (a project has no try-out rules).
    const k = versionKey(r.id, 1);
    const created = r.loaded.library.get(r.id, 1);
    const governor = next.governors.get("none");
    if (created && governor) {
      const check = await checkVersion(governor, created, deviceStore());
      next.checks.get("none")?.set(k, check);
      next.hosts.set(k, await hostFor(governor, check));
    }
    readyRef.current = next;
    setReady(next);
    persist({ ...prefs, composition: r.id, version: 1, scenario: null, state: null, panel: "inspector", opened: "editor" });
    setTab("checks");
    setSelection(null);
    setFilter("");
    showInspector();
    setNotice(r.warning ? { tone: "warn", text: r.warning } : { tone: "ok", text: `“${made.name}” is a new draft, v1, kept on this device for this project. Add to it with Structure; its checks say what it still needs.` });
    setAnnounce(`Created ${made.name}, draft v1.`);
    return null;
  };

  const openDraft = (version: number) => {
    persist({ ...prefs, version, state: null });
    setAnnounce(`Showing draft v${version}.`);
  };

  /**
   * One edit to the selected draft (A2), queued after any edit still being applied, and applied to the latest
   * library. Returns the reason when the edit is not a valid composition; nothing is changed then.
   */
  const applyEdit = (edit: (draft: CompositionDefinition) => void): Promise<string | null> => {
    if (!definition || definition.status !== "draft") return Promise.resolve("only a draft can be edited");

    const { id, version } = definition;
    const run = editQueue.current.then(async () => {
      const current = readyRef.current;
      if (!current) return "not loaded";
      const r = await editDraft(current.loaded, id, version, edit, deviceStore());
      if (!r.ok) return sentence(r.reason);
      const next = adopt(current, r.loaded);
      readyRef.current = next;
      setReady(next);
      setNotice(r.warning ? { tone: "warn", text: r.warning } : null);
      return null;
    });
    editQueue.current = run.catch(() => undefined);
    return run;
  };

  const latestDraft = () => (definition ? readyRef.current?.loaded.library.get(definition.id, definition.version) : undefined);
  useEffect(() => {
    setEditStatus(null);
    setPromoStatus(null);
  }, [key]);
  // Selecting in Structure scrolls the canvas so the selection's outline is in view, where it is drawn (5.1).
  useEffect(() => {
    if (!revealSelection.current) return;
    revealSelection.current = false;
    const t = setTimeout(() => document.querySelector<HTMLElement>('.cl-canvas [data-testid="selection-outline"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }), 120);
    return () => clearTimeout(t);
  }, [selection]);
  const said = (text: string, tone: "ok" | "bad" = "ok") => setEditStatus({ text, tone, n: Date.now() });
  /** An edit that undo can take back: an element or structure edit, kept for this draft's lifecycle only. */
  const applyTracked = async (edit: (draft: CompositionDefinition) => void, what = "Change"): Promise<string | null> => {
    const before = latestDraft();
    const refused = await applyEdit(edit);
    const after = latestDraft();
    if (!refused && before && after) {
      history.current.set(key, record(history.current.get(key) ?? emptyHistory(), before, after, what));
      setHistoryTick((t) => t + 1);
    }
    return refused;
  };
  const forgetHistory = (k: string) => {
    history.current.delete(k);
    setHistoryTick((t) => t + 1);
  };
  /**
   * Undo or redo one element or structure step (undo-history.ts). If the draft's elements changed another way
   * since, or putting them back is no longer valid, nothing is changed and this draft's history is cleared.
   */
  const stepHistory = async (direction: "undo" | "redo"): Promise<boolean> => {
    const h = history.current.get(key);
    const current = latestDraft();
    if (!h || !current) return false;
    const p = plan(h, current, direction);
    const verb = direction === "undo" ? "Undo" : "Redo";
    if (!p.ok) {
      if (p.reason === "conflict") {
        forgetHistory(key);
        said(`${verb} is no longer available: the elements changed another way since. Nothing was changed.`, "bad");
      }
      return false;
    }
    const refused = await applyEdit((d) => restoreTracked(d, p.target));
    if (refused) {
      forgetHistory(key);
      said(`${verb} is no longer possible: ${plainTemplateIssue(refused)} A later change depends on it, so nothing was changed and the undo history for this draft is cleared.`, "bad");
      return false;
    }
    history.current.set(key, settle(h, direction));
    setHistoryTick((t) => t + 1);
    said(`${direction === "undo" ? "Undone" : "Redone"}: ${p.step.what.toLowerCase()}. The checks need to run again.`);
    return true;
  };

  const discardNow = async () => {
    if (!ready || !definition) return;
    const r = await discardDraftVersion(ready.loaded, definition.id, definition.version, deviceStore());
    setConfirm(null);
    if (!r.ok) {
      setNotice({ tone: "bad", text: sentence(r.reason) });
      setAnnounce(sentence(r.reason));
      return;
    }
    forgetHistory(key);
    const entry = r.loaded.library.entry(definition.id);
    setReady(adopt(ready, r.loaded));
    lastValid.current.delete(key);
    persist({ ...prefs, version: entry?.approved?.version ?? entry?.versions[0]?.version ?? null, scenario: null, state: null });
    setTab("design");
    setNotice(r.warning ? { tone: "warn", text: r.warning } : { tone: "ok", text: `Draft v${definition.version} discarded. The ${isSample ? "approved" : "finalized"} versions are unchanged.` });
    // A6.3a corrections (F-4): the same outcome is announced, not only shown.
    setAnnounce(r.warning ? `Draft v${definition.version} discarded. ${r.warning}` : `Draft v${definition.version} discarded.`);
    setTimeout(() => canvasHeading.current?.focus(), 0);
  };

  const approveNow = async () => {
    if (!ready || !definition) return;
    const governor = ready.governors.get("none")!;
    const generation = authorityRef.current ? (await authorityRef.current.read()).generation : 0;
    const r = await approveVersion(ready.loaded, governor, definition.id, definition.version, ready.checks.get("none")?.get(key), deviceStore(), authorityRef.current ?? undefined);
    setConfirm(null);
    if (!r.ok) {
      setNotice({ tone: "bad", text: `Not approved: ${r.reason}.` });
      setAnnounce(`Not approved: ${r.reason}.`);
      return;
    }
    forgetHistory(key);
    const next = adopt(ready, r.loaded);
    const result: VersionCheck = { definition: r.approved, approval: r.approval, scenarios: r.scenarios, previous: { status: "none" } };
    next.hosts.set(key, await hostFor(governor, result));
    next.checks.get("none")!.set(key, result);
    next.approvalGen.set(key, generation);
    next.shas = new Map(next.shas).set(key, r.approval.pins.compositionSha256);
    if (authorityRef.current?.available) next.authority = await authorityRef.current.read();
    setReady({ ...next });
    // The notice names the A2UI version the approval records (R11), and where it was given.
    const before = ready.loaded.library.entry(definition.id)?.approved?.version;
    setNotice({ tone: r.warning ? "warn" : "ok", text: r.warning ?? `Approved on this device for A2UI ${a2uiVersion}: v${definition.version} can’t change now${before !== undefined ? `, and v${before} stays available` : ""}. Nothing is published.` });
    setAnnounce(`Version ${definition.version} approved on this device for A2UI ${a2uiVersion}.`);
  };

  /**
   * A6.1 (G1, A6-D2): in an own project, an approval is only what this device's authority records, and whether that
   * record could be read is said apart. True when it could not be (unavailable, or unreadable evidence that blocks
   * every approval): then no version is called approved, not approved or withdrawn by a person. The Sample is unchanged.
   */
  const approvalsUnread = !isSample && !(authorityRef.current?.available && !authorityRef.current.blockAll);
  /** A6.1 (G1): an own project's finalized version with no approval on this device for any A2UI version. */
  const finalOnly = (v: CompositionDefinition) => !isSample && v.status === "approved" && !approvalsUnread && !isWithdrawn(v) && protocolsOf(v).length === 0;
  /** Whether this version's approval is withdrawn on this device: its host says so. */
  const isWithdrawn = (v: CompositionDefinition | undefined) => !!v && v.status === "approved" && !!ready?.hosts.get(versionKey(v.id, v.version))?.isWithdrawn(v.id);
  /** The A2UI versions a person approved this exact approved version for, as the authority's record stands (P2b review). */
  const protocolsOf = (v: CompositionDefinition): string[] => {
    if (!ready || v.status !== "approved") return [];
    const k = versionKey(v.id, v.version);
    const sha = ready.shas.get(k);
    return sha ? approvedProtocols(ready.authority, v, sha, originIn(ready.loaded, k)) : [];
  };
  /** Approved for the A2UI version in use, and not withdrawn. */
  const approvedHere = (v: CompositionDefinition | undefined) => !!v && v.status === "approved" && !isWithdrawn(v) && protocolsOf(v).includes(a2uiVersion);
  /** Where a version came from: with the sample, or made on this device. */
  const originOf = (v: CompositionDefinition): "packaged" | "device" => (ready ? originIn(ready.loaded, versionKey(v.id, v.version)) : "packaged");
  /**
   * Where the approval for A2UI `line` came from (D1.1a): "sample" for the approval a sample version comes with, at
   * the A2UI version it was given for; "device" for one recorded on this device; null for none. Never a person's
   * approval for a sample version, and never an authority's for either.
   */
  const approvalSource = (v: CompositionDefinition, line: A2uiProtocol): "sample" | "device" | null => {
    if (!ready || v.status !== "approved") return null;
    const k = versionKey(v.id, v.version);
    const sha = ready.shas.get(k);
    if (!sha) return null;
    const p = protocolApproval(ready.authority, v, sha, line, originOf(v));
    return p.approved ? (p.source === "packaged" ? "sample" : "device") : null;
  };
  /** Whether a version asks for a private value (R22): agents are never offered it, whatever its approval says. */
  const asksPrivate = (v: CompositionDefinition) => safetyIssues(v).some((i) => i.code === "private-unmasked");
  /**
   * B3: the definition declares a private input, masked or not, as the authority classifies it. Never sent for
   * publication to agents. On this device a masked one may still be approved and simulated (D1.1a, unchanged).
   */
  const declaresPrivate = (v: CompositionDefinition) => declarationsOf(v).inputs.some((i) => i.private);
  /**
   * A version's standing in one place (D1.1a, decision 27): `short` for its row in the picker and the list, and the
   * status sentence's first clause. Exact about where an approval was given and for which A2UI version.
   */
  /** What an approved version keeps when a draft follows it, saying where its approval was given (AC10). */
  const staysApproved = (v: CompositionDefinition): string => {
    // Connected, only the authority's approvals are shown (N15): the sample's or this device's are not stated.
    if (connectedOn) return `v${v.version} is unchanged`;
    if (isWithdrawn(v)) return `v${v.version} is unchanged; its approval is withdrawn on this device`;
    const source = approvalSource(v, a2uiVersion) ?? (["0.9.1", "1.0"] as A2uiProtocol[]).map((line) => approvalSource(v, line)).find(Boolean);
    return source ? `v${v.version} stays approved ${source === "sample" ? "in the sample" : "on this device"} and unchanged` : `v${v.version} is unchanged`;
  };
  /** A version's facts, for the one function that says its standing, its status and its next step (V3.1). */
  const factsOf = (v: CompositionDefinition): VersionFacts => {
    const approvals: VersionFacts["approvals"] = {};
    for (const line of ["0.9.1", "1.0"] as A2uiProtocol[]) {
      const source = approvalSource(v, line);
      if (source) approvals[line] = source;
    }
    return {
      status: v.status === "approved" ? "approved" : "draft",
      origin: originOf(v) === "device" ? "device" : "sample",
      withdrawn: isWithdrawn(v),
      approvals,
      asksPrivate: asksPrivate(v),
      ...(isSample ? {} : { own: { approvalsRead: !approvalsUnread } }),
    };
  };
  const standingOf = (v: CompositionDefinition) => standingFor(factsOf(v), a2uiVersion);

  /** A version's few words for the picker and lists: connected, from the authority's answers; else its standing here. */
  const shortStanding = (v: CompositionDefinition): string => {
    const k = versionKey(v.id, v.version);
    return connectedOn && cstate ? connectedShort(cstate, v, v.status === "approved" ? ready?.shas.get(k) : undefined, ready?.loaded.origin.get(k), a2uiVersion) : standingOf(v).short;
  };
  /**
   * A version's badge class. V4.1: a version that asks for a private value (its standing's kind is "private") is a
   * caution, drawn in the warning tone, never in the approved green, whatever else is true of it.
   */
  const badgeClass = (v: CompositionDefinition): string =>
    `cl-badge${!(connectedOn && cstate) && standingOf(v).kind === "private" ? " cl-badge--caution" : badgeOk(v) ? " cl-badge--ok" : ""}`;
  /** The green badge: connected, approved on the authority for the A2UI version in view; else approved here. */
  const badgeOk = (v: CompositionDefinition): boolean => {
    const k = versionKey(v.id, v.version);
    return connectedOn && cstate ? approvedThere(cstate, v, v.status === "approved" ? ready?.shas.get(k) : undefined, ready?.loaded.origin.get(k), a2uiVersion) : approvedHere(v);
  };

  /**
   * A person approves the selected approved version for the A2UI version in use (P2b review). Everything agents
   * need except this approval must already hold, judged again now: a current passing check at this version, not
   * withdrawn, no safety, promotion or intent blocker. Recorded in the authority, for exactly this definition and
   * this A2UI version; any other version's approval is untouched.
   */
  const approveProtocolNow = async () => {
    const current = readyRef.current ?? ready;
    const authority = authorityRef.current;
    if (!current || !definition || definition.status !== "approved" || !authority) return;
    const k = versionKey(definition.id, definition.version);
    const origin = originIn(current.loaded, k);
    const record = await authority.read();
    const e = await agentEligibility({ definition, host: current.hosts.get(k), check: current.checks.get("none")?.get(k), governor: current.governors.get("none")!, authority, record, approvalGeneration: current.approvalGen.get(k), promotionBlockers: await promotionBlockers(current.loaded, definition), origin, own: !isSample });
    const blocking = e.reasons.filter((r) => r.kind !== "protocol");
    const say = (tone: "ok" | "bad", text: string) => {
      setNotice({ tone, text });
      setAnnounce(text);
    };
    if (blocking.length > 0) return say("bad", `Not approved for A2UI ${a2uiVersion}: ${clause(blocking[0]!.text)}`);
    if (e.protocol?.approved) return say("ok", `v${definition.version} is already approved for A2UI ${a2uiVersion} ${e.protocol.source === "packaged" ? "in the sample" : "on this device"}.`);
    // A6.3a corrections (F-3): the promotion gate once more, immediately before the approval is recorded: a record that
    // became unreadable, or changed, while eligibility was evaluated stops it here. No transaction joins this read to the
    // authority's write; recorded approvals and withdrawals are untouched either way.
    const late = await promotionBlockers(current.loaded, definition);
    if (late.length > 0) return say("bad", `Not approved for A2UI ${a2uiVersion}: ${clause(late[0]!)}`);
    const u = await authority.update(approveProtocolChange(definition, e.technical.compositionSha256, a2uiVersion, origin));
    if (!u.ok) return say("bad", `Not approved for A2UI ${a2uiVersion}: it could not be recorded on this device (${u.reason}).`);
    if (!u.changed) return say("bad", `Not approved for A2UI ${a2uiVersion}: it changed in another tab (withdrawn, or already approved). Nothing was recorded here.`);
    const next = { ...(readyRef.current ?? current), authority: u.record };
    readyRef.current = next;
    setReady(next);
    say("ok", `Approved on this device for A2UI ${a2uiVersion}: v${definition.version}. Its approval for any other A2UI version is unchanged. Nothing is published.`);
  };

  const openApprove = (kind: "draft" | "protocol") => {
    approveOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setApproving({ kind, busy: false });
  };
  const closeApprove = () => {
    setApproving(null);
    // Back to what opened it; if that is gone (the next step replaced it), to the status sentence.
    setTimeout(() => {
      const back = approveOpener.current;
      (back && back.isConnected && !back.closest("[hidden]") ? back : statusButton.current)?.focus();
    }, 0);
  };
  const confirmApprove = async () => {
    if (!approving || approving.busy) return;
    setApproving({ ...approving, busy: true });
    if (approving.kind === "draft") await approveNow();
    else await approveProtocolNow();
    closeApprove();
  };

  // ---- Connected (D1.1b): Send for approval (PD18) and the authority's steps ------------------------------------

  const notifyConnected = (o: ConnectedOutcome) => {
    setNotice({ tone: o.tone, text: o.text, ...(o.disconnected ? { disconnected: true } : {}) });
    setAnnounce(o.text);
  };
  // N8: a "no answer arrived" notice says nothing once the authority has answered again.
  const answeredAt = cstate && !cstate.stale ? cstate.readAt : null;
  useEffect(() => {
    if (answeredAt) setNotice((n) => (n?.disconnected ? null : n));
  }, [answeredAt]);

  /**
   * Make a checked draft final on this device: it can't change after this, whatever the authority answers. No A2UI
   * approval is recorded on this device; connected, the only approval shown is the authority's.
   */
  const finalizeHere = async (current: Ready, v: CompositionDefinition, check: VersionCheck | undefined): Promise<{ ok: true; next: Ready; final: CompositionDefinition } | { ok: false; reason: string }> => {
    const governor = current.governors.get("none")!;
    const k = versionKey(v.id, v.version);
    const r = await approveVersion(current.loaded, governor, v.id, v.version, check, deviceStore());
    if (!r.ok) return { ok: false, reason: r.reason };
    forgetHistory(k);
    const next = adopt(current, r.loaded);
    const result: VersionCheck = { definition: r.approved, approval: r.approval, scenarios: r.scenarios, previous: { status: "none" } };
    next.hosts.set(k, await hostFor(governor, result));
    next.checks.get("none")!.set(k, result);
    next.shas = new Map(next.shas).set(k, r.approval.pins.compositionSha256);
    return { ok: true, next, final: r.approved };
  };

  /**
   * Send for approval (PD18). A draft becomes final here first; with `next`, a different version already holds this
   * number on the authority, so the next number is made from this one (same content), checked here, made final, and
   * that is sent. Yours stays on this device as it is. Then the runner stores it on the authority and asks for the
   * authority's own checks in the A2UI version in view: two calls, and either can stop (connection.ts).
   */
  const sendNow = async (next?: number): Promise<void> => {
    const current = readyRef.current ?? ready;
    if (!current || !definition || !connection) return;
    // Refused before anything changes: a draft refused here stays a draft (B3), and a version with a write whose
    // outcome is not known sends nothing more (B1).
    if (declaresPrivate(definition)) return notifyConnected({ tone: "bad", text: "Not sent. A masked private input may be approved and simulated on this device, but this definition cannot be sent for publication to agents." });
    const held = connection.unresolvedFor({ id: definition.id, version: definition.version });
    if (held) return notifyConnected(held);
    // A6.3a corrections (F-2): the promotion gate on what would be sent, before anything changes, so a refused draft is
    // not finalized and no next number is made for a version that could not be sent. A version adopted from the
    // authority with no origin information is not taken for a packaged one (promotionBlockersToSend; L-5).
    const early = await promotionBlockersToSend(current.loaded, definition);
    if (early.length > 0) return notifyConnected({ tone: "bad", text: `Not sent: ${clause(early[0]!)}` });
    const id = definition.id;
    let state = current;
    let final = definition;
    if (definition.status === "draft") {
      const f = await finalizeHere(state, definition, state.checks.get("none")?.get(key));
      if (!f.ok) return notifyConnected({ tone: "bad", text: `Not sent: ${f.reason}.` });
      state = f.next;
      final = f.final;
    }
    if (next !== undefined) {
      const d = await createDraft(state.loaded, id, deviceStore(), final.version);
      if (!d.ok) {
        readyRef.current = state;
        setReady({ ...state });
        return notifyConnected({ tone: "bad", text: `Not sent: ${d.reason}.` });
      }
      state = adopt(state, d.loaded);
      const draft = state.loaded.library.get(id, d.version)!;
      const check = await checkVersion(state.governors.get("none")!, draft, deviceStore());
      const f = await finalizeHere(state, draft, check);
      if (!f.ok) {
        readyRef.current = state;
        setReady({ ...state });
        persist({ ...prefs, version: d.version, scenario: null, state: null });
        return notifyConnected({ tone: "bad", text: `Draft v${d.version} was made from v${final.version}, and not sent: ${f.reason}.` });
      }
      state = f.next;
      final = f.final;
    }
    readyRef.current = state;
    setReady({ ...state });
    if (final.version !== definition.version) persist({ ...prefs, version: final.version, scenario: null, state: null });
    const sha = state.shas.get(versionKey(id, final.version)) ?? (await shaOf(final));
    const after = Math.max(final.version + 1, ...(state.loaded.library.entry(id)?.versions.map((v) => v.version + 1) ?? []), ...(cstate?.definitions ?? []).filter((d) => d.composition === id).map((d) => d.version + 1));
    // A6.3a corrections (F-2): once more, immediately before the request leaves this page, on exactly the definition it
    // carries: a record that became unreadable, or changed, during the preparation above stops it here. Once the request
    // has left, nothing here can withdraw it.
    const late = await promotionBlockersToSend(state.loaded, final);
    if (late.length > 0) return notifyConnected({ tone: "bad", text: final.version !== definition.version || definition.status === "draft" ? `v${final.version} is final on this device, and was not sent: ${clause(late[0]!)}` : `Not sent: ${clause(late[0]!)}` });
    notifyConnected(await connection.send({ id, version: final.version, name: final.name, sha }, JSON.parse(JSON.stringify(final)), a2uiVersion, after));
  };

  const openConnected = (spec: DialogSpec) => {
    cdialogOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCdialog({ spec, busy: false });
  };
  const closeConnected = () => {
    setCdialog(null);
    // Back to what opened it; if that is gone (the step replaced it), to the status sentence.
    setTimeout(() => {
      const back = cdialogOpener.current;
      (back && back.isConnected && !back.closest("[hidden]") && !(back as HTMLButtonElement).disabled ? back : statusButton.current)?.focus();
    }, 0);
  };
  const confirmConnected = async (extra: { group?: string; reason?: string }) => {
    if (!cdialog || cdialog.busy || !connection || !connectedTarget) return;
    setCdialog({ ...cdialog, busy: true });
    const spec = cdialog.spec;
    const t = connectedTarget;
    let o: ConnectedOutcome | null = null;
    switch (spec.kind) {
      case "send":
        await sendNow(spec.next);
        break;
      case "approve":
        o = await connection.approve(t, spec.protocol);
        break;
      case "publish":
        o = extra.group ? await connection.publish(t, spec.protocol, extra.group) : null;
        break;
      case "stop":
        o = await connection.stopPublishing(t, spec.record);
        break;
      case "withdraw":
        o = extra.reason ? await connection.withdraw(t, extra.reason) : null;
        break;
      case "restore":
        o = await connection.restore(t, spec.protocol);
        break;
    }
    if (o) notifyConnected(o);
    closeConnected();
  };
  const copyApprovalRequest = async () => {
    if (!definition || !connectedTarget || !cstate) return;
    const text = approvalRequest({ name: definition.name, id: definition.id, version: definition.version, sha: connectedTarget.sha, protocol: a2uiVersion, from: cstate.session?.person.name ?? "a test person" });
    const ok = await copyText(text, () => undefined);
    notifyConnected(ok ? { tone: "ok", text: `Copied an approval request for ${definition.name} v${definition.version}, A2UI ${a2uiVersion}, with its exact content hash. Composer sends it nowhere.` } : { tone: "warn", text: `The clipboard refused. Ask an approver to approve ${definition.id} v${definition.version} for A2UI ${a2uiVersion}, content ${connectedTarget.sha}.` });
  };

  /**
   * Open the withdrawal or restoration confirmation from the version menu, whatever element is selected (J4): in the
   * Sample's Publish panel, or in a project's Approval section (V3.4). `pressed` is where a pointer pressed to open it.
   */
  const openLifecycle = (which: "withdraw" | "restore", pressed: Box | null = null) => {
    setLifecycle(which);
    setLifecyclePressed(pressed);
    setTab(publishTab ? "publish" : "checks");
    showInspector();
    setTimeout(() => document.querySelector<HTMLElement>(which === "withdraw" ? '[data-testid="withdraw-confirm"] button:last-child' : '[data-testid="restore-confirm"] button:last-child')?.focus(), 0);
  };

  /** Withdraw the selected approved version's approval on this device (decision 34). Its definition does not change. */
  const withdrawNow = async () => {
    if (!ready || !definition) return;
    const host = ready.hosts.get(key);
    if (!host) return;
    setLifecycleBusy(true);
    const authority = authorityRef.current;
    if (!authority) return;
    const r = await withdrawApproval({ definition, host, authority, origin: originIn(ready.loaded, key) });
    setLifecycleBusy(false);
    setLifecycle(null);
    if (!r.ok) {
      setNotice({ tone: "bad", text: `Not withdrawn: ${r.reason}.` });
      setAnnounce(`Not withdrawn: ${r.reason}.`);
      return;
    }
    setReady({ ...ready, authority: r.record });
    setNotice(r.warning ? { tone: "warn", text: r.warning } : { tone: "ok", text: `Approval of v${definition.version} withdrawn on this device. v${definition.version} itself is unchanged, and no other version is used in its place.` });
    setAnnounce(`Approval of version ${definition.version} withdrawn.`);
  };

  /** The Playground's authorization test: withdraw an exact version's approval exactly as withdrawNow does. */
  const withdrawExact = async (ref: CompositionReference): Promise<string | null> => {
    const current = readyRef.current ?? ready;
    const authority = authorityRef.current;
    if (!current || !authority) return "Compositions is not ready";
    const v = current.loaded.library.get(ref.composition, ref.version);
    const k = versionKey(ref.composition, ref.version);
    const host = current.hosts.get(k);
    if (!v || !host || (await shaOf(v)) !== ref.definitionSha256) return "that exact version is not here";
    const r = await withdrawApproval({ definition: v, host, authority, origin: originIn(current.loaded, k) });
    if (!r.ok) return r.reason;
    const next = { ...(readyRef.current ?? current), authority: r.record };
    readyRef.current = next;
    setReady(next);
    setAnnounce(`Approval of ${v.name} version ${v.version} withdrawn.`);
    return null;
  };
  /** Open the Playground on an exact eligible version ("Test in Playground"). */
  const testInPlayground = async (v: CompositionDefinition) => {
    launchN.current += 1;
    setLaunch({ reference: { composition: v.id, version: v.version, definitionSha256: await shaOf(v) }, title: v.name, n: launchN.current });
    go("playground");
  };

  /** Restore a withdrawn approval: a person's decision and a check that passes now. */
  const restoreNow = async () => {
    if (!ready || !definition) return;
    const host = ready.hosts.get(key);
    if (!host) return;
    setLifecycleBusy(true);
    setAnnounce("Running the checks before restoring…");
    const authority = authorityRef.current;
    if (!authority) return;
    const r = await restoreApproval({ governor: ready.governors.get("none")!, definition, host, authority, origin: originIn(ready.loaded, key) });
    setLifecycleBusy(false);
    setLifecycle(null);
    if (!r.ok) {
      setNotice({ tone: "bad", text: `Not restored: ${r.reason}.` });
      setAnnounce(`Not restored: ${r.reason}.`);
      return;
    }
    const current = readyRef.current ?? ready;
    current.approvalGen.set(key, r.approvalGeneration ?? r.record.generation);
    const restoredElsewhere = new Set(current.restoredElsewhere);
    restoredElsewhere.delete(key);
    setReady({ ...current, authority: r.record, restoredElsewhere });
    setNotice(
      r.warning
        ? { tone: "warn", text: r.warning }
        : { tone: "ok", text: `Approval of v${definition.version} restored on this device: its checks pass now. It is approved for A2UI ${a2uiVersion}; any other A2UI version needs a person's approval again, and screens shown before the withdrawal stay unusable.` },
    );
    setAnnounce(`Approval of version ${definition.version} restored.`);
  };

  /**
   * Read the authority and apply it to every host here (R1): a withdrawal anywhere applies at once, and a
   * restoration elsewhere is said, never applied, until this tab's own checks pass. Run when another tab says the
   * record changed, and before anything is shown, so a lost message cannot leave this tab authorizing what was
   * withdrawn.
   */
  const syncAuthority = useCallback(async () => {
    const authority = authorityRef.current;
    const current = readyRef.current;
    if (!authority || !current || authority.blockAll) return;
    const record = await authority.read();
    const standing = await applyAuthority(
      record,
      current.loaded.library.entries.flatMap((x) => x.versions.map((v) => ({ definition: v, host: current.hosts.get(versionKey(v.id, v.version)), approvalGeneration: current.approvalGen.get(versionKey(v.id, v.version)) ?? 0 }))),
    );
    const latest = readyRef.current ?? current;
    const elsewhere = new Set(standing.restoredElsewhere);
    const same = elsewhere.size === latest.restoredElsewhere.size && [...elsewhere].every((k) => latest.restoredElsewhere.has(k));
    if (standing.withdrawn.length || !same || record.generation !== latest.authority.generation) {
      const next = { ...latest, authority: record, restoredElsewhere: elsewhere };
      readyRef.current = next;
      setReady(next);
    }
  }, []);
  useEffect(() => {
    if (!ready || !authorityRef.current) return;
    return authorityRef.current.subscribe(() => void syncAuthority());
  }, [!!ready, syncAuthority]);

  // Ctrl or Cmd+Z undoes, with Shift redoes, element and structure edits on a draft, outside text fields.
  const historyKeys = useRef<(e: KeyboardEvent) => void>(() => {});
  historyKeys.current = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || (k !== "z" && k !== "y") || definition?.status !== "draft") return;
    // Text editing keeps the browser's own undo; a checkbox, select, radio or button does not edit text.
    const el = e.target as HTMLElement | null;
    const typing = !!el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "range", "color", "file"].includes((el as HTMLInputElement).type)));
    if (typing) return;
    e.preventDefault();
    void stepHistory(k === "y" || e.shiftKey ? "redo" : "undo");
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => historyKeys.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const instanceForLabels = shown?.ok ? shown.instance : null;
  const onAction = useCallback(
    (action: A2uiClientAction, message?: OutboundActionMessage) => {
      if (!ready || !definition) return;
      actionSeen.current = true;
      const a = action as unknown as { name: string; surfaceId: string; sourceComponentId: string; context?: Json };
      const host = ready.hosts.get(key);
      // Shown in its recordable form only: a sensitive value is replaced, never displayed or kept. A preview has no
      // host yet; the same redaction applies, from the definition's own sensitive inputs.
      const event = { name: a.name, surfaceId: a.surfaceId, sourceComponentId: a.sourceComponentId, context: a.context ?? {} };
      const recordable = host ? host.redact(event) : redactEvent(event, definition);
      if (message) noteActionMessage(message, recordable);
      const declared = definition.actions.find((x) => x.name === a.name);
      const label = controlLabel(instanceForLabels, a.sourceComponentId);
      setLastAction({ name: a.name, label, context: recordable.context, consequential: !!declared?.consequential, ...(message ? { envelope: message.version } : {}) });
      setAnnounce(`${label ?? sentence(humanize(a.name))}: preview only, nothing runs in Compositions.`);
    },
    [ready, key, definition, instanceForLabels],
  );

  /**
   * A button on the canvas that dispatches no action (a confirmation's "Not now") still gets feedback, and
   * never leaves an earlier action's note on screen (D0.1). The click is seen in the capture phase; if no
   * action followed it, the note says the button sends nothing.
   */
  const onCanvasClick = useCallback((target: HTMLElement) => {
    const button = target.closest("button");
    if (!button) return;
    actionSeen.current = false;
    const label = button.textContent?.trim() || null;
    setTimeout(() => {
      if (actionSeen.current) return;
      setLastAction({ name: null, label, context: {}, consequential: false });
      setAnnounce(`${label ?? "That button"}: preview only, it sends nothing.`);
    }, 0);
  }, []);

  // C5b: a shown control says it was pressed (dspack:shown-press, bubbling); the note says why it didn't change. It
  // counts as the click's feedback, so the button note above does not replace it.
  const onShownPress = useCallback((press: ShownPress) => {
    actionSeen.current = true;
    setLastAction({ name: null, label: press.label, context: {}, consequential: false, shown: press });
    setAnnounce(shownSentence(press));
  }, []);
  useShownPress(stage, onShownPress);

  // On a phone an open panel is a modal sheet (R3): everything behind it is inert, and Tab stays inside it.
  // Wider screens keep side panels non-modal.
  useModalSheet(layout === "narrow", open.library ? "library" : open.inspector ? "inspector" : null, (p) => panels.current[p as Panel] ?? null, "cl-scrim");
  // I4 (INTERACTION-READINESS.md): a control reached in the inspector is not hidden by a sticky bar at its foot.
  useStickyClearance(() => panels.current.inspector);

  // Escape closes a sheet on a phone; not when it closes a dialog opened from the sheet (V4: New composition), whose
  // opener must still be there to take focus back.
  const openSheet = (Object.keys(open) as Panel[]).find((p) => open[p]);
  useSheetEscape(layout === "narrow", openSheet ? () => closeDrawer(openSheet) : null);

  const entries = useMemo(() => {
    const all = ready?.loaded.library.entries ?? [];
    const q = filter.trim().toLowerCase();
    if (!q) return all;
    return all.filter((e) => {
      const v = e.approved ?? e.versions[0]!;
      return [v.name, v.summary, ...v.states.map((s) => purposeLabel(s.purpose))].join(" ").toLowerCase().includes(q);
    });
  }, [ready, filter]);

  const frameMode = layout !== "narrow" && tall ? "fixed" : "flow";
  /**
   * The A2UI version (D1.1a, item 9; WIREFRAMES W1 note 6): out of the header, a control of whichever segment is
   * showing (only one is), named for what it does there. It decides what is previewed and run; it never silently
   * decides what an approval records, since the approve action names its own A2UI version.
   */
  const protocolControl = (label: ReactNode, testid?: string) => (
    <>
    <label className="cl-preview-protocol" title="Switching starts new sessions in that version: nothing on screen is carried over" data-testid={testid}>
      <span>{label}</span>
      <select
        ref={versionSelect}
        className="af-select cl-input"
        value={a2uiVersion}
        onChange={(e) => onVersion?.(e.target.value === "1.0" ? "1.0" : "0.9.1")}
        disabled={!onVersion}
        aria-describedby="cl-protocol-help"
        data-testid="a2ui-version-select"
      >
        <option value="0.9.1">0.9.1 (default)</option>
        <option value="1.0">1.0 (experimental)</option>
      </select>
      <span id="cl-protocol-help" className="cl-sr">
        Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for.
      </span>
    </label>
    {/* What a switch reset, right after the selector, so the next Tab reaches its Dismiss (N3). Fixed, so it never
        moves the canvas; the live region in the header says it. */}
    {switchNote && (
      <span className="cl-switched" data-testid="version-switch-notice">
        <span>{switchNote}</span>
        <button className="cl-tool" onClick={() => setSwitchNote(null)} aria-label="Dismiss the version change notice" data-testid="version-switch-dismiss">
          Dismiss
        </button>
      </span>
    )}
    </>
  );
  /**
   * V1: the workspace's part of the one application bar. In the Sample, its chip (which compositions these are, and
   * where their truth is kept) and its three destinations, drawn as the bar draws a project's; in a project, whose
   * chip and destinations are the bar's own, only the live region.
   */
  const scopeText = LOCAL_RUNNER ? SCOPE_LABEL : "This device only";
  const header = (
    <>
      {isSample &&
        idSlot &&
        createPortal(
          // One scope label at every width (D1.1a, item 5). It does not pretend the Sample is a project.
          <span className="ab-chip__in" data-testid="scope-label" data-scope={LOCAL_RUNNER ? "local-runner" : "device"}>
            <span className="ab-chip__name">Astryx sample</span>
            <span className="ab-sr"> · </span>
            <span className="ab-chip__meta ab-chip__kept">
              <span className="ab-chip__scope">{scopeText}</span>
              {/* D1.1b: who the runner signed in, chosen in the harness chrome, never here. The roles are in the
                  Publish panel. */}
              <PersonLabel state={cstate} />
            </span>
          </span>,
          idSlot,
        )}
      {slot &&
        createPortal(
          <>
            {/* Three destinations: a group, not a second navigation landmark (D1.1a, item 7). A project has one
                destination here, its compositions, which the bar already shows (D1.3a). */}
            {isSample && (
              <div className="ab__group" role="group" aria-label="Workspace" data-testid="library-scope">
                {SEGMENTS.map(([to, label]) => (
                  <button key={to} className="ab__link" aria-current={destination === to ? "page" : undefined} onClick={() => go(to)} data-testid={`seg-${label.toLowerCase()}`}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            {/* Said through a live region that exists before its text changes, so it is announced (N3). */}
            <span className="cl-sr" aria-live="polite" data-testid="version-switch-announce">
              {switchSaid.current ? switchedText(switched!.from, switched!.to) : ""}
            </span>
          </>,
          slot,
        )}
    </>
  );

  if (failed) {
    return (
      <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={open}>
        {header}
        <div className="cl-canvas" role="alert">
          <Empty title="Compositions could not start">{failed}</Empty>
        </div>
      </Frame>
    );
  }
  if (!ready) {
    return (
      <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={open}>
        {header}
        <div className="cl-canvas" aria-busy="true">
          <p className="cl-loading" role="status">
            Loading the compositions and checking each one against the design rules…
          </p>
        </div>
      </Frame>
    );
  }

  const entry = definition ? ready.loaded.library.entry(definition.id) : undefined;
  const governed = whatIf === "none";
  const governor = ready.governors.get(whatIf)!;
  const toolchain = governor.toolchain;
  const drawerProps = (panel: Panel) => (layout === "narrow" ? { role: "dialog", "aria-modal": true, "aria-labelledby": `cl-${panel}-title` } : { "aria-labelledby": `cl-${panel}-title` });
  const rules = governed ? `the ${binding.label} design rules` : "the stricter try-out rule";
  const failing = check && !check.approval ? check.scenarios.filter((s) => !s.matches).map((s) => s.id) : [];
  const nameOf = (id: string) => {
    const s = definition?.scenarios.find((x) => x.id === id);
    return s && definition ? scenarioName(s, definition.id) : id;
  };
  /** What a refusal by a rule leads with (a plain sentence, presentation.ts), and the contract's own rationale. */
  const ruleText = (ruleId: string | undefined) => {
    const rationale = ((governor.contract.rules ?? []) as Json[]).find((r) => r.id === ruleId)?.rationale as string | undefined;
    return { lead: (ruleId ? RULE_LEADS[ruleId] : undefined) ?? plainRationale(rationale), rationale: rationale ?? null };
  };
  const instance = shown?.ok && shownKey === key ? shown.instance : null;
  const outcome = describeOutcome(shown, scenario, definition, check, failing, nameOf, previewing && preview);

  // ---- Selection (advanced authoring) ----------------------------------------------------------------------
  const stateName = (id: string) => {
    const st = definition?.states.find((x) => x.id === id);
    return st ? (st.title ?? sentence(humanize(st.id))) : id;
  };
  const shownState = instance?.state ?? null;
  const listedState = definition ? (structureState && definition.states.some((x) => x.id === structureState) ? structureState : (shownState ?? definition.states[0]!.id)) : null;
  const structure = definition && listedState ? structureOf(definition.states.find((x) => x.id === listedState)!) : null;
  // Where each rendered component came from, worked out from this instance's own evidence (null: canvas selection is off).
  const elements = definition && instance && scenario ? instanceElements(definition, instance, scenario.data as Json) : null;
  const counts = elements ? new Map([...elements.byKey].map(([k, v]) => [k, v.length])) : null;
  const statesOfSelected = selection && definition ? statesWithElement(definition, selection.key) : [];
  const homeState = selection && structure && findInStructure(structure, selection.key) ? listedState : (statesOfSelected[0] ?? null);
  const selectedTrail = selection && definition && homeState ? findInStructure(structureOf(definition.states.find((x) => x.id === homeState)!), selection.key) : null;
  const selectedIds = selection && elements ? (elements.byKey.get(selection.key) ?? []) : [];
  const pickedId = selection?.item != null ? (selectedIds[selection.item] ?? null) : null;
  // V2: the selected element's name, said on the stage above the artboard while its outline is drawn, never over it.
  const selectedNode = selectedTrail?.at(-1) ?? null;
  const selectionLabel =
    selectedNode && selectedIds.length > 0
      ? `${elementName(selectedNode)}${elementSummary(selectedNode) ? `: ${elementSummary(selectedNode)}` : ""}${selection?.item != null ? ` · item ${selection.item + 1} of ${selectedIds.length}` : ""}`
      : null;
  const itemContext: ItemContext | null =
    selection?.item != null && instance && pickedId
      ? {
          index: selection.item,
          count: selectedIds.length,
          witness: instance.actions.find((a) => a.item?.index === selection.item)?.item?.witness ?? [],
          payload: instance.actions.find((a) => a.componentId === pickedId)?.payload,
        }
      : null;
  const selectElement = (key: string | null, item: number | null = null) => {
    setSelection(key ? { key, item } : null);
    if (key) setTab("design");
  };
  const pickOnCanvas = (componentId: string) => {
    const origin = elements?.byComponent.get(componentId);
    if (!origin || !definition) return;
    selectElement(origin.key, origin.item?.index ?? null);
    setPickedInSelect(true);
    showInspector();
    const trail = statesWithElement(definition, origin.key).length ? findInStructure(structureOf(definition.states.find((x) => x.id === instance!.state)!), origin.key) : null;
    const node = trail?.at(-1);
    setAnnounce(`Selected ${node ? elementName(node) : "an element"}${origin.item ? `, item ${origin.item.index + 1}` : ""}.`);
  };

  // ---- Template editing (draft) ------------------------------------------------------------------------------
  const editable = !!definition && definition.status === "draft" && governed;
  // Slice D: a composition promoted from a block, and what is left to resolve before a draft of it is approved.
  // A6.3a: what is known of where it came from, as stored now (promotionState); while that cannot be read, what this tab holds.
  const promotion = definition ? (promotionRead?.known ? promotionRead.promotions : (ready.loaded.stored.promotions ?? [])).find((p) => p.composition === definition.id) : undefined;
  // A6.3a (D6): this device's versions can't be approved or used by agents while the block information can't be read.
  const promotionsUnread = !promotionsKnown && !!definition && originIn(ready.loaded, versionKey(definition.id, definition.version)) !== "packaged";
  // A3: a composition made from a screen kept in Build: where it came from, shown and never trusted (conversion-panel.tsx).
  const conversion = definition ? conversionOf(ready.loaded, definition.id) : undefined;
  const promotionBlock = promotion ? (blocks === null ? undefined : (blocks.find((b) => b.id === promotion.block && b.version === promotion.version) ?? null)) : undefined;
  const unresolved =
    promotion && definition?.status === "draft"
      ? promotionBlock
        ? promotionIssues(definition, promotionBlock.actions ?? [], promotionBlock.constraints)
        : [promotionBlock === null ? `The block it was promoted from (${promotion.block} v${promotion.version}) is not available, so its actions cannot be checked.` : "Reading the block it was promoted from…"]
      : [];
  // Transition intent (decision 81): each intended next state must be reached by an example before approval.
  const intentIssues = definition?.status === "draft" ? transitionIssues(definition) : [];
  const showPromotion = () => {
    setSelection(null);
    setTab("design");
    showInspector();
    setTimeout(() => document.getElementById("cl-promotion-section")?.scrollIntoView({ block: "start" }), 120);
  };
  const promotionOps = {
    map: async (node: string) => {
      const refused = await applyTracked(mapEdit(node), "Map an action from the block");
      setPromoStatus(refused ? { tone: "bad", text: `Not mapped: ${refused}` } : { tone: "ok", text: `Mapped: pressing “${node}” now sends its action. The checks need to run again.` });
    },
    remove: async (kind: "repeat" | "condition", field: string) => {
      const r = definition ? removeEdit(definition, kind, field) : ({ ok: false, reason: "That part is no longer in this draft." } as const);
      if (!r.ok) return setPromoStatus({ tone: "bad", text: r.reason });
      // Condition 2: whatever happens is said; nothing is left uncaught.
      const refused = await applyTracked(r.edit, "Remove a part from the block").catch((e: unknown) => (e instanceof Error ? e.message : String(e)));
      setPromoStatus(refused ? { tone: "bad", text: `Not removed: ${plainTemplateIssue(refused)}` } : { tone: "ok", text: `Removed the part ${kind === "repeat" ? `repeated for each item in “${humanize(field)}”` : `shown when “${humanize(field)}” is set`}. Undo brings it back. The checks need to run again.` });
    },
    inspect: (k: string) => selectElement(k),
  };
  // Undo and Redo: with the canvas controls on wider screens; on a phone, in whichever sheet is open, where the
  // editing happens, so the canvas header keeps its 44 px targets on two rows.
  const historyControls = editable ? <HistoryControls canUndo={!!history.current.get(key)?.past.length} canRedo={!!history.current.get(key)?.future.length} undo={() => stepHistory("undo")} redo={() => stepHistory("redo")} /> : null;
  const editState = homeState ?? listedState;
  /**
   * One structural or identity edit: tried on a copy first, so a refusal is said plainly and nothing changes;
   * then applied as one edit through editDraft (the loader decides), and the selection and keyboard focus follow
   * the element to where it now is.
   */
  const runTemplate = async (mutate: (d: CompositionDefinition) => { ok: true; key: string } | { ok: false; reason: string }, said: string, subject?: string): Promise<string | null> => {
    if (!definition || !editable) return "Only a draft can be edited.";
    const dry = mutate(structuredClone(definition));
    if (!dry.ok) return `${sentence(dry.reason)}.`;
    const refused = await applyTracked((d) => void mutate(d), said.replace(/\.$/, ""));
    if (refused) return plainTemplateIssue(refused, subject);
    setSelection({ key: dry.key, item: null });
    setTreeFocus({ key: dry.key, n: Date.now() });
    setEditStatus({ text: `${said} The checks need to run again.`, tone: "ok", n: Date.now() });
    return null;
  };
  /**
   * A4: one data-field edit (declare, remove): tried on a copy first, so a refusal is said in place and nothing
   * changes, then applied as one edit through editDraft. Not an undo step: undo covers elements and what they do.
   */
  const runData: DataEdit = async (op) => {
    const current = latestDraft();
    if (!current || current.status !== "draft") return "Only a draft can be edited.";
    const dry = op(structuredClone(current));
    if (!dry.ok) return `${sentence(dry.reason)}.`;
    const refused = await applyEdit((d) => void op(d));
    return refused ? plainTemplateIssue(refused) : null;
  };
  const contract = governor.contract as Json;
  const palette = paletteFor(binding.referenceId);
  /** What the insert list and its messages call a component: the Astryx names as before, the palette's own otherwise. */
  const insertName = (component: Insertable) => (COMPONENT_LABEL[component] ?? palette.find((e) => e.component === component)?.label ?? component).toLowerCase();
  /**
   * D1.3a (AC52): in a project, how the canvas draws each insertable, read from the registry it draws with. The sample's
   * insert list is unchanged.
   */
  const drawnText = (component: Insertable): string | null => {
    if (isSample) return null;
    const requires = [...palette, SHADCN_OPTION].find((e) => e.component === component)?.requires ?? [component];
    const d = drawnBy(binding.referenceId, requires, governor.catalog(a2uiVersion));
    if (d.native) return `Drawn by ${binding.label}`;
    if (d.wireframe.length === d.drawn.length) return `Drawn as a wireframe: ${binding.label} has no renderer for it here`;
    return `Partly a wireframe: no ${binding.label} renderer here for ${d.wireframe.join(", ")}`;
  };
  const templateOps =
    editable && editState
      ? {
          insert: async (at: { key: string; position: Position }, component: Insertable, label: string) => {
            const what = insertName(component);
            const problem = await runTemplate((d) => applyInsert(d, { stateId: editState, at, component, label }, binding.referenceId), `Added ${/^[aeiou]/.test(what) ? "an" : "a"} ${what}.`, what);
            if (!problem && (component === "button" || component === "text-input") && open.inspector)
              setTimeout(() => document.querySelector<HTMLElement>(`[data-testid="element-inspector"] [data-group="${component === "button" ? "When pressed" : "What a person types"}"]`)?.scrollIntoView({ block: "start" }), 120);
            return problem;
          },
          move: (to: { key: string; position: Position }, what = "Moved.") => (selection ? runTemplate((d) => moveNode(d, editState, selection.key, to), what) : Promise.resolve("Select an element first.")),
          remove: (resolve: boolean) => (selection ? runTemplate((d) => removeNode(d, editState, selection.key, resolve), "Removed.") : Promise.resolve("Select an element first.")),
          /** Whether a component can go at a place: tried on a copy and validated by the loader, changing nothing. */
          check: async (at: { key: string; position: Position }, component: Insertable) => {
            const copy = structuredClone(definition) as CompositionDefinition;
            const r = applyInsert(copy, { stateId: editState, at, component, label: "" }, binding.referenceId);
            if (!r.ok) return `${sentence(r.reason)}.`;
            const issues = await definitionIssues(copy, binding);
            return issues.length ? plainTemplateIssue(issues[0]!, insertName(component)) : null;
          },
          checkMove: async (into: string) => {
            if (!selection) return "Select an element first.";
            const copy = structuredClone(definition) as CompositionDefinition;
            const r = moveNode(copy, editState, selection.key, { key: into, position: "inside" });
            if (!r.ok) return `${sentence(r.reason)}.`;
            const issues = await definitionIssues(copy, binding);
            return issues.length ? plainTemplateIssue(issues[0]!) : null;
          },
        }
      : null;
  const contentApi =
    editable && editState && selection && definition
      ? {
          set: async (field: string, value: unknown, label: string) => {
            const change = { stateId: editState, key: selection.key, field, value };
            const problem = contentProblem(definition, contract, change);
            if (problem) return problem;
            const refused = await applyTracked((d) => applyContent(d, change), `${label} change`);
            if (refused) return plainTemplateIssue(refused);
            setEditStatus({ text: `${label} changed. The checks need to run again.`, tone: "ok", n: Date.now() });
            return null;
          },
          /** A4: draw the selected element once for each item of a declared list (composer-core repeatElement). */
          repeat: (list: string) => runTemplate((d) => repeatElement(d, editState, selection.key, list), `Repeated for each item in ${fieldLabel(list)}.`),
          /** A4 review S2: what these parts would need of a use that leaves an optional field out, before Apply. */
          optionalNote: (field: string, value: unknown) => optionalNote(definition, editState, selection.key, field, value),
          assignId: (id: string) => runTemplate((d) => assignElementId(d, editState, selection.key, id), `It now has the id ${id}.`),
          renameId: (to: string) => {
            const from = selection.key.startsWith("#") ? selection.key.slice(1) : null;
            return from ? runTemplate((d) => renameElementId(d, from, to), `Renamed to ${to}; every state and declaration that used it follows.`) : Promise.resolve("It has no id to rename.");
          },
        }
      : undefined;

  // ---- New composition (V4: a dialog) ------------------------------------------------------------------------

  const newButton = (where: "gallery" | "panel") => (
    <button className={where === "gallery" ? "sh-btn sh-btn--primary" : "cl-tool"} onClick={() => setCreating(true)} aria-haspopup="dialog" data-testid="new-composition-open">
      New composition…
    </button>
  );
  /** Close the dialog; after something was made, focus goes to the new draft's heading unless the inspector took it. */
  const closeCreating = (made: boolean) => {
    setCreating(false);
    setStartWay(undefined);
    if (made)
      setTimeout(() => {
        const at = document.activeElement;
        if (!at || at === document.body) canvasHeading.current?.focus();
      }, 80);
  };
  // A6.1 (G2): an id kept on this device for a definition this build cannot open is taken too.
  const taken = ready ? takenIds(ready.loaded) : new Set<string>();
  const newDialog = creating && ready && (
    <NewCompositionDialog
      binding={binding}
      sample={isSample}
      initialWay={startWay}
      initialFill={startFill}
      create={async (input) => {
        const p = await createNow(input);
        if (!p) closeCreating(true);
        return p;
      }}
      fromBlock={
        isSample ? (
          blocks && blocks.length > 0 ? (
            <BlockList
              blocks={blocks}
              taken={taken}
              reference={binding.label}
              promote={async (b) => {
                const p = await promoteNow(b);
                if (!p) closeCreating(true);
                return p;
              }}
            />
          ) : (
            <p className="nc-note">{blocks ? "There are no blocks to start from here." : "Reading the blocks…"}</p>
          )
        ) : surfaces.length > 0 ? (
          <AcceptedList
            surfaces={surfaces}
            taken={taken}
            reference={binding.label}
            promote={async (x) => {
              const p = await promoteSurfaceNow(x);
              if (!p) closeCreating(true);
              return p;
            }}
          />
        ) : (
          <FromBlockEmpty label={binding.label} />
        )
      }
      onClose={() => closeCreating(false)}
    />
  );

  // ---- Compositions panel -----------------------------------------------------------------------------------

  const libraryPanel = (
    <aside
      id="cl-library"
      className={`cl-panel cl-panel--library${open.library ? " cl-panel--open" : ""}`}
      {...drawerProps("library")}
      hidden={!open.library}
      tabIndex={-1}
      ref={(el) => void (panels.current.library = el)}
    >
      <div className="cl-panel__head">
        {/* The view switch below is the panel's visible heading; this names the panel (and the phone's sheet). V6d
            (criterion 19): the place's name is in the bar only, so the list is "All compositions", as the gallery's is. */}
        <h2 className="cl-sr" id="cl-library-title">
          {leftView === "structure" ? "Structure" : "All compositions"}
        </h2>
      <div className="cl-switch" role="group" aria-label="Show in this panel">
        <button className={`cl-switch__opt${leftView === "compositions" ? " cl-switch__opt--on" : ""}`} aria-pressed={leftView === "compositions"} onClick={() => setLeftView("compositions")} data-testid="view-compositions">
          Compositions
        </button>
        <button className={`cl-switch__opt${leftView === "structure" ? " cl-switch__opt--on" : ""}`} aria-pressed={leftView === "structure"} onClick={() => setLeftView("structure")} disabled={!definition} data-testid="view-structure">
          Structure
        </button>
      </div>
        {layout === "narrow" && (
          <button className="cl-tool" onClick={() => closeDrawer("library")}>
            Close
          </button>
        )}
      </div>
      {leftView === "structure" && definition && structure && listedState ? (
        <StructurePanel
          definition={definition}
          structure={structure}
          stateId={listedState}
          shownState={shownState}
          states={definition.states.map((x) => ({ id: x.id, label: stateName(x.id) }))}
          onState={setStructureState}
          selected={selection?.key ?? null}
          onSelect={(k) => {
            revealSelection.current = true;
            selectElement(k);
          }}
          onOpen={(k) => {
            selectElement(k);
            showInspector();
          }}
          counts={counts}
          focus={treeFocus}
          tools={templateOps && definition ? <TemplateTools ref={toolsRef} definition={definition} contract={contract} stateId={listedState} selected={selection && homeState === listedState ? selection.key : null} ops={templateOps} layout={layout} extra={layout === "narrow" && open.library ? historyControls : null} palette={binding.referenceId} drawn={drawnText} /> : undefined}
          onShortcut={templateOps ? (sc) => toolsRef.current?.shortcut(sc) : undefined}
          onEditStates={() => {
            setSelection(null);
            setTab("design");
            showInspector();
            setTimeout(() => document.getElementById("cl-states-section")?.scrollIntoView({ block: "start" }), 80);
          }}
        />
      ) : (
      <>
      {/* V4: a project with no composition opens on the gallery, which says so (project-empty); New composition is a
          dialog, here and in the gallery, with From a block inside it. */}
      <label className="cl-label" htmlFor="cl-filter">
        Find a composition
      </label>
      <input id="cl-filter" className="af-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Name or purpose" />
      <div className="cl-new">{newButton("panel")}</div>
      {/* A5: a project's Agents, beside its compositions (A5.md, decision D1). */}
      {!isSample && (
        <button className="cl-link cl-agents-open" onClick={openAgents} data-testid="project-agents-open-panel">
          What agents on this device could use
        </button>
      )}
      {entries.length === 0 ? (
        <Empty title="No composition matches">Clear the search to see all {ready.loaded.library.entries.length}.</Empty>
      ) : (
        <ul className="cl-list" data-testid="library-list">
          {entries.map((e) => {
            const shownVersion = e.approved ?? e.versions[0]!;
            const selected = e.id === definition?.id;
            return (
              <li key={e.id}>
                <button className={`cl-item${selected ? " cl-item--selected" : ""}`} aria-current={selected ? "true" : undefined} onClick={() => select(e.id)} data-testid={`library-item-${e.id}`}>
                  <span className="cl-item__name">{shownVersion.name}</span>
                  <span className="cl-item__summary">{shownVersion.summary}</span>
                  <span className="cl-item__versions">
                    {e.versions.map((v) => (
                      <span key={v.version} className={badgeClass(v)}>
                        v{v.version} · {shortStanding(v)}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {/* V4: what Export carries and which vocabulary the project's compositions are checked against is said in the
          gallery, with the compositions (D1.3a, AC56; V2 row 24). */}
      {/* AC33: a sample version the device's own versions keep out is named, never silently dropped or overwritten. */}
      {(ready.loaded.sample?.skipped ?? []).map((x) => (
        <p key={x.key} className="cl-notice cl-notice--warn" data-testid="sample-skipped" data-key={x.key}>
          {skipSentence(x, ready.loaded.library.entry(x.composition)?.versions[0]?.name ?? sentence(humanize(x.composition)))}
        </p>
      ))}
      {/* V4: blocks are promoted from New composition's From a block, with the same confirmation (newDialog). */}
      {/* The list comes first; the guide follows it, compact, and can be put away and brought back (D0.1). The guide and
          the Corpus are the sample's (D1.3a). */}
      {!isSample ? null : guide ? (
        <section className="cl-guide" aria-labelledby="cl-guide-title" data-testid="first-run" tabIndex={-1} ref={guideRef}>
          <h3 id="cl-guide-title" className="cl-guide__title">
            New here? Four quick examples
          </h3>
          <p>
            Composer lets you design screens an AI agent can fill with real data, and keeps them on-brand. Each <strong>composition</strong> above is one screen design: an agent supplies the data, and Composer checks the result against the {binding.label} design system&rsquo;s rules before anyone sees it.
          </p>
          <ol className="cl-guide__steps">
            {GUIDE.map((step) => (
              <li key={step.id}>
                <button className="cl-guide__step" onClick={() => takeGuide(step)} data-testid={`guide-${step.id}`}>
                  <span className="cl-guide__step-title">{step.title}</span>
                  <span className="cl-guide__step-detail">{step.detail}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="cl-dim">To change a composition, choose “Create draft” on an approved version, then edit it in the inspector and in Structure.</p>
          <p className="cl-dim">
            Then watch a simulated agent use these screens:{" "}
            <button className="cl-link" onClick={() => go("playground")} data-testid="guide-playground">
              reserve a hotel in the Playground
            </button>
            .
          </p>
          <button className="cl-tool" onClick={dismissGuide} data-testid="guide-dismiss">
            Hide the guide
          </button>
        </section>
      ) : (
        <button className="cl-link cl-guide-show" onClick={showGuide} data-testid="guide-show">
          New here? Show the guide
        </button>
      )}
      {/* D1.1a, item 8: the Corpus is reference material, reached from here, with its content unchanged. */}
      {isSample && <section className="cl-reference" aria-labelledby="cl-reference-title">
        <h3 className="cl-label" id="cl-reference-title">
          Reference
        </h3>
        <button className="cl-link" onClick={() => go("corpus")} data-testid="open-corpus">
          Reference corpus
        </button>
        <p className="cl-dim">The reference surfaces of both design systems, at the A2UI version previewed.</p>
      </section>}
      </>
      )}
      {ready.loaded.issues.length > 0 && (
        <details className="cl-issues">
          <summary>{ready.loaded.issues.length} {isSample ? "packaged" : "stored"} version(s) could not be loaded</summary>
          <ul>
            {ready.loaded.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </details>
      )}
    </aside>
  );

  // ---- Canvas -----------------------------------------------------------------------------------------------

  // A6.1: in an own project nothing is the sample's, whatever the origin entry says.
  const origin = definition ? (ownProject(ready.loaded) ? "device" : ready.loaded.origin.get(key)) : undefined;
  // What a draft changes from the approved version it follows: the packaged sample's own wording, or, for a
  // draft made or edited here, worked out from the two definitions (presentation.ts).
  const changes = definition?.status === "draft" ? (origin === "packaged" ? VERSION_CHANGES[key] : entry?.approved ? { summary: describeChanges(entry.approved, definition, isSample ? "approved" : "finalized") } : undefined) : undefined;
  const approvedVersion = entry?.approved?.version;
  const draftState = definition?.status === "draft" ? (checking === key ? "checking" : !checkCurrent ? "unchecked" : check?.approval ? "pass" : "fail") : null;
  // ---- The toolbar (V3.1, V3.2): one status and one primary action or none, from one function (version-status.ts) ----
  const standing = definition ? standingOf(definition) : null;
  const failCount = definition?.status === "draft" && checkCurrent && check ? check.scenarios.filter((x) => !x.matches).length : 0;
  const draftFacts: DraftFacts | null =
    definition?.status === "draft"
      ? { checking: checking === key, checked: !!check, current: checkCurrent, passed: !!check?.approval, failing: failCount, unresolved: unresolved.length, left: interactionIssues(definition).length > 0 || intentIssues.length > 0 || promotionsUnread }
      : null;
  // A draft's checks, the second clause of its status (decision 27); the connected sentence says it its own way.
  const checksClause = draftFacts ? checksClauseOf(draftFacts) : null;
  // Agents can't use this approved version in this A2UI version, and its approval for it is the only reason.
  const protocolOnly = eligibility?.key === key && eligibility.value.reasons.length > 0 && eligibility.value.reasons.every((r) => r.kind === "protocol");
  const deviceStatus = definition && entry && standing ? versionStatus({ version: factsOf(definition), protocol: a2uiVersion, draft: draftFacts, hasDraft: !!entry.draft, governed, protocolOnly }) : null;
  const statusSentence = deviceStatus?.sentence ?? "";
  /** The status opens where the version's standing is detailed: the Sample's Publish panel, or a project's Approval section (V3.4). */
  const openPublish = () => {
    setTab(publishTab ? "publish" : "checks");
    showInspector();
    if (publishTab) setAnnounce("The Publish panel is open in the inspector.");
    else {
      setAnnounce("The Approval section is open, in the inspector's Checks.");
      setTimeout(() => document.getElementById("cl-approval-section")?.scrollIntoView({ block: "start" }), 60);
    }
  };
  const showFails = () => {
    setTab("checks");
    showInspector();
  };
  /** A6.3a: read the project's block information once more; the existing rules decide again once it can be read. */
  const retryPromotions = () => {
    setPromotionTick((t) => t + 1);
    setAnnounce(promotionState(ready.loaded).known ? "The block information can be read again. Approval and agent use follow the usual rules." : "The block information still can’t be read.");
  };
  /** V4.0 (C3): what is left before approval is said where the status opens, so "Show what's left" opens there. */
  const showLeft = () => {
    openPublish();
    setTimeout(() => document.getElementById("cl-readiness")?.scrollIntoView({ block: "nearest" }), 120);
  };
  const fitTool = (
    <button className="cl-tool" aria-pressed={fitWidth} onClick={() => setFitWidth(!fitWidth)} data-testid="fit-width" title="Fit width">
      <Icon name="fit" />
      <span className="cl-tool__text">Fit width</span>
    </button>
  );
  // Test in Playground: in the toolbar's More on wider screens (V3.3); in the Publish panel on a phone, with the agents' answer.
  const testButton = isSample && !connectedOn && definition && eligibility?.key === key && eligibility.value.eligible && governed && (
    <button className="cl-tool cl-test-pg" onClick={() => void testInPlayground(definition)} data-testid="test-in-playground" title="Run a simulated agent journey on this exact approved version">
      Test<span className="cl-test-pg__rest"> in Playground</span>
    </button>
  );
  /**
   * V4.0 (C3): the toolbar owns Run checks. It is the primary action while the checks are the next step; otherwise,
   * on a governed draft, running them (again) is a secondary tool in More.
   */
  const runChecksTool = (primaryId: string | undefined) =>
    definition?.status === "draft" && governed && checking !== key && primaryId !== "draft-run-checks" ? (
      <button className="cl-tool" onClick={() => void recheckNow()} data-testid="run-checks-again">
        <span className="cl-tool__text">{check ? "Run checks again" : "Run checks"}</span>
      </button>
    ) : null;
  /** What each primary action does here; which one is offered, and its words, come from versionStatus. */
  const primaryRuns: Record<string, () => void> = {
    "draft-resolve": showPromotion,
    "draft-run-checks": () => void recheckNow(),
    "draft-show-fails": showFails,
    "draft-show-left": showLeft,
    "draft-approve": () => openApprove("draft"),
    "primary-restore": () => openLifecycle("restore"),
    "primary-approve-protocol": () => openApprove("protocol"),
    "create-draft": () => void startDraft(),
  };
  /** The one next step for the version on screen, or none: "none" is a real state (decision 69). */
  const devicePrimary: { id: string; label: string; run: () => void; tone?: "quiet" } | null = deviceStatus?.primary ? { ...deviceStatus.primary, run: primaryRuns[deviceStatus.primary.id]! } : null;
  // ---- Connected (D1.1b): the status sentence and the one primary action come from the authority's answers ------
  const compositionName = (id: string) => ready.loaded.library.entry(id)?.versions.at(-1)?.name;
  const cview =
    connectedOn && cstate && definition && entry && governed
      ? viewOf({
          state: cstate,
          def: definition,
          origin: ready.loaded.origin.get(key),
          deviceSha: definition.status === "approved" ? ready.shas.get(key) : undefined,
          protocol: a2uiVersion,
          draftClause: definition.status === "draft" ? (draftState === "pass" ? "checks pass here" : checksClause) : null,
          draftReady: devicePrimary?.id === "draft-approve",
          asksPrivate: declaresPrivate(definition),
          versions: entry.versions.map((v) => v.version),
          names: compositionName,
        })
      : null;
  const connectedTarget = cview && definition ? { id: definition.id, version: definition.version, name: definition.name, sha: cview.sha ?? ready.shas.get(key) ?? "" } : null;
  const connectedPrimary = ((): typeof devicePrimary => {
    const p = cview?.status.primary;
    if (!cview || !p || !connection || !connectedTarget) return null;
    const t = connectedTarget;
    switch (p.kind) {
      // The draft's own steps (run checks, show what fails) stay the device's; approving here is never offered.
      case "device":
        return devicePrimary?.id === "draft-approve" ? null : devicePrimary;
      case "send":
        return { id: "connected-send", label: p.label, run: () => openConnected({ kind: "send" }) };
      case "send-next":
        return { id: "connected-send-next", label: p.label, run: () => openConnected({ kind: "send", next: cview.next }) };
      case "start-next":
        return entry?.draft ? { id: "open-draft", label: `Open draft v${entry.draft.version}`, run: () => openDraft(entry.draft!.version) } : { id: "connected-start-next", label: p.label, run: () => void startDraft() };
      case "run-authority-checks":
        return { id: "connected-run-checks", label: p.label, run: () => void connection.runChecks(t, a2uiVersion).then(notifyConnected) };
      case "approve":
        return { id: "connected-approve", label: p.label, run: () => openConnected({ kind: "approve", protocol: a2uiVersion }) };
      case "check-again":
        return { id: "connected-check-again", label: p.label, run: () => openConnected({ kind: "approve", protocol: a2uiVersion, again: true }) };
      case "copy-approval-request":
        return { id: "connected-copy-approval-request", label: p.label, run: () => void copyApprovalRequest() };
      case "publish":
        return { id: "connected-publish", label: p.label, run: () => openConnected({ kind: "publish", protocol: a2uiVersion }) };
      case "ask":
        return cview.askGroup ? { id: "connected-ask", label: p.label, run: () => void connection.observe(cview.askGroup!, "full", a2uiVersion).then(notifyConnected) } : null;
      case "open-newer":
        return cview.newer !== null ? { id: "connected-open-newer", label: p.label, run: () => persist({ ...prefs, version: cview.newer!, scenario: null, state: null }) } : null;
      case "stop-publishing":
        // The one publication the status sentence names (B1); never the first of several.
        return p.record ? { id: "connected-stop", label: p.label, run: () => openConnected({ kind: "stop", record: p.record! }) } : null;
      case "restore":
        return { id: "connected-restore", label: p.label, run: () => openConnected({ kind: "restore", protocol: a2uiVersion }) };
      case "check-now":
        return { id: "connected-check-now", label: p.label, run: () => void connection.checkNow(t).then(notifyConnected) };
      case "try-again":
        return { id: "connected-try-again", label: p.label, run: () => void connection.refresh() };
      case "reload":
        return { id: "connected-reload", label: p.label, run: () => location.reload() };
    }
  })();
  // Connected, the authority's answer is the status, said through the same function and nothing of this device beside
  // it (D1.1b, N15).
  const shownStatus =
    cview && definition && entry
      ? versionStatus({ version: factsOf(definition), protocol: a2uiVersion, draft: draftFacts, hasDraft: !!entry.draft, governed, protocolOnly, authority: { kind: cview.status.kind, sentence: cview.status.sentence, primary: connectedPrimary } })
      : deviceStatus;
  const primary = cview ? connectedPrimary : devicePrimary;
  const statusKind = shownStatus?.kind;
  const statusText = shownStatus?.sentence ?? "";
  const connectedBusy = !!cview && !!cstate?.busy;
  const toggleButton = (p: Panel) => {
    // The left toggle is named for what it shows now (5.2).
    const name = p === "library" ? (leftView === "structure" ? "Structure" : "Compositions") : "Inspector";
    return (
      <button key={p} ref={(el) => void (toggles.current[p] = el)} className="cl-tool cl-toggle" aria-expanded={open[p]} aria-controls={`cl-${p}`} onClick={() => togglePanel(p)} data-testid={`toggle-${p}`} title={name}>
        <Icon name={p === "library" ? "panel-left" : "panel-right"} />
        <span className="cl-tool__text">{name}</span>
      </button>
    );
  };
  const selectTool = (
    <button
      className="cl-tool"
      aria-pressed={selectMode}
      onClick={() => {
        const next = !selectMode;
        setSelectMode(next);
        if (next) setPickedInSelect(false);
        setAnnounce(next ? "Select is on: click an element on the canvas to inspect it. Press Escape to turn it off." : "Select is off: the canvas can be used again.");
      }}
      disabled={!elements && !selectMode}
      title={elements ? "Select elements on the canvas" : "Nothing on the canvas can be selected right now"}
      data-testid="select-mode"
    >
      <Icon name="select" />
      <span className="cl-tool__text">Select</span>
    </button>
  );
  // J4, V3.5: what can be done to the version on screen, in the version menu after its versions, whatever element is
  // selected. V4.0 (C1, the V1–V3 review): every version action is here, whatever panel is open. A draft's menu
  // discards it. An approved version offers a draft: a new one while there is none, otherwise the one that exists, to
  // open (one draft per composition). Connected, approval and withdrawal of an approved version are the authority's,
  // in the Publish panel; a draft's approval on this device, which the connected toolbar never offers, is here (C3).
  const focusVersionButton = () => setTimeout(() => versionButton.current?.focus(), 0);
  const versionActions: VersionAction[] =
    !definition || !governed || !entry
      ? []
      : definition.status === "draft"
        ? [
            ...(connectedOn && devicePrimary?.id === "draft-approve" ? [{ id: "version-approve", label: `Approve v${definition.version} on this device for A2UI ${a2uiVersion}…`, run: () => openApprove("draft") }] : []),
            { id: "version-discard", label: `Discard draft v${definition.version}…`, run: () => setConfirm("discard") },
          ]
        : [
            ...(entry.draft
              ? [
                  {
                    id: "version-open-draft",
                    label: `Open draft v${entry.draft.version}`,
                    run: () => {
                      openDraft(entry.draft!.version);
                      focusVersionButton();
                    },
                  },
                ]
              : [{ id: "version-create-draft", label: `Create draft from v${definition.version}`, run: () => void startDraft() }]),
            // A6.1 (G1): a project's finalized version offers withdrawal only of an approval this device records, and
            // nothing while its approvals can't be read.
            ...(connectedOn || (!isSample && (approvalsUnread || finalOnly(definition)))
              ? []
              : isWithdrawn(definition)
                ? [{ id: "version-restore", label: `Restore approval of v${definition.version}…`, run: (pressed: Box | null) => openLifecycle("restore", pressed) }]
                : [{ id: "version-withdraw", label: `Withdraw approval of v${definition.version}…`, run: (pressed: Box | null) => openLifecycle("withdraw", pressed) }]),
          ];
  /** The version menu's rows, newest first, each with its standing ("Approved in the sample", "Draft"): W1 notes 3 and 4. */
  const versionRows = entry ? [...entry.versions].reverse().map((v) => ({ version: v.version, standing: shortStanding(v) })) : [];
  /** V4: back to every composition, as the gallery. A view control, beside the panels'. */
  const galleryTool = (
    <button className="cl-tool cl-gallery-tool" onClick={openGallery} aria-label="All compositions" title="All compositions" data-testid="gallery-open">
      <Icon name="gallery" />
    </button>
  );
  const panelGroup = (className: string) => (
    <div className={className} role="group" aria-label="Panels">
      {(["library", "inspector"] as Panel[]).map(toggleButton)}
    </div>
  );
  /**
   * V3: the creative toolbar, one row from 1024 px. Identity (the title and the version menu), state (the one status
   * and the one primary action), then the tools: Select, Undo and Redo while the inspector is closed, More, and the
   * panels. First in reading and Tab order: the version menu, the status and the primary action are the first stops
   * after the application bar (D1.1a, AC14).
   */
  const bar = definition && entry && standing && (
    <div className="cl-vbar" data-testid="version-bar">
      {/* A phone's or tablet's way into the guide, which lives in the Compositions drawer, on a first visit: a line of
          its own at the head of the toolbar, before the version menu (AC15; D1.1a's one accepted extra Tab stop). The
          application bar carries identity and destinations only (V1). */}
      {layout === "narrow" && destination === "library" && guide && (
        <p className="cl-guide-strip" data-testid="first-run-strip">
          <button className="cl-link" onClick={openGuide}>
            New here? Try the guide
          </button>
        </p>
      )}
      <div className="cl-vbar__head">
        {/* V6d (criterion 19): the version bar's title is the page's one h1; the place's name is in the bar only. */}
        <h1 id="cl-canvas-title" className="cl-title" tabIndex={-1} ref={canvasHeading} title={definition.name}>
          {definition.name}
        </h1>
        {/* V3.5: one menu button names the version on screen, lists every version with its standing, and holds what can
            be done to this version. */}
        <VersionMenu name={definition.name} current={definition.version} rows={versionRows} actions={versionActions} choose={(n) => persist({ ...prefs, version: n, state: null })} buttonRef={versionButton} />
      </div>
      {/* The one sentence that states this version's standing; it opens where that standing is detailed (AC27, V3.4). */}
      <button
        ref={statusButton}
        className={`cl-status cl-status--${statusKind}${draftState === "fail" ? " cl-status--fail" : ""}`}
        onClick={openPublish}
        title={publishTab ? "Details in the Publish panel" : "Details in Checks, under Approval"}
        data-testid="version-status"
        data-standing={statusKind}
        data-checks={draftState ?? undefined}
        data-connected={cview ? "true" : undefined}
      >
        <span className="cl-status__dot" aria-hidden="true" />
        <span>{wrappingSentence(statusText)}</span>
      </button>
      {primary && (
        <button className={`cl-tool${primary.tone === "quiet" ? "" : " cl-tool--primary"} cl-vbar__primary`} onClick={primary.run} disabled={connectedBusy && primary.id.startsWith("connected-")} data-primary="true" data-testid={primary.id}>
          {primary.label}
        </button>
      )}
      {layout === "narrow" ? (
        // Both panel buttons end the toolbar, as on wider screens, so the version menu, the status and the primary
        // action are the first Tab stops after the application bar (AC14). V4: the gallery's button is before them.
        <div className="cl-vbar__end">
          {galleryTool}
          {panelGroup("cl-vbar__panels")}
        </div>
      ) : (
        // The toolbar's own tools end the row: More, then the panels. The canvas tools (Select, and Undo and Redo while
        // the inspector is closed) stay on the examples' line, beside the examples they act on (C2, D1.1a review).
        <div className="cl-vbar__end">
          <MoreTools>
            {fitTool}
            {runChecksTool(primary?.id)}
            {testButton}
          </MoreTools>
          {galleryTool}
          {panelGroup("cl-toolbar__panels")}
        </div>
      )}
    </div>
  );
  const toolbar = definition && entry && (
    <div className="cl-toolbar">
      {editable && editStatus && (
        <p className={`cl-toolbar__edit${editStatus.tone === "bad" ? " cl-toolbar__edit--bad" : ""}`} data-testid="tt-status">
          {editStatus.text}
        </p>
      )}
      <div className="cl-toolbar__row cl-toolbar__row--examples">
        <span className="cl-toolbar__label" id="cl-examples-label">
          Example data
        </span>
        <div className="cl-chips-wrap" data-more-start={chipEdges.start || undefined} data-more-end={chipEdges.end || undefined}>
          <div className="cl-chips" role="group" aria-labelledby="cl-examples-label" data-testid="scenario-chips" ref={chipsRef} onScroll={measureChips}>
            {definition.scenarios.map((s) => (
              <button
                key={s.id}
                className={`cl-chip${s.id === scenario?.id ? " cl-chip--on" : ""}`}
                aria-pressed={s.id === scenario?.id}
                onClick={() => persist({ ...prefs, scenario: s.id })}
                // A chip that takes focus is scrolled fully into view, clear of the edge fades.
                onFocus={(e) => e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
                data-testid={`scenario-${s.id}`}
              >
                {scenarioName(s, definition.id)}
                {s.expect === "refused" ? <> <span className="cl-chip__note">· should be refused</span></> : null}
              </button>
            ))}
          </div>
          {/* Wider screens: the edge's chevron pages the examples for a pointer. It is not a separate stop for the
              keyboard, which reaches every example with Tab, nor for assistive technology, which lists them all. */}
          {layout !== "narrow" && chipEdges.start && (
            <span className="cl-chips-more cl-chips-more--start" aria-hidden="true" onClick={() => pageChips(-1)} data-testid="chips-more-start">
              ‹
            </span>
          )}
          {layout !== "narrow" && chipEdges.end && (
            <span className="cl-chips-more cl-chips-more--end" aria-hidden="true" onClick={() => pageChips(1)} data-testid="chips-more-end">
              ›
            </span>
          )}
        </div>
        {layout === "narrow" && selectTool}
      </div>
      {/* The canvas tools (R12): what this example shows, the A2UI version it is previewed in, and the view controls. */}
      <div className="cl-toolbar__row cl-toolbar__row--tools">
        {/* This example's outcome on the canvas: never the version's standing, which the status sentence says. */}
        <span className={`cl-pill cl-pill--${outcome.tone}`} data-testid="check-pill" data-state={outcome.state}>
          <span aria-hidden="true" className="cl-pill__icon">
            {outcome.icon}
          </span>{" "}
          <span className="cl-pill__text">
            {outcome.pill}
            {showing ? " · updating…" : ""}
          </span>
        </span>
        <div className="cl-toolbar__view">
          {/* Item 9: the A2UI version is a preview control; approval names its own A2UI version. It sits beside the
              example's outcome at every width (V3.3: on the examples' line, never hidden in More). */}
          {protocolControl(
            layout === "narrow" ? (
              "A2UI"
            ) : (
              <>
                <span className="cl-preview-protocol__verb">Preview </span>A2UI
              </>
            ),
          )}
          {/* Undo and redo stay beside the canvas while the inspector is closed; with it open they move to its head,
              as on a phone, so the examples and the canvas tools keep one row at 1280 px (decision 26). */}
          {layout !== "narrow" && !open.inspector && historyControls}
          {layout !== "narrow" && selectTool}
        </div>
      </div>
      {!governed && (
        <p className="cl-note cl-note--warn" role="status">
          Try-out, this session only: a stricter rule needs four options in a review. Nothing is saved, and the {binding.label} rules are unchanged.
        </p>
      )}
    </div>
  );

  const canvas = (
    <section className="cl-canvas" aria-labelledby="cl-canvas-title">
      {!definition || !entry ? (
        !isSample && ready.loaded.library.entries.length === 0 ? (
          <>
            {/* A6.3a corrections (F-4): what a discard that left no composition at all had to say is said here too. */}
            {notice && (
              <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
                {notice.text}
              </p>
            )}
            <Empty title="No compositions yet">Make one with New composition, in the Compositions list.</Empty>
            {!open.library && (
              <button ref={emptyOpen} className="st-btn cl-empty-open" aria-controls="cl-library" aria-expanded={false} onClick={() => togglePanel("library")} data-testid="empty-open-list">
                Show the Compositions list
              </button>
            )}
          </>
        ) : (
          // V4: with nothing selected (the one shown was discarded or removed), the way back to every composition.
          <>
            {/* A6.3a: what a discard that left nothing selected had to say (a record it kept, a write that failed) is said here. */}
            {notice && (
              <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
                {notice.text}
              </p>
            )}
            <Empty title="Nothing selected">Choose a composition from the list, or see them all.</Empty>
            <button className="st-btn cl-empty-open" onClick={openGallery} data-testid="gallery-open">
              All compositions
            </button>
          </>
        )
      ) : (
        <>
          {toolbar}
          {/* V2: the stage, which the artboard sits on. Its line above the artboard is the select note's place (5.3):
              it says what Select does, then names what is selected, and is never drawn over the design. At rest
              there is no line, so the artboard starts where it did. While Select is on, the line keeps the
              instructions' height whichever it shows, so picking an element moves nothing under the pointer. */}
          <div ref={setStage} className={`cl-board${fitWidth ? " cl-board--fit" : ""}`} data-testid="stage">
          {((selectMode && elements) || selectionLabel) && (
            <div className="cl-board__meta" data-testid="stage-line">
              {selectMode && elements && (
                <p className="cl-board__line" role="status" data-testid="select-note" data-shown={!(pickedInSelect && selectionLabel)} aria-hidden={pickedInSelect && selectionLabel ? true : undefined}>
                  <span className="cl-board__key">Select is on:</span> click an element to inspect it. Buttons and fields do nothing until you turn Select off (Escape).
                </p>
              )}
              {selectionLabel && (
                <p
                  className="cl-board__line"
                  data-testid="selection-label"
                  data-shown={!(selectMode && elements && !pickedInSelect)}
                  aria-hidden={selectMode && elements && !pickedInSelect ? true : undefined}
                >
                  <span className="cl-board__key">Selected</span> {selectionLabel}
                  {selectMode && elements && <span className="cl-board__key"> · Escape turns Select off</span>}
                </p>
              )}
            </div>
          )}
          <CanvasBody
            reference={binding.referenceId}
            shown={shown}
            definition={definition}
            scenario={scenario}
            requestedState={prefs.state ?? undefined}
            outcome={outcome}
            onAction={onAction}
            catalog={governor.catalog(a2uiVersion)}
            a2uiVersion={a2uiVersion}
            recheck={recheckNow}
            failing={failing}
            nameOf={nameOf}
            ruleText={ruleText}
            onCanvasClick={onCanvasClick}
            fitWidth={fitWidth}
            clearState={() => persist({ ...prefs, state: null })}
            editExample={definition.status === "draft" && governed && scenario ? () => editExample(scenario.id) : undefined}
            previewing={previewing && preview}
            restoredElsewhere={ready.restoredElsewhere.has(key) ? () => void restoreNow() : undefined}
            openRestore={(pressed) => {
              setLifecycle("restore");
              setLifecyclePressed(pressed);
              setTab(publishTab ? "publish" : "checks");
              showInspector();
            }}
            selection={{ ids: selectedIds, primary: pickedId, selectMode: selectMode && !!elements, onPick: pickOnCanvas, label: "Click an element to select it" }}
          />
          {lastAction && (
            // R4: pinned to the bottom of the visible canvas, so the feedback is seen where the button was pressed.
            <div className="cl-action" role="status" data-testid="action-note">
              <p>
                {lastAction.shown ? (
                  <ShownNoteText press={lastAction.shown} />
                ) : lastAction.name === null ? (
                  <>
                    <strong>Preview only.</strong> {lastAction.label ? <>&ldquo;{lastAction.label}&rdquo;</> : "That button"} sends nothing.
                  </>
                ) : (
                  <>
                    <strong>Preview only, not run.</strong> {lastAction.label ? <>&ldquo;{lastAction.label}&rdquo;</> : sentence(humanize(lastAction.name))} would send{" "}
                    {Object.keys(lastAction.context).length ? Object.entries(lastAction.context).map(([k, v]) => plainValue(k, v)).join(", ") : "nothing else"}.
                    {lastAction.consequential ? " In a running flow, this runs only once, and only from this confirmation." : ""}
                    {lastAction.envelope ? <span data-testid="action-note-envelope"> As an A2UI {lastAction.envelope} action message.</span> : null}
                  </>
                )}
              </p>
              <button className="cl-tool" onClick={() => setLastAction(null)} aria-label={lastAction.shown ? "Dismiss the note" : "Dismiss the action preview"}>
                Dismiss
              </button>
            </div>
          )}
          </div>
        </>
      )}
    </section>
  );

  // ---- Inspector --------------------------------------------------------------------------------------------

  // V3.4: a project has no Approval tab; its approval is a section of Checks. The Sample keeps Publish.
  const tabs: Tab[] = [...(definition?.status === "draft" ? (["design", "examples", "checks"] as Tab[]) : (["design", "checks"] as Tab[])), ...(publishTab ? (["publish"] as Tab[]) : [])];
  const activeTab: Tab = tabs.includes(tab) ? tab : "design";
  const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const at = tabs.indexOf(activeTab);
    const next: Tab = e.key === "Home" ? tabs[0]! : e.key === "End" ? tabs[tabs.length - 1]! : tabs[(at + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]!;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  /** Open the inspector at an example, to edit it (from a failing check or a refusal on the canvas). */
  const editExample = (id: string) => {
    persist({ ...prefs, scenario: id, state: null, panel: "inspector" });
    setTab("examples");
    showInspector();
  };
  const ruleLabel = (rule: string) => (rule === "data" ? "Invalid data (the data checks)" : rule === "state" ? "The chosen state does not fit (the state guard)" : (RULE_LEADS[rule] ? `${sentence(humanize(rule))}: ${RULE_LEADS[rule]}` : sentence(humanize(rule))));
  const draftResults = definition?.status === "draft" && checkCurrent && check ? new Map(check.scenarios.map((x) => [x.id, x])) : null;

  /**
   * A version's approvals, each A2UI version under where it was given: "Approved in the sample for A2UI 0.9.1 · on
   * this device for A2UI 1.0". A sample approval and a person's approval on this device are never folded into one.
   */
  /** Where a version is approved, per A2UI version; `privateNote` adds that it asks for a private value. */
  const approvalsOf = (v: CompositionDefinition, privateNote = true): string => {
    if (connectedOn) return shortStanding(v);
    // A6.1 (G1): a project's finalized version with no approval here, or whose approvals can't be read, says so: its
    // status says only that its content is final.
    if (v.status === "approved" && (finalOnly(v) || approvalsUnread)) {
      const first = standingOf(v).first;
      return privateNote && asksPrivate(v) ? `${first} · asks for a private value` : first;
    }
    if (v.status !== "approved" || isWithdrawn(v)) return standingOf(v).short;
    const lines = protocolsOf(v) as A2uiProtocol[];
    const sample = lines.filter((line) => approvalSource(v, line) === "sample");
    const device = lines.filter((line) => approvalSource(v, line) === "device");
    const parts: string[] = [];
    if (sample.length) parts.push(`Approved in the sample for A2UI ${sample.join(" and ")}`);
    if (device.length) parts.push(`${sample.length ? "on this device" : "Approved on this device"} for A2UI ${device.join(" and ")}`);
    if (!parts.length) parts.push(originOf(v) === "device" ? "Approved on this device" : "Approved in the sample");
    if (privateNote && asksPrivate(v)) parts.push("asks for a private value");
    return parts.join(" · ");
  };
  // Every version of this composition, each with its standing (D1.1a): never "a person approved" for a sample version.
  const versionsList = entry && definition && (
    <ul className="cl-versions" data-testid="versions">
      {[...entry.versions].reverse().map((v) => (
        <li key={v.version} className={v.version === definition.version ? "cl-versions__on" : undefined}>
          <span className={badgeClass(v)}>v{v.version}</span> {approvalsOf(v)}
          {v.version === definition.version ? " (shown)" : ""}
        </li>
      ))}
    </ul>
  );

  /**
   * V4.0 (C3): what must still be done before a governed draft can be approved, which only the Inspector's authoring
   * foot used to say, with the one fix it offered. It is where the status opens, and "Show what's left" scrolls to it.
   */
  const blocking = definition?.status === "draft" ? interactionIssues(definition) : [];
  const fixBlocking = () => {
    const first = blocking[0];
    if (first && definition) void applyEdit((d) => applyInputChange(d, first.fix)).then((problem) => setAnnounce(problem ? `Not applied: ${problem}` : `${first.fixLabel}: done. Run the checks again.`));
  };
  const readiness = definition?.status === "draft" && governed && (unresolved.length > 0 || intentIssues.length > 0 || blocking.length > 0 || promotionsUnread) && (
    <div className="cl-readiness" id="cl-readiness" data-testid="draft-readiness">
      <p className="cl-readiness__lead">Before it can be approved</p>
      <ul className="cl-plain">
        {promotionsUnread && (
          <li data-testid="promotion-unreadable">
            {isSample ? "The Sample’s" : "This project’s"} block information can’t be read, so Composer can’t tell whether this draft has anything from a block to resolve.
          </li>
        )}
        {unresolved.length > 0 && (
          <li data-testid="promotion-blocked">
            {unresolved.length === 1 ? "1 thing" : `${unresolved.length} things`} from the block to resolve.{" "}
            <button className="cl-link" onClick={showPromotion} data-testid="promotion-review">
              Review them
            </button>
          </li>
        )}
        {intentIssues.length > 0 && <li data-testid="intent-blocked">{sentence(intentIssues[0]!)}.</li>}
        {blocking.length > 0 && (
          <li data-testid="approval-blocked">
            {blocking[0]!.text}{" "}
            <button className="cl-link" onClick={fixBlocking} data-testid="mask-fix">
              {blocking[0]!.fixLabel ?? "Mask the field"}
            </button>
          </li>
        )}
      </ul>
    </div>
  );
  // A draft's own facts on this device (its checks, what changed): the same words, connected or not.
  const draftDetails = definition && (
    <>
      {definition.status === "draft" && draftState !== "pass" && (
        <p className="cl-dim" data-testid="draft-check-state">
          {draftState === "checking"
            ? "Its checks are running."
            : draftState === "fail"
              ? // V4.0 (C2): in a project this sits in Checks, under the examples it means; only the Publish panel points there.
                publishTab
                ? "Its latest checks fail: open Checks to see which examples, and why."
                : "Its latest checks fail: the examples above say which, and why."
              : cview ? "It is not checked as it is now. Run the checks before it can be sent." : "It is not checked as it is now. Run the checks before it can be approved."}
        </p>
      )}
      {readiness}
      {changes && (
        <div data-testid="draft-note">
          <p className="cl-draft__lead">What changed from v{approvedVersion}</p>
          {changes.summary.length === 0 ? (
            <p className="cl-text">Nothing yet: it is the same as v{approvedVersion}.</p>
          ) : (
            <ul className="cl-plain" data-testid="draft-changes">
              {changes.summary.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
  const openDraftButton = definition && definition.status === "approved" && governed && entry?.draft && (
    <button className="cl-tool" onClick={() => openDraft(entry.draft!.version)} data-testid="open-draft">
      Open draft v{entry.draft.version}
    </button>
  );

  /**
   * D1.1a, item 3: what details a version's standing, in device-only mode. It says what cannot happen here, and why; it
   * offers no publication control and never simulates one. The Sample's Publish panel; in a project, the Approval
   * section of Checks (V3.4), every statement and action unchanged.
   */
  const approvalSections = definition && (
            <>
            <Section title="This version">
              <p className="cl-text" data-testid="publish-this-version">
                {definition.status === "draft"
                  ? `v${definition.version} is a draft ${originOf(definition) === "device" ? "on this device" : "in the sample"}${approvedVersion !== undefined ? `, newer than v${approvedVersion}` : ""}. Passing checks does not approve it.${entry?.approved ? ` ${staysApproved(entry.approved)}.` : ""}`
                  : approvalsUnread
                    ? `v${definition.version} is finalized: it can’t change, and a further change needs a new draft. Whether it is approved on this device can’t be told: this device’s approvals can’t be read.`
                    : isWithdrawn(definition)
                    ? `v${definition.version}'s approval is withdrawn on this device. v${definition.version} is unchanged, and nothing may use it, in any A2UI version, until its approval is restored.`
                    : finalOnly(definition)
                    ? `v${definition.version} is finalized: it can’t change, and a further change needs a new draft. It is not approved on this device.`
                    : originOf(definition) === "device"
                      ? `v${definition.version} was approved on this device. It can’t change; a further change needs a new draft.`
                      : `v${definition.version} came with the sample, approved in the sample. It can’t change; a further change needs a new draft.`}
              </p>
              {draftDetails}
              {versionsList}
              {openDraftButton}
              {definition.status === "approved" && governed && (isSample || (!approvalsUnread && !finalOnly(definition))) && (
                <ApprovalLifecycle
                  version={definition.version}
                  withdrawn={isWithdrawn(definition)}
                  origin={originOf(definition)}
                  open={lifecycle}
                  setOpen={(o) => {
                    setLifecycle(o);
                    setLifecyclePressed(null);
                  }}
                  pressed={lifecyclePressed}
                  busy={lifecycleBusy}
                  withdraw={withdrawNow}
                  restore={restoreNow}
                />
              )}
            </Section>
            <Section title="Approval">
              <p className="cl-dim" data-testid="approval-scope">
                {isSample
                  ? <>Approval here is on this device only. It lets the Playground use a version; it is not an authority&rsquo;s approval.</>
                  : // V3 (decision 12): where the project is kept is the bar's marker's to say ("This device only"), once
                    // per screen (V2.4); now that this line shares Checks with the rest of the workspace it does not repeat it.
                    <>Approval here is on this device only: a person&rsquo;s decision for this project. It is not an authority&rsquo;s approval.</>}
              </p>
              <dl className="cl-kv cl-approvals cl-approvals--lines" data-testid="approval-by-version">
                {(["0.9.1", "1.0"] as A2uiProtocol[]).map((line) => {
                  const source = approvalSource(definition, line);
                  return (
                    <div key={line} data-a2ui={line} data-approval={definition.status !== "approved" ? "draft" : approvalsUnread ? "unknown" : isWithdrawn(definition) ? "withdrawn" : (source ?? "none")}>
                      <dt>A2UI {line}</dt>
                      <dd>{definition.status !== "approved" ? "Not approved: a draft" : approvalsUnread ? "Can’t be read on this device" : isWithdrawn(definition) ? "Withdrawn on this device" : source === "sample" ? "Approved in the sample" : source === "device" ? "Approved on this device" : "Not approved"}</dd>
                    </div>
                  );
                })}
              </dl>
              {authorityRef.current?.blockAll && (
                <p className="cl-notice cl-notice--warn" data-testid="authority-unreadable">
                  Approvals on this device cannot be used: {authorityRef.current.reason}. Nothing is eligible for agents and nothing can be restored until it can be read.
                </p>
              )}
              {!isSample && !approvalsUnread && eligibility?.key === key && eligibility.value.reasons.some((r) => r.kind === "protocol") && definition.status === "approved" && (
                <div className="cl-protocol-approval" data-testid="protocol-approval">
                  <p className="cl-dim">
                    Each A2UI version is approved separately.{" "}
                    {protocolsOf(definition).length ? `v${definition.version} is ${approvalsOf(definition, false).replace(/^A/, "a").replace(" · ", " and ")}; that approval does not carry over.` : `v${definition.version} has no approval for any A2UI version on this device.`}
                  </p>
                  <button className="cl-tool" onClick={() => openApprove("protocol")} disabled={eligibility.value.reasons.some((r) => r.kind !== "protocol")} data-testid="approve-protocol">
                    Approve v{definition.version} for A2UI {a2uiVersion}…
                  </button>
                </div>
              )}
              {/* A5: a project's own line for simulated agents on this device, with the distinctions said apart (PROJECT-AGENTS
                  3.4): checks, approval here, use by simulated agents here, suitability for a task, publication and execution. */}
              {!isSample && eligibility?.key === key && (
                <div className={`cl-eligibility${eligibility.value.eligible ? " cl-eligibility--ok" : ""}`} data-testid="agent-eligibility" data-eligible={eligibility.value.eligible}>
                  <p className="cl-eligibility__headline">
                    <strong>Simulated agents on this device:</strong> {eligibility.value.headline}
                  </p>
                  {eligibility.value.reasons.length > 0 && (
                    <ul className="cl-plain" data-testid="agent-eligibility-reasons">
                      {eligibility.value.reasons.map((r) => (
                        <li key={r.kind + r.text} data-kind={r.kind}>
                          {r.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {definition.inputs.some((i) => i.sensitive) && (
                    <p className="cl-dim" data-testid="agent-eligibility-private">
                      {eligibility.value.eligible
                        ? "It asks for a private value. Simulated agents on this device may use it here; an authority never offers agents a screen that asks for one."
                        : "A version that doesn’t ask for a private value can be offered to agents."}
                    </p>
                  )}
                  <dl className="cl-kv cl-distinctions" data-testid="agent-distinctions">
                    <div data-fact="checks">
                      <dt>Checks</dt>
                      <dd>{check?.approval && checkCurrent ? "Pass under the current rules: evidence, not an approval" : "Don’t pass under the current rules yet"}</dd>
                    </div>
                    <div data-fact="approval">
                      <dt>Approved on this device</dt>
                      <dd>
                        {definition.status !== "approved"
                          ? "No: it is a draft"
                          : approvalsUnread
                            ? "Can’t be told: this device’s approvals can’t be read"
                            : isWithdrawn(definition)
                            ? "Withdrawn"
                            : approvalSource(definition, a2uiVersion)
                              ? `Yes, for A2UI ${a2uiVersion}: a person’s decision in this browser`
                              : `Not for A2UI ${a2uiVersion}`}
                      </dd>
                    </div>
                    <div data-fact="eligibility">
                      <dt>Simulated agents here</dt>
                      <dd>{eligibility.value.eligible ? "Can use this exact version" : "Can’t use it yet"}</dd>
                    </div>
                    <div data-fact="suitability">
                      <dt>Suits every agent task</dt>
                      <dd>Not established: checks and approval don’t show that a screen fits every task</dd>
                    </div>
                    <div data-fact="publication">
                      <dt>Published</dt>
                      <dd>No: nothing in a project is published, and no agent outside this page can find it</dd>
                    </div>
                    <div data-fact="execution">
                      <dt>Run by an agent</dt>
                      <dd>Never here: trying it shows what would be sent, and nothing runs</dd>
                    </div>
                  </dl>
                  <button className="cl-link" onClick={openAgents} data-testid="agent-eligibility-agents">
                    {eligibility.value.eligible ? "Try it in Agents" : "See it in Agents"}
                  </button>
                </div>
              )}
              {isSample && eligibility?.key === key && (
                <div className={`cl-eligibility${eligibility.value.eligible ? " cl-eligibility--ok" : ""}`} data-testid="agent-eligibility" data-eligible={eligibility.value.eligible}>
                  <p className="cl-eligibility__headline">
                    <strong>Simulated agents on this device:</strong> {eligibility.value.headline}
                  </p>
                  {layout === "narrow" && testButton}
                  {eligibility.value.reasons.length > 0 && (
                    <ul className="cl-plain" data-testid="agent-eligibility-reasons">
                      {eligibility.value.reasons.map((r) => (
                        <li key={r.kind + r.text} data-kind={r.kind}>
                          {r.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {eligibility.value.reasons.some((r) => r.kind === "protocol") && definition.status === "approved" && (
                    <div className="cl-protocol-approval" data-testid="protocol-approval">
                      <p className="cl-dim">
                        Each A2UI version is approved separately.{" "}
                        {protocolsOf(definition).length ? `v${definition.version} is ${approvalsOf(definition, false).replace(/^A/, "a").replace(" · ", " and ")}; that approval does not carry over.` : `v${definition.version} has no approval for any A2UI version on this device.`}
                      </p>
                      <button
                        className="cl-tool"
                        onClick={() => openApprove("protocol")}
                        disabled={eligibility.value.reasons.some((r) => r.kind !== "protocol")}
                        aria-describedby={eligibility.value.reasons.some((r) => r.kind !== "protocol") ? "cl-protocol-approval-why" : undefined}
                        data-testid="approve-protocol"
                      >
                        Approve v{definition.version} for A2UI {a2uiVersion}…
                      </button>
                      {eligibility.value.reasons.some((r) => r.kind !== "protocol") && (
                        <p className="cl-dim" id="cl-protocol-approval-why">
                          Resolve the other reasons above first.
                        </p>
                      )}
                    </div>
                  )}
                  {eligibility.value.reasons.some((r) => r.kind === "safety") && definition.status === "approved" && (
                    <p className="cl-dim" data-testid="agent-eligibility-safety">v{definition.version} is unchanged and can still be previewed here.</p>
                  )}
                  {/* R22: each rule is said with its source. On this device a private field that shows nothing typed
                      may reach simulated agents (decision 53); an authority never offers agents a screen that asks
                      for a private value, masked or not. Never "hide the field" as the way to agents. */}
                  {definition.inputs.some((i) => i.sensitive) && (
                    <p className="cl-dim" data-testid="agent-eligibility-private">
                      {eligibility.value.eligible
                        ? "It asks for a private value. Simulated agents on this device may use it here; an authority never offers agents a screen that asks for one."
                        : "A version that doesn’t ask for a private value can be offered to agents."}
                    </p>
                  )}
                  <details className="cl-tech" data-testid="agent-eligibility-technical">
                    <summary>Technical details</summary>
                    <dl className="cl-kv">
                      <div>
                        <dt>Definition</dt>
                        <dd>{eligibility.value.technical.compositionSha256.slice(0, 12)}</dd>
                      </div>
                      <div>
                        <dt>Authorization record</dt>
                        <dd>generation {eligibility.value.technical.authorityGeneration}</dd>
                      </div>
                      <div>
                        <dt>This tab's approval</dt>
                        <dd>{eligibility.value.technical.approvalGeneration === null ? "none" : `from generation ${eligibility.value.technical.approvalGeneration}`}</dd>
                      </div>
                      <div>
                        <dt>A2UI version</dt>
                        <dd>{eligibility.value.technical.messageVersion}</dd>
                      </div>
                      <div>
                        {/* D1.1a: whose approval it is, never "a person's" for one that came with the sample. */}
                        <dt>Approval for A2UI {eligibility.value.technical.messageVersion}</dt>
                        <dd data-testid="protocol-approval-id">
                          {eligibility.value.technical.protocolApproval ?? "none"}
                          {eligibility.value.protocol?.approved ? (eligibility.value.protocol.source === "packaged" ? " · approved in the sample" : " · approved on this device") : null}
                        </dd>
                      </div>
                      {eligibility.value.technical.withdrawalGeneration !== null && (
                        <div>
                          <dt>Withdrawn at</dt>
                          <dd>generation {eligibility.value.technical.withdrawalGeneration}</dd>
                        </div>
                      )}
                    </dl>
                  </details>
                </div>
              )}
              {(() => {
                // Commitments kept on this device for this version (R3): queried and settled by key, never sent again.
                const kept = keptCommitments(deviceStore() as ListableStore | null).filter((c) => c.composition === definition.id && c.version === definition.version);
                if (kept.length === 0) return null;
                return (
                  <div className="cl-eligibility" data-testid="pending-commitments">
                    <p className="cl-eligibility__headline">
                      <strong>Outcomes on this device:</strong> {kept.filter((c) => c.status === "pending" || c.status === "unknown").length} still open
                    </p>
                    <ul className="cl-plain">
                      {kept.map((c) => (
                        <li key={c.key} data-status={c.status} data-before-withdrawal={acceptedBeforeWithdrawal(c, ready.authority)}>
                          {sentence(humanize(c.action))}: {c.status === "pending" ? "outcome not known yet" : c.status === "unknown" ? "outcome unknown; ask by its key, never send again" : c.status}
                          {acceptedBeforeWithdrawal(c, ready.authority) ? " · accepted before the approval was withdrawn" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </Section>
            {!isSample ? (
              <Section title="Where this approval goes">
                <p className="cl-text" data-testid="project-approval-note">
                  Nowhere. Approving here records a person&rsquo;s decision in this browser, for this project. Nothing sends it to a server or an agent, and a saved copy of the project includes its compositions without their approvals.
                </p>
              </Section>
            ) : (
            <Section title="Publishing and agents">
              <p className="cl-text" data-testid="publication-note">
                <strong>Not published.</strong> Publishing needs a connected authority: the server that approves and publishes versions for agents. This workspace isn&rsquo;t connected to one. Nothing here is published, and no agent outside this page can find or use a version.
              </p>
              <p className="cl-dim">Approving a version on this device does not publish it, and neither does a version approved in the sample.</p>
              {definition.actions.some((a) => a.consequential) && (
                <p className="cl-dim" data-testid="confirmation-rule">
                  This screen commits something. A connected authority lets agents run it only from a confirmation step that engineering has reviewed, outside Composer. Composer can&rsquo;t show whether this one has been, and approval here doesn&rsquo;t cover it.
                </p>
              )}
              <details className="cl-tech" data-testid="how-versions-reach-agents">
                <summary>How a version reaches agents</summary>
                <ol className="cl-plain cl-steps">
                  <li>A draft&rsquo;s checks pass.</li>
                  <li>A person approves it for an A2UI version.</li>
                  <li>It is published to an agent group.</li>
                </ol>
                <p className="cl-dim">On a connected authority, all three happen there. On this device a version goes as far as approval, for the Playground.</p>
              </details>
            </Section>
            )}
            </>
  );

  const inspector = (
    <aside
      id="cl-inspector"
      className={`cl-panel cl-panel--inspector${open.inspector ? " cl-panel--open" : ""}`}
      {...drawerProps("inspector")}
      hidden={!open.inspector}
      tabIndex={-1}
      ref={(el) => void (panels.current.inspector = el)}
      data-testid="inspector"
      data-toast-avoid=""
    >
      <div className="cl-panel__head">
        <h2 className="cl-h" id="cl-inspector-title">
          Inspector
        </h2>
        {open.inspector && historyControls}
        {/* J2: from 1280 px a designer may keep Structure open beside the inspector, in compact widths. */}
        {layout === "medium" && pairable && (
          <button
            className="cl-tool cl-pairing"
            aria-pressed={pairChosen}
            onClick={() => {
              const next = !pairChosen;
              setPairChosen(next);
              setOpen(next ? { library: true, inspector: true } : { library: false, inspector: open.inspector });
              setAnnounce(next ? "Structure and the inspector stay open together, in compact widths." : "One side panel at a time.");
            }}
            data-testid="panels-both"
            title={pairChosen ? "Show one panel at a time" : "Keep the left panel open beside the inspector"}
          >
            <Icon name="panels-both" />
            <span>Side by side</span>
          </button>
        )}
        {layout === "narrow" && (
          <button className="cl-tool" onClick={() => closeDrawer("inspector")}>
            Close
          </button>
        )}
      </div>
      {definition && (
        <>
          <p className="cl-crumbs" aria-label="Inspecting">
            {definition.name} · v{definition.version}
          </p>
          <div className="cl-tabs" role="tablist" aria-label="Inspector views">
            {tabs.map((t) => (
              <button
                key={t}
                role="tab"
                id={`cl-tab-${t}`}
                aria-selected={activeTab === t}
                aria-controls={`cl-tabpanel-${t}`}
                tabIndex={activeTab === t ? 0 : -1}
                className={`cl-tab${activeTab === t ? " cl-tab--on" : ""}`}
                onClick={() => setTab(t)}
                onKeyDown={onTabKey}
                ref={(el) => void (tabRefs.current[t] = el)}
                data-testid={`tab-${t}`}
              >
                {t === "design" ? (definition.status === "draft" ? "Details" : "Design") : t === "examples" ? "Examples" : t === "checks" ? "Checks" : isSample ? "Publish" : "Approval"}
                {t === "checks" && check && checkCurrent && !check.approval ? <span className="cl-tab__flag"> · fails</span> : null}
              </button>
            ))}
          </div>

          {notice && (
            <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
              {notice.text}
            </p>
          )}
          <div role="tabpanel" id="cl-tabpanel-design" aria-labelledby="cl-tab-design" hidden={activeTab !== "design"} data-testid="tabpanel-design">
            {selectedTrail ? (
              <ElementInspector
                key={`${key}-${selectedTrail.at(-1)!.key}`}
                definition={definition}
                finalWord={isSample ? "approved" : "finalized"}
                editable={definition.status === "draft" && governed}
                trail={selectedTrail}
                statesWith={statesOfSelected}
                shownState={shownState}
                onCanvas={elements ? selectedIds.length : instance ? null : 0}
                item={itemContext}
                edit={(e) => applyTracked(e, "Change to what it does")}
                select={(k) => selectElement(k)}
                stateLabel={stateName}
                componentIds={selectedIds}
                contract={contract}
                content={contentApi}
                contentStates={selection && editState ? statesShowing(definition, editState, selection.key) : []}
                suggestId={uniqueId(definition, selectedTrail.at(-1)!.component ?? "element")}
              />
            ) : (
            <>
            {promotion && (
              <div id="cl-promotion-section" data-testid="promotion-section">
                <Section title="From a block">
                  <PromotionDetails definition={definition} promotion={promotion} block={promotionBlock} editable={editable} ops={promotionOps} status={promoStatus} finalWord={isSample ? "approved" : "finalized"} />
                </Section>
              </div>
            )}
            {conversion && (
              <div id="cl-conversion-section" data-testid="conversion-section">
                <Section title="From a screen">
                  <ConversionDetails record={conversion} definition={definition} governor={governor} reference={binding.referenceId} examples={accepted?.examples} />
                </Section>
              </div>
            )}
            {definition.status === "draft" ? (
              <>
                <DetailsEditor key={key} definition={definition} edit={applyEdit} />
                <ParametersEditor key={`${key}-p`} definition={definition} edit={applyEdit} />
              </>
            ) : (
              <Section title="What it is">
                <p className="cl-text">{definition.summary}</p>
              </Section>
            )}
            {definition.status === "draft" && (
              <p className="cl-dim cl-structure-note" data-testid="structure-note">To change, add, move or remove an element, or what a person types into it or what pressing it sends, select it on the canvas (Select) or in Structure.</p>
            )}
            {definition.status === "draft" ? (
              <div id="cl-data-fields-section">
                <Section title="Data fields">
                  <DataFieldsEditor key={`${key}-data`} definition={definition} edit={runData} select={(k) => selectElement(k)} onUnfinished={setUnfinishedField} />
                </Section>
              </div>
            ) : (
              <Section title="Data it needs">
                <ul className="cl-plain">
                  {[...definition.parameters, ...definition.data].map((p) => (
                    <li key={String(p.name)}>
                      <strong>{sentence(humanize(String(p.name)))}</strong>: {typeLabel(p as Json)}
                      {(p as Json).required ? "" : ", optional"}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Section title="States">
              <div id="cl-states-section" />
              <StatesEditor
                definition={definition}
                contract={contract}
                palette={binding.referenceId}
                editable={editable}
                edit={applyEdit}
                selected={listedState}
                select={(id) => setStructureState(id)}
                preview={(id) => {
                  setStructureState(id);
                  persist({ ...prefs, state: id });
                }}
              />
            </Section>
            <Section title="What actions do">
              <ActionFlow definition={definition} editable={editable} edit={applyEdit} inspect={(name) => selectElement(`#${definition.actions.find((a) => a.name === name)!.node}`)} />
            </Section>
            {definition.inputs.length > 0 && (
              <Section title="What a person can type">
                <ul className="cl-plain">
                  {definition.inputs.map((i) => (
                    <li key={i.name}>
                      <button className="cl-link" onClick={() => selectElement(`#${i.node}`)} data-testid={`inspect-input-${i.name}`}>
                        <strong>{sentence(humanize(i.name))}</strong>
                      </button>
                      {i.required ? "" : ", optional"}
                      {i.sensitive ? ". Private: used once for its action, never kept or shown" : ""}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
                      </>
            )}
</div>

          {publishTab && (
          <div role="tabpanel" id="cl-tabpanel-publish" aria-labelledby="cl-tab-publish" hidden={activeTab !== "publish"} data-testid="tabpanel-publish">
            {/* D1.1b: connected to the local test authority, this panel draws only from the authority's answers. */}
            {cview && connection && cstate ? (
              <ConnectedPanel
                conn={connection}
                state={cstate}
                def={definition}
                name={definition.name}
                place={cview.place}
                protocol={a2uiVersion}
                asksPrivate={declaresPrivate(definition)}
                deviceSha={connectedTarget?.sha || undefined}
                draftDetails={draftDetails}
                versionsList={
                  <>
                    {versionsList}
                    {openDraftButton}
                  </>
                }
                names={compositionName}
                open={openConnected}
                notify={notifyConnected}
                onOpenVersion={(v) => persist({ ...prefs, version: v, scenario: null, state: null })}
                onAgents={(group, key) => {
                  chooseAgents(group, key);
                  setDestination("agents");
                }}
              />
            ) : (
              approvalSections
            )}
          </div>
          )}

          {definition.status === "draft" && (
            <div role="tabpanel" id="cl-tabpanel-examples" aria-labelledby="cl-tab-examples" hidden={activeTab !== "examples"} data-testid="tabpanel-examples">
              <ExamplesEditor
                key={key}
                definition={definition}
                edit={applyEdit}
                selected={scenario}
                select={(id) => persist({ ...prefs, scenario: id, state: null })}
                contract={ready.governors.get("none")!.contract}
                ruleLabel={ruleLabel}
                nameOf={(s) => scenarioName(s, definition.id)}
                refusingRule={shown && !shown.ok ? (((shown.refusal as Json).failures?.[0]?.rule as string | undefined) ?? ((shown.refusal as Json).stage === "data" ? "data" : undefined)) : undefined}
                results={draftResults}
              />
            </div>
          )}

          <div role="tabpanel" id="cl-tabpanel-checks" aria-labelledby="cl-tab-checks" hidden={activeTab !== "checks"} data-testid="tabpanel-checks">
            <Section title="Design rules">
              {definition.status === "draft" && checking === key ? (
                <p className="cl-text" data-testid="check-status" data-check="checking" role="status">
                  Checking all {definition.scenarios.length} examples…
                </p>
              ) : definition.status === "draft" && governed && !checkCurrent ? (
                <p className="cl-warn" data-testid="check-status" data-check="unchecked">
                  {check ? "Changed since its last check." : "Not checked yet."} Run the checks to see whether every example behaves as expected.
                </p>
              ) : !check ? (
                <p className="cl-warn" data-testid="check-status" data-check="unchecked">
                  Needs a new check: not yet checked under {rules}. Nothing new is shown from this version until its examples pass.
                </p>
              ) : check.approval ? (
                <p className="cl-ok" data-testid="check-status" data-check="pass">
                  Checks pass: all {check.scenarios.length} examples behave as expected under {rules}.
                </p>
              ) : (
                <p className="cl-bad" data-testid="check-status" data-check="fail">
                  Checks fail under {rules}: {failing.map(nameOf).join(", ")} {failing.length === 1 ? "does" : "do"} not behave as expected. Nothing runs from this version under these rules.
                </p>
              )}
              {definition.status === "draft" && publishTab && (
                <p className="cl-dim" data-testid="draft-check-note">
                  Still a draft: passing checks does not approve it for agents. Approving a version is a separate, explicit decision.
                </p>
              )}
              {check && !(definition.status === "draft" && !checkCurrent) && (
                <table className="cl-table">
                  <thead>
                    <tr>
                      <th scope="col">Example</th>
                      <th scope="col">Expected</th>
                      <th scope="col">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {check.scenarios.map((s) => (
                      <tr key={s.id} data-testid={`check-row-${s.id}`}>
                        <td>
                          {nameOf(s.id)}
                          {!s.matches && definition.status === "draft" && checkCurrent && (
                            <>
                              <span className="cl-check-why" data-testid={`check-why-${s.id}`}>
                                {whatToDo(s, ruleText, (() => {
                                  const example = definition.scenarios.find((x) => x.id === s.id);
                                  return s.stage === "expand" && example ? missingValueSaid(definition, { data: (example.data ?? {}) as Json, ...(example.state ? { state: example.state } : {}) }, String(s.reason ?? ""))?.checks : null;
                                })())}
                              </span>
                              <button className="cl-tool cl-check-edit" onClick={() => editExample(s.id)} data-testid={`edit-example-${s.id}`}>
                                Edit this example
                              </button>
                            </>
                          )}
                        </td>
                        <td>{s.expect === "refused" ? "Refused by a rule" : "Shown"}</td>
                        <td className={s.matches ? "cl-ok" : "cl-bad"}>
                          {s.matches ? "✓ As expected" : `✗ ${s.outcome === "ok" ? "Shown" : "Refused"}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {check && governed && !(definition.status === "draft" && !checkCurrent) && (
                <p className="cl-dim" data-testid="device-record">
                  {check.previous.status === "none"
                    ? `On this device: these checks at A2UI ${a2uiVersion} are recorded for the first time.`
                    : check.previous.status === "current"
                      ? `On this device: the same as the checks at A2UI ${a2uiVersion} recorded earlier.`
                      : check.previous.changed.includes("protocol")
                        ? `On this device: the earlier record names no A2UI version, so it counts for none; checked again now at A2UI ${a2uiVersion}.`
                        : `On this device: the earlier checks at A2UI ${a2uiVersion} ran under another ${check.previous.changed.join(", ")}; checked again now.`}
                  {check.otherProtocols?.length ? ` Checks at A2UI ${check.otherProtocols.join(" and ")} are recorded separately.` : ""} Checks are evidence only.
                </p>
              )}
            </Section>
            {!publishTab && (
              // V3.4: a project's approval, after the checks it follows. The status opens the inspector here.
              <div className="cl-approval" id="cl-approval-section" data-testid="approval-section">
                {approvalSections}
              </div>
            )}
            <Section title="Show a specific state">
              <label className="cl-label" htmlFor="cl-state">
                State
              </label>
              <select id="cl-state" className="af-select" value={prefs.state ?? ""} onChange={(e) => persist({ ...prefs, state: e.target.value || null })} data-testid="state-select">
                <option value="">Chosen by the example data{instance ? ` (now: ${humanize(instance.state)})` : ""}</option>
                {definition.states.map((s) => {
                  const reachable = !!scenario && guardHolds(s.guard, { ...(scenario.data as Json) });
                  return (
                    <option key={s.id} value={s.id}>
                      {sentence(humanize(s.id))}
                      {reachable ? "" : " (not available with this example)"}
                    </option>
                  );
                })}
              </select>
              <p className="cl-dim">The example data normally chooses the state. A state an example cannot reach is refused, with the reason.</p>
            </Section>
            {isSample && <Section title="Try a rule change">
              <button className="cl-tool" aria-pressed={!governed} onClick={() => changeRules(governed ? "four-options" : "none")} data-testid="what-if">
                {governed ? "Try a stricter rule (this session only)" : `Restore the ${binding.label} rules`}
              </button>
              <p className="cl-dim">Requires four options in a review instead of two, to show what happens when the rules change. Nothing is stored.</p>
            </Section>}
          </div>

          {!selectedTrail && <details className="cl-tech" data-testid="technical-details">
            <summary>Technical details</summary>
            <Facts
              rows={[
                ["Composition id", <code key="id">{definition.id}</code>],
                ["Version", `v${definition.version} · ${!isSample && definition.status === "approved" ? "finalized" : definition.status}`],
                ["Definition hash", check?.approval ? short(check.approval.pins.compositionSha256) : "after checks pass"],
                ["Contract", `${binding.label} reference · ${short(governor.contractSha256)}`],
                ["Toolchain", `lint ${toolchain.lint} · emit ${toolchain.emit} · runtime ${toolchain.runtime}`],
                ["What runs", "The design system's rules (S1–S3) and the catalog gates (A1–A3)"],
                ...(instance
                  ? ([
                      ["State", `${instance.state} · ${purposeLabel(instance.purpose)}`],
                      ["Surface id", <code key="sid">{instance.surfaceId}</code>],
                      ["Instantiation", `${instance.timings.totalMs.toFixed(1)} ms in this browser`],
                    ] as Array<[string, ReactNode]>)
                  : []),
                ...(check ? ([["Rules behind expected refusals", check.scenarios.filter((s) => s.refusedBy).map((s) => `${nameOf(s.id)}: ${s.refusedBy}`).join("; ") || "none"]] as Array<[string, ReactNode]>) : []),
              ]}
            />
            {instance && (
              <table className="cl-table">
                <thead>
                  <tr>
                    <th scope="col">Action</th>
                    <th scope="col">Payload</th>
                  </tr>
                </thead>
                <tbody>
                  {instance.actions.map((a) => (
                    <tr key={a.componentId}>
                      <td>
                        <code>{a.name}</code>
                        {a.consequential ? " (consequential)" : ""}
                      </td>
                      <td>
                        <code>{JSON.stringify({ ...a.payload, ...Object.fromEntries(a.carries.map((c) => [c, "typed"])) })}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {lastAction && lastAction.name !== null && (
              <p className="cl-dim">
                Last preview, recordable form: <code data-testid="action-raw">{JSON.stringify({ name: lastAction.name, context: lastAction.context })}</code>
              </p>
            )}
          </details>}

          {ready.storage !== "ok" && ready.storage !== "missing" && (
            <Section title="Workspace settings">
              <p className="cl-dim" data-testid="storage-note">
                {ready.storage === "unavailable"
                  ? "Browser storage is unavailable, so the selection is kept for this session only."
                  : ready.storage === "incompatible"
                    ? "Saved settings come from another version of Composer. They are kept as they are, and the defaults are used."
                    : "Saved settings could not be read. The defaults are used, and the earlier record is kept aside."}
              </p>
            </Section>
          )}
          {(ready.loaded.stored.status.drafts === "malformed" || ready.loaded.stored.status.versions === "malformed" || ready.loaded.stored.status.drafts === "incompatible" || ready.loaded.stored.status.versions === "incompatible") && (
            <p className="cl-notice cl-notice--warn" data-testid="authoring-storage-note">
              {/* A6.1 (G1): in a project the versions record holds finalized versions, not approvals. */}
              Drafts or {isSample ? "approvals" : "finalized versions"} saved on this device could not be read, so they are not shown. They are kept as they are.
            </p>
          )}
          {/* A6.3a (D6): the project's block information can't be read. Approvals are suspended, never withdrawn here; the
              record and the project are kept as they are, and Try again reads the record once more. */}
          {!promotionsKnown && (
            <p className="cl-notice cl-notice--warn" data-testid="promotion-storage-note">
              {isSample
                ? "Composer couldn’t read the Sample’s block information. Approval and agent use of versions made on this device are unavailable until that information can be read. "
                : "Composer couldn’t read this project’s block information. Approval and agent use are unavailable until that information can be read. "}
              Your compositions and their approvals are kept as they are.{" "}
              <button className="cl-link" onClick={retryPromotions} data-testid="promotion-storage-retry">
                Try again
              </button>
            </p>
          )}
          {/* V4.0 (C3): no authoring foot; the toolbar owns the status, Run checks and Approve. On a phone the inspector
              is a modal sheet over the toolbar, so the sheet carries the toolbar's one next step, as Undo and Redo are
              carried into whichever sheet is open. */}
          {layout === "narrow" && definition.status === "draft" && governed && (
            <div className="cl-bar cl-bar--next" data-testid="sheet-next">
              <p className="cl-bar__line cl-dim">{statusText}</p>
              {primary && (
                <button className={`cl-tool${primary.tone === "quiet" ? "" : " cl-tool--primary"}`} onClick={primary.run} disabled={connectedBusy && primary.id.startsWith("connected-")} data-testid="sheet-primary" data-primary-id={primary.id}>
                  {primary.label}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );

  if (destination === "corpus")
    return (
      <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={{ library: false, inspector: false }}>
        {header}
        <h1 className="cl-sr">Reference corpus</h1>
        {/* D1.1a, item 8: reference material, reached from the Compositions panel; no segment of its own. */}
        <div className="cl-corpus-back">
          <button className="cl-link" onClick={() => go("library")} data-testid="corpus-back">
            Back to compositions
          </button>
          {protocolControl("Show in A2UI")}
        </div>
        <CorpusView a2uiVersion={a2uiVersion} announce={setAnnounce} />
        <div className="cl-sr" aria-live="polite">
          {announce}
        </div>
      </Frame>
    );

  /** What discovery reads, each time it is asked: the workspace's latest state and its authority (the Sample's and a project's alike). */
  const discoveryContext = () => {
    const current = readyRef.current ?? ready;
    const authority = authorityRef.current;
    return current && authority ? { loaded: current.loaded, hosts: current.hosts, checks: current.checks.get("none")!, governor: current.governors.get("none")!, authority, approvalGen: current.approvalGen } : null;
  };
  /** A5: open an exact version of a project's composition where a reason is addressed: its Checks (with its Approval section), Design or Examples. */
  const openWhere = (composition: string, version: number, place: ReasonPlace) => {
    persist({ ...prefs, composition, version, scenario: null, state: null, panel: "inspector", opened: "editor" });
    setLeftView("compositions");
    setTab(place);
    setSimulating(null);
    setDestination("library");
    setOpen(layout === "wide" ? { library: true, inspector: true } : { library: false, inspector: true });
    if (place === "checks") setTimeout(() => document.getElementById("cl-approval-section")?.scrollIntoView({ block: "start" }), 120);
  };

  if (destination === "agents")
    return (
      <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={{ library: false, inspector: false }} dest="agents">
        {header}
        {/* D1.1a, item 7: the Agents segment replaces the Compositions panel's Agents tab. It is a local evaluation,
            labelled as such: what a simulated agent on this device could use now, never an authority's answer. */}
        <section className={`cl-agents${connectedOn && connection && cstate ? "" : " cl-agents--page"}`} aria-labelledby="cl-agents-title" data-testid="agents-view">
          {/* D1.2: connected to the local test authority, the segment answers for a group's agents first; this device's
              own evaluation stays, closed, below. The device-only build draws only the evaluation, as before. */}
          {connectedOn && connection && cstate ? (
            <ConnectedAgents
              conn={connection}
              state={cstate}
              protocol={a2uiVersion}
              protocolControl={protocolControl("A2UI")}
              names={compositionName}
              device={(composition: string, version: number) => {
                const v = ready.loaded.library.get(composition, version);
                return v ? { status: v.status, sha: v.status === "approved" ? ready.shas.get(versionKey(composition, version)) : undefined } : null;
              }}
              open={(r: ConnectedReference, why: string) => {
                // Exactly this version: the Agents view calls this only when the device holds this number with this
                // content. Its Publish panel, in the A2UI version the answer was for (the one in view).
                persist({ ...prefs, composition: r.composition, version: r.version, scenario: null, state: null, panel: "inspector", opened: "editor" });
                setLeftView("compositions");
                setTab("publish");
                setDestination("library");
                setOpen(layout === "wide" ? { library: true, inspector: true } : { library: false, inspector: true });
                setFromAgents(`Opened ${compositionName(r.composition) ?? r.composition} v${r.version} from Agents: exactly the version ${why}.`);
              }}
            />
          ) : null}
          {/* V6d: on the device-only build, the evaluation is the page itself: its toolbar holds the A2UI version it is
              for (approvals are per A2UI version) and Ask again; the sentence says what it is. */}
          <DeviceEvaluation connected={connectedOn && !!connection && !!cstate} a2uiVersion={a2uiVersion}>
          {!isSample && simulating ? (
            // A5: "Try it as an agent would" for one exact version, in place of the list it was opened from.
            <AgentSimulation
              key={`${simulating.composition}@${simulating.version}`}
              context={discoveryContext}
              revision={ready}
              start={simulating}
              a2uiVersion={a2uiVersion}
              reference={binding.referenceId}
              madeFrom={(composition) => {
                const record = conversionOf((readyRef.current ?? ready).loaded, composition);
                return record ? { screen: record.screen.name, day: conversionDay(record) } : null;
              }}
              ruleLead={(rule) => ruleText(rule).lead}
              back={() => {
                setSimulating(null);
                window.scrollTo(0, 0);
              }}
            />
          ) : (
          <DiscoveryPanel
            last={discoveryLast}
            setLast={setDiscoveryLast}
            revision={ready}
            context={discoveryContext}
            approvedWhere={(composition, version) => {
              const v = ready.loaded.library.get(composition, version);
              return v ? approvalSource(v, a2uiVersion) : null;
            }}
            standing={(composition, version) => {
              const v = ready.loaded.library.get(composition, version);
              return v ? standingOf(v).short : "";
            }}
            open={(composition, version) => {
              persist({ ...prefs, composition, version, scenario: null, state: null, opened: "editor" });
              setLeftView("compositions");
              setDestination("library");
            }}
            openAny={(composition, version) => {
              // Where its reasons can be addressed: the Publish panel of that exact version (T10); a project's Checks (A5).
              if (!isSample) return openWhere(composition, version, "checks");
              persist({ ...prefs, composition, version, scenario: null, state: null, panel: "inspector", opened: "editor" });
              setLeftView("compositions");
              setTab("publish");
              setDestination("library");
              setOpen(layout === "wide" ? { library: true, inspector: true } : { library: false, inspector: true });
            }}
            test={
              isSample
                ? (composition, version) => {
                    const v = ready.loaded.library.get(composition, version);
                    if (v) void testInPlayground(v);
                  }
                : undefined
            }
            pictures={{
              version: (composition, version) => ready.loaded.library.get(composition, version),
              facts: (v) => {
                const check = ready.checks.get("none")?.get(versionKey(v.id, v.version));
                return { withdrawn: isWithdrawn(v), checksPass: check ? !!check.approval : undefined, unreadable: approvalsUnread };
              },
              governor: ready.governors.get("none")!,
              a2uiVersion,
              reference: binding.referenceId,
            }}
            page={connectedOn && connection && cstate ? undefined : { protocol: protocolControl("A2UI") }}
            project={
              isSample
                ? undefined
                : {
                    tryIt: (ref) => {
                      setSimulationFrom(`${ref.composition}-${ref.version}`);
                      setSimulating(ref);
                      window.scrollTo(0, 0);
                    },
                    go: openWhere,
                    back: () => go("library"),
                    returnTo: simulationFrom,
                  }
            }
          />
          )}
          </DeviceEvaluation>
        </section>
        <div className="cl-sr" aria-live="polite">
          {announce}
        </div>
      </Frame>
    );

  if (destination === "playground")
    return (
      <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={open}>
        {header}
        {layout === "narrow" && (open.library || open.inspector) && <div className="cl-scrim" aria-hidden="true" onClick={() => closeDrawer(open.library ? "library" : "inspector")} />}
        <PlaygroundView
          layout={layout}
          open={open}
          togglePanel={togglePanel}
          showInspector={showInspector}
          setPanels={setOpen}
          closeDrawer={closeDrawer}
          revision={ready}
          drawerProps={drawerProps as (p: Panel) => Record<string, unknown>}
          panelRef={(p, el) => void (panels.current[p] = el)}
          toggleRef={(p, el) => void (toggles.current[p] = el)}
          context={() => {
            const current = readyRef.current ?? ready;
            const authority = authorityRef.current;
            return current && authority ? { loaded: current.loaded, hosts: current.hosts, checks: current.checks.get("none")!, governor: current.governors.get("none")!, authority, approvalGen: current.approvalGen, store: deviceStore() as ListableStore | null } : null;
          }}
          authority={authorityRef.current}
          launch={launch}
          keep={playgroundKeep.current}
          withdraw={withdrawExact}
          openInLibrary={(target) => {
            // The exact composition and version, with its inspector open, where its state and fixes are (T2, T10).
            persist({ ...prefs, composition: target.composition, version: target.version, scenario: null, state: null, panel: "inspector", opened: "editor" });
            setLeftView("compositions");
            setTab("design");
            setDestination("library");
            setOpen(layout === "wide" ? { library: true, inspector: true } : { library: false, inspector: true });
            setTimeout(() => panels.current.inspector?.focus(), 0);
          }}
          catalog={ready.governors.get("none")!.catalog(a2uiVersion)}
          a2uiVersion={a2uiVersion}
          protocolControl={protocolControl(layout === "narrow" ? "A2UI" : "Run in A2UI")}
          announce={setAnnounce}
        />
        <div className="cl-sr" aria-live="polite">
          {announce}
        </div>
      </Frame>
    );

  // ---- V3.8: both panels, and resizing ------------------------------------------------------------------------
  // Wherever the panels sit beside the canvas, each has a handle on its inner edge: dragged, or moved with the arrow
  // keys, Home and End. Each keeps within its own bounds, and both together leave the canvas its minimum.
  const resizable = layout !== "narrow";
  const defaultWidth = (p: Panel) => (p === "library" ? (paired ? 248 : 280) : paired ? 312 : 340);
  const rawWidth = (p: Panel) => Math.min(PANEL_BOUNDS[p][1], Math.max(PANEL_BOUNDS[p][0], panelWidth[p] ?? defaultWidth(p)));
  const boundsOf = (p: Panel): [number, number] => {
    const [min, max] = PANEL_BOUNDS[p];
    const other: Panel = p === "library" ? "inspector" : "library";
    const beside = open[other] ? rawWidth(other) : 0;
    return [min, Math.max(min, Math.min(max, room - beside - CANVAS_MIN))];
  };
  const sizeOf = (p: Panel) => {
    const [min, max] = boundsOf(p);
    return Math.min(max, Math.max(min, rawWidth(p)));
  };
  const handle = (p: Panel) => {
    const [min, max] = boundsOf(p);
    return (
      <ResizeHandle
        key={`resize-${p}`}
        panel={p}
        name={p === "library" ? `${leftView === "structure" ? "Structure" : "Compositions"} panel width` : "Inspector width"}
        width={sizeOf(p)}
        min={min}
        max={max}
        set={(w) => setPanelWidth((was) => ({ ...was, [p]: Math.min(max, Math.max(min, Math.round(w))) }))}
      />
    );
  };

  // V4: the gallery, where Compositions opens for a project and wherever a designer last left it.
  const galleryOn = destination === "library" && (prefs.opened === "gallery" || (!isSample && ready.loaded.library.entries.length === 0));
  if (galleryOn)
    return (
      <Frame layout={layout} mode="flow" top={headerHeight} sample={isSample} open={{ library: false, inspector: false }}>
        {header}
        <CompositionGallery
          entries={ready.loaded.library.entries}
          reference={binding.referenceId}
          label={binding.label}
          governor={ready.governors.get("none")!}
          a2uiVersion={a2uiVersion}
          facts={(v) => {
            const check = ready.checks.get("none")?.get(versionKey(v.id, v.version));
            return { withdrawn: isWithdrawn(v), checksPass: check ? !!check.approval : undefined, unreadable: approvalsUnread };
          }}
          versionBadges={(e) =>
            e.versions.map((v) => (
              <span key={v.version} className={badgeClass(v)}>
                v{v.version} · {shortStanding(v)}
              </span>
            ))
          }
          open={openFromGallery}
          newButton={
            isSample ? (
              newButton("gallery")
            ) : (
              <>
                {/* A5: a project's Agents, beside New composition (A5.md, decision D1). */}
                <button className="sh-btn" onClick={openAgents} data-testid="project-agents-open">
                  Agents on this device
                </button>
                {newButton("gallery")}
              </>
            )
          }
          heading="All compositions"
          intro={
            isSample
              ? `The Sample’s screens, drawn with ${binding.label}. Open one to see it with its example data, its checks and its versions.`
              : `Reusable screens for “${context.kind === "project" ? context.name : "this project"}”. An agent fills each with data, and every result is checked against ${binding.label}’s rules before anyone sees it.`
          }
          scopeNote={
            isSample ? undefined : (
              <>
                {/* A6.3b (A6.3-D11): a restored project's line; its count of approved versions is this device's authority's, now. */}
                {context.kind === "project" && (
                  <>
                    <style>{RESTORE_LINE_CSS}</style>
                    <RestoreLine
                      projectId={context.id}
                      label={binding.label}
                      approvedOf={(ids) => (approvalsUnread ? null : ids.filter((id) => ready.loaded.library.entries.find((e) => e.id === id)?.versions.some((v) => v.status === "approved" && !isWithdrawn(v) && protocolsOf(v).length > 0)).length)}
                      onDismissed={() => setTimeout(() => galleryHeading.current?.focus(), 0)}
                    />
                  </>
                )}
                <p className="cg-scope" data-testid="project-scope-note">
                  Kept in this browser, for this project only. Save a copy… in the project menu includes compositions, without their approvals. They are checked and drawn with {binding.label} as packaged: vocabulary changes made in Catalog or Governance do not apply to them.
                </p>
              </>
            )
          }
          empty={
            <div className="cg-empty" data-testid="project-empty">
              {/* A6.3a corrections (F-4): what a discard that left no composition at all had to say is said here. */}
              {notice && (
                <p className={`cl-notice cl-notice--${notice.tone}`} role={notice.tone === "bad" ? "alert" : "status"} data-testid="authoring-notice">
                  {notice.text}
                </p>
              )}
              <h2 className="cg-empty__title">No compositions yet</h2>
              <p>
                A composition is a screen made to be reused: an agent fills it with different data, and each version is checked against {binding.label}&rsquo;s
                rules and approved before agents use it. Start one blank, with a name and what its first screen is for, or from a block you accepted in Build.
                Its checks run as it opens, and nothing is approved until you approve it.
              </p>
              {/* V4.1 (K4): exploring happens in Build; this is where what is worth reusing goes. */}
              {onBuild && (
                <p className="cg-empty__bridge">
                  Still exploring? Build makes a checked screen from a starting point in moments.{" "}
                  <button type="button" className="cg-empty__go" onClick={onBuild} data-testid="project-empty-build">
                    Go to Build
                  </button>
                </p>
              )}
            </div>
          }
          headingRef={galleryHeading}
        />
        {newDialog}
        <div className="cl-sr" aria-live="polite">
          {announce}
        </div>
      </Frame>
    );

  return (
    <CheckRun.Provider value={checkRun}>
    <Frame layout={layout} mode={frameMode} top={headerHeight} sample={isSample} open={open} paired={paired} dest="library" widths={resizable ? { library: panelWidth.library === null ? null : sizeOf("library"), inspector: panelWidth.inspector === null ? null : sizeOf("inspector") } : undefined}>
      {header}
      {!bar && <h1 className="cl-sr">Choose a composition</h1>}
      {layout === "narrow" && (open.library || open.inspector) && <div className="cl-scrim" aria-hidden="true" onClick={() => closeDrawer(open.library ? "library" : "inspector")} />}
      {/* The version bar comes first in reading and Tab order (D1.1a, AC14): picker, status and primary action are the
          first stops after the header, whichever panels are open. It sits above the canvas, beside the panels. */}
      {bar}
      {libraryPanel}
      {resizable && open.library && handle("library")}
      {canvas}
      {resizable && open.inspector && handle("inspector")}
      {inspector}
      {approving && definition && (
        <ApproveDialog
          kind={approving.kind}
          version={definition.version}
          approvedVersion={approving.kind === "draft" ? approvedVersion : undefined}
          a2uiVersion={a2uiVersion}
          otherApprovals={definition.status === "approved" ? protocolsOf(definition).filter((line) => line !== a2uiVersion) : []}
          consequential={definition.actions.some((a) => a.consequential)}
          // A3 (the review's N1): a draft made from a screen whose report still lists something to author. Said, never a gate.
          authoringLeft={approving.kind === "draft" && !!conversion && (conversionNeeds(governor, definition, new Set(wireframedNames(binding.referenceId, governor.catalog(governor.messageVersion))))?.authoring.length ?? 0) > 0}
          unfinishedField={approving.kind === "draft" && unfinishedField}
          busy={approving.busy}
          approve={() => void confirmApprove()}
          cancel={closeApprove}
          isSample={isSample}
        />
      )}
      {newDialog}
      {confirm === "discard" && definition?.status === "draft" && (
        <DiscardDialog
          version={definition.version}
          packaged={origin === "packaged"}
          kept={isSample ? "approved" : "finalized"}
          discard={() => void discardNow()}
          cancel={() => {
            setConfirm(null);
            focusVersionButton();
          }}
        />
      )}
      {cdialog && cstate && definition && (
        <ConnectedDialog
          spec={cdialog.spec}
          state={cstate}
          def={definition}
          name={definition.name}
          sha={cview?.sha ?? null}
          protocol={a2uiVersion}
          names={compositionName}
          busy={cdialog.busy}
          confirm={(extra) => void confirmConnected(extra)}
          cancel={closeConnected}
        />
      )}
      <div className="cl-sr" aria-live="polite">
        {announce}
      </div>
      {/* Edit results have their own live region, so a preview message never replaces them (F6). */}
      <div className="cl-sr" aria-live="polite" data-testid="edit-announce">
        {editStatus?.text ?? ""}
      </div>
    </Frame>
    </CheckRun.Provider>
  );
}

interface Outcome {
  state: "loading" | "preview" | "pass" | "expected" | "refused" | "unchecked" | "fail" | "withdrawn";
  tone: "ok" | "neutral" | "bad" | "warn";
  icon: string;
  pill: string;
}

/** What the canvas says about the current selection, in one short phrase. */
function describeOutcome(shown: ShowResult | null, scenario: Scenario | undefined, definition: CompositionDefinition | undefined, check: VersionCheck | undefined, failing: string[], nameOf: (id: string) => string, previewing = false): Outcome {
  void definition;
  void nameOf;
  if (!shown) return { state: "loading", tone: "neutral", icon: "…", pill: "Checking" };
  // A draft changed since its checks is previewed: this one example renders, which says nothing about the draft's
  // checks, so the pill stays neutral and never reads as passing (F13).
  if (shown.ok && previewing) return { state: "preview", tone: "neutral", icon: "○", pill: "Preview · not checked" };
  if (shown.ok) return { state: "pass", tone: "ok", icon: "✓", pill: "Passes the design rules" };
  const refusal = shown.refusal as Json;
  // The version's standing is said once, beside the picker (AC27); the pill says only that this example is not shown,
  // and the canvas says why.
  if (refusal.stage === "withdrawn") return { state: "withdrawn", tone: "warn", icon: "⊘", pill: "Not shown" };
  if (refusal.stage === "needs-recheck") return failing.length || (check && !check.approval) ? { state: "fail", tone: "bad", icon: "✗", pill: "Fails the changed rules" } : { state: "unchecked", tone: "warn", icon: "!", pill: "Needs a new check" };
  const rule = refusal.failures?.[0]?.rule as string | undefined;
  const expected = scenario?.expect === "refused" && !!scenario.refusedBy && (scenario.refusedBy === rule || scenario.refusedBy === refusal.stage);
  return expected ? { state: "expected", tone: "neutral", icon: "○", pill: "Not shown, as expected" } : { state: "refused", tone: "bad", icon: "✗", pill: "Not shown" };
}

function CanvasBody({
  reference,
  shown,
  definition,
  scenario,
  outcome,
  onAction,
  catalog,
  a2uiVersion,
  recheck,
  failing,
  nameOf,
  ruleText,
  onCanvasClick,
  fitWidth,
  clearState,
  editExample,
  previewing,
  selection,
  openRestore,
  restoredElsewhere,
  requestedState,
}: {
  /** The state asked for on the canvas, if any: the state an expander's refusal is read in (A4 review S2). */
  requestedState?: string;
  /** D1.3a: the design system the context is bound to; its registry and canvas scope draw the instance. */
  reference: "astryx" | "shadcn";
  /** For a version whose approval is withdrawn: open its restore confirmation in the inspector. */
  openRestore?: (pressed: Box | null) => void;
  /** For a version another tab restored: run this tab's own checks to use it here. */
  restoredElsewhere?: () => void;
  /** Canvas selection (advanced authoring): the selected element's components, the picked one, and Select mode. */
  selection: { ids: string[]; primary: string | null; selectMode: boolean; onPick: (componentId: string) => void; label: string };
  shown: ShowResult | null;
  definition: CompositionDefinition;
  scenario: Scenario | undefined;
  outcome: Outcome;
  onAction: (a: A2uiClientAction, message?: OutboundActionMessage) => void;
  catalog: Json;
  a2uiVersion: A2uiProtocol;
  recheck: () => void;
  /** Examples that failed the latest check under the current rules, if it failed. */
  failing: string[];
  nameOf: (id: string) => string;
  ruleText: (ruleId: string | undefined) => { lead: string | null; rationale: string | null };
  onCanvasClick: (target: HTMLElement) => void;
  fitWidth: boolean;
  clearState: () => void;
  /** For a draft: open the inspector at this example (M1 authoring). */
  editExample?: () => void;
  /** The draft is shown as an unchecked preview of its edits. */
  previewing: boolean;
}) {
  const registry = useMemo(() => registryFor(reference, catalog), [reference, catalog]);
  const scope = canvasScopeFor(reference);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  // In Select mode the canvas is inert (nothing typed, pressed or focused in it); the layer beside it selects.
  const frame = (instance: Instance, dimmed = false) => (
    <div className={`cl-stage${fitWidth ? " cl-stage--fit" : ""}${!dimmed && selection.selectMode ? " cl-stage--select" : ""}`} ref={dimmed ? undefined : stageRef}>
      <div
        {...scope.attrs}
        className={`cl-frame${dimmed ? " cl-frame--kept" : ""}`}
        style={{ background: scope.background }}
        data-project-canvas="composer"
        data-surface={instance.surfaceId}
        inert={dimmed || selection.selectMode || undefined}
        onClickCapture={dimmed ? undefined : (e) => onCanvasClick(e.target as HTMLElement)}
        ref={dimmed ? undefined : frameRef}
      >
        <ProtocolCanvas key={instance.surfaceId} a2uiVersion={a2uiVersion} catalog={catalog} registry={registry} messages={instance.messages as unknown[]} onAction={dimmed ? undefined : onAction} />
      </div>
      {!dimmed && <SelectionLayer key={instance.surfaceId} stage={stageRef} frame={frameRef} selected={selection.ids} primary={selection.primary} selectMode={selection.selectMode} onPick={selection.onPick} label={selection.label} />}
    </div>
  );
  if (!shown) return <p className="cl-loading" role="status">Showing the composition…</p>;
  if (shown.ok)
    // The check pill says this is an unchecked preview; the canvas shows the composition alone.
    return frame(shown.instance);

  const refusal = shown.refusal as Json;
  const rule = refusal.failures?.[0]?.rule as string | undefined;
  const missing = refusal.stage === "expand" && scenario ? missingValueSaid(definition, { data: (scenario.data ?? {}) as Json, ...(requestedState ? { state: requestedState } : {}) }, String(refusal.reason)) : null;
  const technical = (
    <details className="cl-tech cl-tech--inline">
      <summary>Technical details</summary>
      <p>
        Stage <code>{String(refusal.stage)}</code>
        {rule ? (
          <>
            {" "}
            · rule <code>{rule}</code>
          </>
        ) : null}
      </p>
      {ruleText(rule).rationale && <p data-testid="refusal-rationale">Rule rationale: {ruleText(rule).rationale}</p>}
      <p>
        <code>{String(refusal.reason)}</code>
      </p>
    </details>
  );
  let title: string;
  let body: ReactNode;
  let next: ReactNode = null;
  if (outcome.state === "withdrawn") {
    title = "Approval withdrawn on this device";
    body = <p>{definition.name} v{definition.version} is unchanged, but its approval was withdrawn: nothing new is shown from it and nothing on a screen already shown runs. No other version is used in its place.</p>;
    next = restoredElsewhere ? (
      <div data-testid="restored-elsewhere">
        <p>Restored in another tab. This tab uses it only after its own checks pass here.</p>
        <button className="cl-tool" onClick={restoredElsewhere} data-testid="restored-elsewhere-check">
          Run the checks here
        </button>
      </div>
    ) : openRestore ? (
      <button className="cl-tool" onClick={(e) => openRestore(pressedBox(e))} data-testid="refusal-restore">
        Restore approval…
      </button>
    ) : null;
  } else if (outcome.state === "unchecked" || outcome.state === "fail") {
    title = outcome.state === "fail" ? "Checks fail under these rules" : "Needs a new check";
    body = <p>The rules changed since {definition.name} v{definition.version} was last checked, so nothing new is shown from it until its examples pass again.</p>;
    next = (
      <>
        {failing.length > 0 && (
          <p data-testid="recheck-failed">
            {failing.map(nameOf).join(", ")} no longer {failing.length === 1 ? "behaves" : "behave"} as expected. Nothing runs from this version under these rules, and nothing shown before is replaced.
          </p>
        )}
        <button className="cl-tool" onClick={recheck} data-testid="recheck">
          Run checks under these rules
        </button>
      </>
    );
  } else if (refusal.stage === "state") {
    title = "This example cannot be shown in that state";
    const requested = definition.states.find((s) => refusal.reason?.includes(`'${s.id}'`));
    body = <p>{requested ? `The “${sentence(humanize(requested.id))}” state ${plainGuard(requested.guard)}, and the “${scenario ? nameOf(scenario.id) : "current"}” example does not fit it.` : String(refusal.reason)}</p>;
    next = (
      <button className="cl-tool" onClick={clearState}>
        Show the state the example chooses
      </button>
    );
  } else if (outcome.state === "expected") {
    title = "Not shown, as expected";
    body = <p className="cl-refusal__lead">{ruleText(rule).lead ?? "A design rule refuses this data."}</p>;
    next = <p>This example exists to show the rule at work. Choose another example to see the composition.</p>;
  } else if (refusal.stage === "attach") {
    // A button sends an action the state does not declare (or a declared element is not on screen): a fault in
    // the composition, not in the example's data. Promoted compositions start here until their actions are mapped.
    const g = /component '([^']+)' dispatches '([^']+)', which state '([^']+)' does not declare/.exec(String(refusal.reason));
    title = "Not shown: a button sends an action that is not declared";
    body = <p className="cl-refusal__lead">{g ? `The “${humanize(g[1]!)}” button sends an action that the “${sentence(humanize(g[3]!))}” state does not declare, so what it sends could not be trusted.` : String(refusal.reason)}</p>;
    next = <p>What you can do: select the button and declare what it sends, or remove it. {definition.status === "draft" ? "Then run the checks." : "Create a draft to change it."}</p>;
  } else if (refusal.stage === "data") {
    title = "Not shown: this data does not fit the composition";
    body = (
      <ul className="cl-plain cl-refusal__lead" data-testid="refusal-data">
        {plainDataReason(String(refusal.reason)).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    );
    next = editExample ? (
      <button className="cl-tool" onClick={editExample} data-testid="refusal-edit-example">
        Edit this example
      </button>
    ) : (
      <p>What you can do: choose another example, or create a draft to change this one.</p>
    );
  } else if (refusal.stage === "expand" && missing) {
    // A4 review S2: the expander refused a join with a part this example gives no value for. Not a design rule: the
    // field is optional in its declaration, and this text needs it. Said with the field and the text.
    title = "Not shown: this text needs a value the example does not give";
    body = (
      <p className="cl-refusal__lead" data-testid="refusal-missing-value">
        {missing.why}. This example gives none.
      </p>
    );
    next = editExample ? (
      <>
        <p>What you can do: supply a value in this example, or change how the text uses this field under “What it shows”.</p>
        <button className="cl-tool" onClick={editExample} data-testid="refusal-edit-example">
          Edit this example
        </button>
      </>
    ) : (
      <p>What you can do: choose another example, or create a draft to change this one.</p>
    );
  } else {
    // A rule judges what is drawn: the structure and the data together. A blank D1.3a draft is refused for what its
    // structure lacks, which no change to its data can supply.
    title = "Not shown: it breaks a design rule";
    body = <p className="cl-refusal__lead">{ruleText(rule).lead ?? String(refusal.reason)}</p>;
    next = editExample ? (
      <>
        <p>What you can do: add what the rule asks for in Structure, or change this example&rsquo;s data so the rule holds, or expect the rule to refuse it.</p>
        <button className="cl-tool" onClick={editExample} data-testid="refusal-edit-example">
          Edit this example
        </button>
      </>
    ) : (
      <p>What you can do: choose another example, or create a draft to change this one.</p>
    );
  }
  return (
    <>
      <div className={`cl-refusal cl-refusal--${outcome.tone}`} role="status" data-testid="refusal" data-stage={refusal.stage} data-expected={outcome.state === "expected" ? "true" : "false"}>
        <p className="cl-refusal__title">{title}</p>
        {body}
        {next}
        {technical}
      </div>
      {shown.kept && (
        <details className="cl-kept" data-testid="kept-instance">
          <summary>{previewing ? "Last valid preview · not interactive" : "Previous screen · not interactive"}</summary>
          <p className="cl-dim">In a running flow, the previous screen stays while the new data is refused. It is shown here for comparison only.</p>
          {frame(shown.kept, true)}
        </details>
      )}
    </>
  );
}

/** What a designer can do about an example that did not behave as expected (A3). `missing`: A4 review S2's words, where the expander refused a join for a value the example does not give. */
function whatToDo(s: { expect: "ok" | "refused"; outcome: "ok" | "refused"; refusedBy?: string; stage?: string; rules?: string[]; reason?: string }, ruleText: (rule: string | undefined) => { lead: string | null }, missing?: string | null): string {
  const rule = s.rules?.[0];
  if (s.expect === "ok") {
    if (s.stage === "data") return `Its data does not fit: ${plainDataReason(s.reason).join("; ") || "invalid data"}. Correct the data.`;
    if (s.stage === "state") return "Its state does not fit its data. Choose another state, or let the data choose it.";
    if (s.stage === "expand" && missing) return missing;
    return `A design rule refuses it: ${ruleText(rule).lead ?? humanize(rule ?? s.stage ?? "a rule")} Add what the rule asks for in Structure, or change its data so the rule holds, or expect the rule to refuse it.`;
  }
  if (s.outcome === "ok") return `It is shown, but it should be refused${s.refusedBy ? ` by “${humanize(s.refusedBy)}”` : ""}. Change its data so the rule applies, or expect it to be shown.`;
  return `It is refused by “${humanize(rule ?? s.stage ?? "another check")}”, not by “${humanize(s.refusedBy ?? "the rule chosen")}”. Choose that rule, or change its data.`;
}

/**
 * The draft's lifecycle actions, at the foot of the inspector (A3, A4, A1): one primary action for the state
 * it is in, and confirmations written out in full before anything irreversible happens.
 */
/** The approval confirmation (A4): one decision by a person, with what it means said first. */
/**
 * The approval dialog (D1.1a, item 9; W3): a modal dialog that contains focus, closes on Escape and returns focus to
 * what opened it. It names the A2UI version it records in its title, its text and its button, and says where the
 * approval is kept: on this device only. It never says a person approved anything for an authority.
 */
/**
 * V4.0 (C1): discarding a draft, from its version menu, asks first in a modal dialog (as approving does). Focus starts
 * on the safe choice, "Keep the draft"; Escape keeps it too, and focus goes back to the version menu's button.
 */
function DiscardDialog({ version: v, packaged, kept, discard, cancel }: { version: number; packaged: boolean; kept: "approved" | "finalized"; discard: () => void; cancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    keepRef.current?.focus();
    return () => {
      if (d?.open) d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="cl-dialog"
      aria-labelledby="cl-discard-title"
      aria-describedby="cl-discard-text"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      data-testid="discard-confirm"
    >
      <h2 className="cl-bar__title" id="cl-discard-title">
        Discard draft v{v}?
      </h2>
      <p className="cl-text" id="cl-discard-text">
        {packaged ? "This sample draft is withdrawn on this device. " : "Its changes and examples are removed from this device. "}The {kept} versions are not affected. This cannot be undone here.
      </p>
      <div className="cl-bar__actions">
        <button className="cl-tool cl-tool--danger" onClick={discard} data-testid="discard-confirm-button">
          Discard draft v{v}
        </button>
        <button className="cl-tool" ref={keepRef} onClick={cancel}>
          Keep the draft
        </button>
      </div>
    </dialog>
  );
}

function ApproveDialog({ kind, version: v, approvedVersion, a2uiVersion, otherApprovals, consequential, authoringLeft, unfinishedField, busy, approve, cancel, isSample }: { kind: "draft" | "protocol"; version: number; approvedVersion: number | undefined; a2uiVersion: string; otherApprovals: string[]; consequential: boolean; authoringLeft: boolean; unfinishedField: boolean; busy: boolean; approve: () => void; cancel: () => void; isSample: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    cancelRef.current?.focus();
    return () => {
      if (d?.open) d.close();
    };
  }, []);
  const other = a2uiVersion === "1.0" ? "0.9.1" : "1.0";
  return (
    <dialog
      ref={ref}
      className="cl-dialog"
      aria-labelledby="cl-approve-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) cancel();
      }}
      data-testid="approve-confirm"
      data-kind={kind}
    >
      <h2 className="cl-bar__title" id="cl-approve-title">
        Approve v{v} on this device for A2UI {a2uiVersion}?
      </h2>
      <ul className="cl-plain">
        {kind === "draft" ? (
          <>
            <li>v{v} becomes final: it can&rsquo;t change. A further change needs a new draft.</li>
            {approvedVersion !== undefined && <li>v{approvedVersion} and every other {isSample ? "approved" : "finalized"} version stay available.</li>}
          </>
        ) : (
          <li>v{v} doesn&rsquo;t change. This records an approval of this exact version for A2UI {a2uiVersion}.</li>
        )}
        <li>
          Recorded on this device only, for A2UI {a2uiVersion}. {otherApprovals.length ? `Its approval for A2UI ${otherApprovals.join(" and ")} is unchanged.` : `A2UI ${other} is approved separately.`}
        </li>
        {/* Condition 4: a project has no Playground; its approval is a decision kept in this browser for the project. */}
        {isSample ? <li>It lets the Playground use v{v}. Nothing is published, and no agent outside this page gets anything.</li> : <li>It stays in this browser, for this project. Nothing is published, and no agent gets anything.</li>}
        {consequential && <li>This screen commits something. This approval does not cover a review of its confirmation step.</li>}
        {authoringLeft && (
          <li data-testid="approve-authoring-left">Passing checks does not mean every intended interaction is complete. Approval does not resolve the remaining authoring items or establish suitability for an agent task.</li>
        )}
        {/* A4 review O4: approval is of the stored, checked draft; a field still in the form is not part of it. */}
        {unfinishedField && <li data-testid="approve-unfinished-field">Only applied changes are included in this version. An unfinished data field has not been added and will not be included.</li>}
      </ul>
      <div className="cl-bar__actions">
        <button className="cl-tool cl-tool--primary" onClick={approve} disabled={busy} aria-disabled={busy || undefined} data-testid="approve-confirm-button">
          {busy ? "Approving…" : `Approve for A2UI ${a2uiVersion} on this device`}
        </button>
        <button className="cl-tool" ref={cancelRef} onClick={cancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}

/**
 * Withdraw or restore an approved version's approval on this device (decision 34), with the consequences written
 * out before anything happens. Withdrawal changes authorization only; the definition stays exactly as it is.
 */
function ApprovalLifecycle({ version, withdrawn, origin, open, setOpen, pressed, busy, withdraw, restore }: { version: number; withdrawn: boolean; origin: "packaged" | "device"; open: "withdraw" | "restore" | null; setOpen: (o: "withdraw" | "restore" | null) => void; pressed: Box | null; busy: boolean; withdraw: () => void; restore: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  usePlacedClear(row, open ? pressed : null);
  if (open === "withdraw" && !withdrawn) {
    return (
      <div className="cl-bar cl-bar--confirm" role="group" aria-labelledby="cl-withdraw-title" data-testid="withdraw-confirm">
        <p className="cl-bar__title" id="cl-withdraw-title">
          Withdraw the approval of v{version} on this device?
        </p>
        <ul className="cl-plain">
          <li>v{version} stays exactly as it is: its definition and its recorded checks do not change.</li>
          <li>Nothing may use it until its approval is restored: nothing new is shown from it, and nothing on a screen already shown runs.</li>
          <li>No other version is used in its place.</li>
          <li>{origin === "packaged" ? "It was approved in the sample: it is withdrawn on this device only, by a local record." : "It was approved on this device; the withdrawal is recorded here."}</li>
          <li>Restoring it later needs your decision and checks that pass at that time.</li>
        </ul>
        <div className="cl-withdraw__confirm" ref={row}>
          <button className="cl-tool cl-tool--danger" onClick={withdraw} disabled={busy} data-testid="withdraw-confirm-button">
            Withdraw approval of v{version}
          </button>
          <button className="cl-tool" onClick={() => setOpen(null)} autoFocus>
            Keep it approved
          </button>
        </div>
      </div>
    );
  }
  if (open === "restore" && withdrawn) {
    return (
      <div className="cl-bar cl-bar--confirm" role="group" aria-labelledby="cl-restore-title" data-testid="restore-confirm">
        <p className="cl-bar__title" id="cl-restore-title">
          Restore the approval of v{version} on this device?
        </p>
        <ul className="cl-plain">
          <li>Its checks run again now; it is restored only if every example behaves as expected.</li>
          <li>v{version} itself does not change. It is not published.</li>
        </ul>
        <div className="cl-withdraw__confirm" ref={row}>
          <button className="cl-tool cl-tool--primary" onClick={restore} disabled={busy} data-testid="restore-confirm-button">
            {busy ? "Checking…" : `Run checks and restore v${version}`}
          </button>
          <button className="cl-tool" onClick={() => setOpen(null)} autoFocus>
            Cancel
          </button>
        </div>
      </div>
    );
  }
  return withdrawn ? (
    <div data-testid="approval-withdrawn">
      <button className="cl-tool cl-withdraw" onClick={() => setOpen("restore")} data-testid="restore">
        Restore approval…
      </button>
    </div>
  ) : (
    <button className="cl-tool cl-withdraw" onClick={() => setOpen("withdraw")} data-testid="withdraw">
      Withdraw approval…
    </button>
  );
}

/** What a draft changes from the approved version it follows, in a designer's words (M1 authoring). */
function describeChanges(base: CompositionDefinition, draft: CompositionDefinition, word: "approved" | "finalized" = "approved"): string[] {
  const paths = definitionDifferences(base, draft);
  const out: string[] = [];
  if (paths.includes("/name")) out.push(`The name reads “${draft.name}”.`);
  if (paths.includes("/summary")) out.push("The summary is reworded.");
  const params = new Set(paths.filter((p) => p.startsWith("/parameters[")).map((p) => Number(p.slice(12, p.indexOf("]")))));
  for (const i of params) out.push(`The “${humanize(String((draft.parameters[i] ?? base.parameters[i])?.name ?? "parameter"))}” parameter changed.`);
  const name = (s: Scenario, c: CompositionDefinition) => scenarioName(s, c.id);
  const before = new Map(base.scenarios.map((s) => [s.id, s]));
  const after = new Map(draft.scenarios.map((s) => [s.id, s]));
  for (const [id, s] of after) {
    const old = before.get(id);
    if (!old) out.push(`New example: “${name(s, draft)}”.`);
    else if (JSON.stringify({ ...old, title: undefined }) !== JSON.stringify({ ...s, title: undefined })) out.push(`The “${name(s, draft)}” example changed.`);
    else if (old.title !== s.title && s.title && s.title !== name(old, base)) out.push(`The “${name(old, base)}” example is renamed “${s.title}”.`);
  }
  for (const [id, s] of before) if (!after.has(id)) out.push(`The “${name(s, base)}” example was removed.`);
  out.push(...describeInteractionChanges(base, draft));
  // Typed fields, actions and masks are described above; anything else in the template is structure.
  const rest = definitionDifferences(withoutMasks(base), withoutMasks(draft));
  if (rest.some((p) => !/^\/(name|summary|parameters\[|scenarios\[|inputs\[|actions\[)/.test(p))) out.push(`Its structure differs from the ${word} version.`);
  return out;
}

function Frame({ layout, mode, top, open, paired = false, dest, sample, widths, children }: { layout: Layout; mode: "fixed" | "flow"; top: number; open: Record<Panel, boolean>; paired?: boolean; dest?: Destination; sample: boolean; widths?: Record<Panel, number | null>; children: ReactNode }) {
  return (
    <div
      className="cl"
      data-testid="composition-library"
      data-layout={layout}
      data-frame={mode}
      data-library={open.library ? "open" : "closed"}
      data-inspector={open.inspector ? "open" : "closed"}
      data-pair={paired ? "on" : undefined}
      data-dest={dest}
      data-context={sample ? "sample" : "project"}
      style={{
        ["--cl-top" as string]: `${top}px`,
        ...(widths?.library ? { ["--cl-panel-l" as string]: `${widths.library}px` } : {}),
        ...(widths?.inspector ? { ["--cl-panel-r" as string]: `${widths.inspector}px` } : {}),
      }}
    >
      <style>{CSS}</style>
      <style>{CONVERSION_PANEL_CSS}</style>
      <style>{DATA_FIELDS_CSS}</style>
      {CONNECTED_CSS ? <style>{CONNECTED_CSS}</style> : null}
      {AGENTS_CSS ? <style>{AGENTS_CSS}</style> : null}
      <div className="cl-body">{children}</div>
    </div>
  );
}

/**
 * V3.8: a side panel's handle, a window splitter (WAI-ARIA APG): a focusable separator whose value is the panel's width.
 * The arrow keys move it 16 px (48 with Shift) towards or away from the panel, Home and End to its bounds; a pointer
 * drags it. The library's handle is on its right edge, the inspector's on its left.
 */
function ResizeHandle({ panel, name, width, min, max, set }: { panel: Panel; name: string; width: number; min: number; max: number; set: (w: number) => void }) {
  const sign = panel === "library" ? 1 : -1;
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={name}
      aria-controls={`cl-${panel}`}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={`cl-resize cl-resize--${panel}`}
      data-dragging={dragging || undefined}
      title={`${name}: drag, or use the arrow keys`}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 48 : 16;
        const next = e.key === "ArrowRight" ? width + sign * step : e.key === "ArrowLeft" ? width - sign * step : e.key === "Home" ? min : e.key === "End" ? max : null;
        if (next === null) return;
        e.preventDefault();
        set(next);
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        if (drag.current) set(drag.current.w + sign * (e.clientX - drag.current.x));
      }}
      onPointerUp={(e) => {
        drag.current = null;
        setDragging(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
      data-testid={`resize-${panel}`}
    />
  );
}

/**
 * Undo and Redo, with the canvas controls (3.2), so they are reachable whichever panel is open. Unavailable is said
 * in the tooltip; one that becomes unavailable after use hands focus to the other, or to the tree (F8).
 */
function HistoryControls({ canUndo, canRedo, undo, redo }: { canUndo: boolean; canRedo: boolean; undo: () => Promise<boolean>; redo: () => Promise<boolean> }) {
  const refs = useRef<{ undo: HTMLButtonElement | null; redo: HTMLButtonElement | null; pressed: "undo" | "redo" | null }>({ undo: null, redo: null, pressed: null });
  useEffect(() => {
    const h = refs.current;
    if (!h.pressed) return;
    const gone = h.pressed === "undo" ? !canUndo : !canRedo;
    if (!gone) return;
    const other = h.pressed === "undo" ? h.redo : h.undo;
    const otherOk = h.pressed === "undo" ? canRedo : canUndo;
    h.pressed = null;
    if (other && otherOk) other.focus();
    else (document.querySelector<HTMLElement>('[data-testid="structure-tree"] [aria-selected="true"]') ?? document.querySelector<HTMLElement>('[data-testid="structure-tree"] [role="treeitem"]'))?.focus();
  }, [canUndo, canRedo]);
  const button = (which: "undo" | "redo", ok: boolean, run: () => Promise<boolean>) => {
    const name = which === "undo" ? "Undo" : "Redo";
    const keys = which === "undo" ? "Ctrl+Z" : "Shift+Ctrl+Z or Ctrl+Y";
    return (
      <button
        ref={(el) => void (refs.current[which] = el)}
        className="cl-tool"
        aria-label={name}
        aria-disabled={ok ? undefined : true}
        aria-keyshortcuts={which === "undo" ? "Control+Z Meta+Z" : "Shift+Control+Z Shift+Meta+Z Control+Y"}
        title={ok ? `${name} an element or structure edit (${keys})` : `${name}: nothing to ${which}`}
        onClick={() => {
          if (!ok) return;
          refs.current.pressed = which;
          void run();
        }}
        data-testid={`tt-${which}`}
      >
        <Icon name={which} />
      </button>
    );
  };
  return (
    <div className="cl-toolbar__history" role="group" aria-label="Undo and redo">
      {button("undo", canUndo, undo)}
      {button("redo", canRedo, redo)}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cl-section">
      <h3 className="cl-label">{title}</h3>
      {children}
    </section>
  );
}

function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="cl-facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="cl-empty">
      <p className="cl-empty__title">{title}</p>
      <p>{children}</p>
    </div>
  );
}

const CSS = withWorkspaceChoices(`
/* The experimental workspace's own, quieter type (D0.1): sentence case in the workspace's sans face, no
   tracked uppercase mono, a 12 px floor for labels and controls and 14 px for reading text. The AF palette is
   kept; the solid accent is left for primary actions, and none is offered in the read-only Library. */
.cl { --cl-panel-l: 280px; --cl-panel-r: 340px; --cl-target: 32px; display: flex; flex-direction: column; color: var(--fg-body); font-family: var(--sans); font-size: 14px; }
.cl[data-layout="narrow"] { --cl-target: 44px; }
.cl[data-frame="fixed"] { height: calc(100dvh - var(--cl-top, 60px)); min-height: 0; overflow: hidden; }
.cl :focus-visible { outline: 2px solid var(--green-bright); outline-offset: 2px; }
.cl-empty-open { display: block; margin: 12px auto 0; }
.cl-head__protocol { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--fg-body); white-space: nowrap; }
.cl-switched { position: fixed; z-index: 60; left: 50%; transform: translateX(-50%); bottom: calc(16px + env(safe-area-inset-bottom, 0px)); width: min(520px, calc(100vw - 32px)); display: flex; align-items: center; gap: 8px; font-size: 13px; line-height: 1.4; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-radius: 4px; padding: 4px 4px 4px 10px; box-shadow: var(--shadow-menu); white-space: normal; }
.cl-switched > span { flex: 1; min-width: 0; }
.cl-head__protocol select { font-size: 13px; padding: 2px 6px; min-height: 28px; color: var(--fg-body); background: var(--bg-1); border-color: var(--line); }
.cl-corpus { grid-column: 1 / -1; }
.cl-corpus__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 12px 0 4px; }
.cl-corpus__title { font-size: 16px; margin: 0; margin-right: auto; }
.cl-corpus__bar label { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; max-width: 100%; min-width: 0; }
.cl-corpus__bar select { min-width: 0; max-width: 100%; }
.cl-corpus code { overflow-wrap: anywhere; }
.cl-test-pg { margin-left: 6px; }
/* On a phone, Test in Playground stays beside the status, at the phone's 44 px target (T11). */
.cl-head__next summary { list-style: none; cursor: pointer; font-size: 12px; color: var(--fg-dim); white-space: nowrap; padding: 4px 2px; }
.cl-head__next summary:hover { color: var(--fg-body); }
.cl-head__next summary::-webkit-details-marker { display: none; }
.cl-head__next summary::after { content: " ▾"; }
.cl-head__pop { position: absolute; top: calc(100% + 8px); left: 0; z-index: 40; width: min(320px, 80vw); background: var(--bg-1); border: 1px solid var(--line); border-radius: 4px; box-shadow: var(--shadow-menu); padding: 10px 12px; font-size: 14px; line-height: 1.5; color: var(--fg-body); }
.cl-head__pop p { margin: 0 0 6px; }
.cl-body { position: relative; flex: 1; display: grid; grid-template-columns: minmax(0, 1fr); min-height: 0; }
.cl[data-layout="wide"] .cl-body, .cl[data-layout="medium"] .cl-body { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: minmax(0, 1fr); }
.cl-panel { background: var(--bg-1); border-color: var(--line); border-style: solid; border-width: 0; padding: 14px 16px; overflow: auto; min-width: 0; min-height: 0; outline: none; }
.cl-panel[hidden] { display: none; }
.cl-panel--library { width: var(--cl-panel-l); border-right-width: 1px; grid-column: 1; grid-row: 1; }
.cl-canvas { grid-column: 2; grid-row: 1; padding: 0 max(16px, env(safe-area-inset-left)) 24px; min-width: 0; min-height: 0; overflow: auto; position: relative; container: canvas / inline-size; }
.cl-panel--inspector { width: var(--cl-panel-r); border-left-width: 1px; grid-column: 3; grid-row: 1; }
.cl[data-layout="narrow"] .cl-canvas { grid-column: 1; overflow: visible; }
.cl[data-layout="narrow"] .cl-panel { position: fixed; z-index: 30; box-shadow: var(--shadow-menu); }
.cl[data-layout="narrow"] .cl-panel--library { inset: 0 auto 0 0; width: min(88vw, 380px); }
.cl[data-layout="narrow"] .cl-panel--inspector { inset: auto 0 0 0; width: 100%; height: min(82dvh, 680px); border-left-width: 0; border-top-width: 1px; border-radius: 12px 12px 0 0; padding-bottom: max(16px, env(safe-area-inset-bottom)); }
.cl-scrim { position: fixed; inset: 0; z-index: 25; background: rgba(0, 0, 0, 0.5); }
.cl-panel__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.cl-h { font-family: var(--sans); font-weight: 600; font-size: 16px; color: var(--fg); margin: 0; }
.cl-label { display: block; font-size: 12px; font-weight: 600; color: var(--fg-dim); margin: 0 0 6px; padding: 0; }
.cl-dim { color: var(--fg-dim); font-size: 14px; line-height: 1.5; margin: 8px 0; }
.cl-body p { overflow-wrap: anywhere; }
.cl-link { background: none; border: 0; padding: 0; color: var(--green-bright); font: inherit; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.cl-tool { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: var(--cl-target); min-width: var(--cl-target); padding: 0 10px; font: inherit; font-size: 13px; font-weight: 500; color: var(--fg-body); background: transparent; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; white-space: nowrap; }
.cl-tool:hover { border-color: var(--fg-faint); color: var(--fg); }
/* A pressed or open control is quiet: a raised surface and a lighter border, never the solid accent. */
.cl-tool[aria-pressed="true"], .cl-tool[aria-expanded="true"] { background: var(--bg-2); border-color: var(--fg-dim); color: var(--fg); }
.cl-icon { flex: none; width: calc(16px * var(--cl-type, 1)); height: calc(16px * var(--cl-type, 1)); }
/* Undo and Redo with the canvas controls, the edit result under them, and the draft's next step. */
.cl-toolbar__history { display: inline-flex; gap: 0; margin-right: 4px; }
/* Undo and Redo read as one pair: joined, each keeping its full target. */
.cl-toolbar__history .cl-tool:first-child { border-top-right-radius: 0; border-bottom-right-radius: 0; }
.cl-toolbar__history .cl-tool:last-child { border-top-left-radius: 0; border-bottom-left-radius: 0; margin-left: -1px; }
.cl-panel__head .cl-toolbar__history { margin: 0 0 0 auto; }
.cl-pairing { flex: none; margin-left: auto; font-size: 12px; padding: 0 8px; }
.cl-toolbar__history .cl-tool { padding: 0; }
.cl-toolbar__history .cl-tool[aria-disabled="true"] { opacity: 0.45; cursor: not-allowed; }
.cl-toolbar__edit { margin: 0; font-size: 13px; line-height: 1.4; color: var(--green-bright); }
.cl-toolbar__edit--bad { color: var(--err, #d9826b); }
.cl-draft__next { font-size: 13px; padding: 0 6px; gap: 4px; }
/* V3.5: the version menu, a menu button beside the title. Its popup opens under it, held inside the window. */
.cl-vmenu { position: relative; flex: none; }
.cl-vmenu__button { display: inline-flex; align-items: center; gap: 2px; min-height: var(--cl-target); min-width: var(--cl-target); padding: 0 4px 0 9px; font: inherit; font-size: 14px; font-weight: 500; font-variant-numeric: tabular-nums; color: var(--fg); background: var(--bg-1); border: 1px solid var(--line); border-radius: 4px; cursor: pointer; white-space: nowrap; }
.cl-vmenu__button:hover { border-color: var(--fg-faint); }
.cl-vmenu__button[aria-expanded="true"] { border-color: var(--green); }
.cl-vmenu__chevron { transform: rotate(90deg); color: var(--fg-dim); }
.cl-vmenu__pop { position: absolute; z-index: 30; top: calc(100% + 6px); left: 0; min-width: 260px; max-width: calc(100vw - 32px); padding: 4px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu); display: grid; gap: 0; }
.cl-vmenu__item { display: flex; align-items: center; gap: 8px; min-height: var(--cl-target); padding: 0 12px 0 6px; font: inherit; font-size: 13px; text-align: left; color: var(--fg-body); background: transparent; border: 0; border-radius: 4px; cursor: pointer; white-space: nowrap; }
.cl-vmenu__item:hover, .cl-vmenu__item:focus-visible { background: color-mix(in oklab, var(--fg) 8%, transparent); color: var(--fg); outline-offset: -2px; }
.cl-vmenu__item[aria-checked="true"] { color: var(--fg); }
.cl-vmenu__check { display: inline-flex; width: 16px; color: var(--green-bright); }
.cl-vmenu__v { min-width: 2.2em; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--fg); }
.cl-vmenu__standing { color: var(--fg-dim); }
.cl-vmenu__item[aria-checked="true"] .cl-vmenu__standing { color: var(--fg-body); }
.cl-vmenu__item--action { padding-left: 30px; }
.cl-vmenu__sep { height: 1px; margin: 4px 6px; background: var(--line-soft); }
/* V3.3: More, the toolbar's secondary tools; a disclosure of ordinary buttons, each with its name. */
.cl-more { position: relative; flex: none; }
.cl-more__pop { position: absolute; z-index: 30; top: calc(100% + 6px); right: 0; min-width: 200px; padding: 4px; background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu); display: grid; gap: 2px; }
.cl-more__pop[hidden] { display: none; }
.cl-more__pop .cl-tool { justify-content: flex-start; width: 100%; padding: 0 10px; border-color: transparent; margin: 0; }
.cl-more__pop .cl-tool[aria-pressed="true"] { border-color: var(--line); }
.cl-vbar .cl-more__pop .cl-tool__text, .cl-vbar .cl-more__pop .cl-test-pg__rest { position: static; width: auto; height: auto; overflow: visible; clip: auto; }
/* V3.8: a panel's handle, on its inner edge; a line shows on hover, focus and while dragging. */
.cl-resize { position: relative; z-index: 8; width: 8px; align-self: stretch; cursor: col-resize; touch-action: none; }
.cl-resize--library { grid-column: 1; grid-row: 1 / -1; justify-self: end; margin-right: -4px; }
.cl-resize--inspector { grid-column: 3; grid-row: 1 / -1; justify-self: start; margin-left: -4px; }
.cl-resize::after { content: ""; position: absolute; top: 0; bottom: 0; left: 3px; width: 2px; background: transparent; transition: background 0.12s; }
.cl-resize:hover::after, .cl-resize[data-dragging]::after { background: var(--fg-faint); }
.cl-resize:focus-visible { outline: none; }
.cl-resize:focus-visible::after { background: var(--green-bright); }
/* V3.4: a project's approval, after its checks. */
.cl-approval { border-top: 1px solid var(--line-soft); margin-top: 4px; padding-top: 4px; }
.cl-lifecycle-over { margin-bottom: 12px; }
/* States and what actions do (slices A and B). */
.cl-states { display: grid; gap: 10px; }
.cl-states__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.cl-states__row { width: 100%; display: grid; grid-template-columns: auto 1fr; grid-template-areas: "n name" "n when"; column-gap: 8px; text-align: left; padding: 6px 8px; min-height: var(--cl-target); border: 1px solid var(--line-soft); border-radius: 4px; background: transparent; color: var(--fg-body); font: inherit; cursor: pointer; }
.cl-states__row:hover { border-color: var(--fg-faint); }
.cl-states__row--on { background: var(--bg-2); border-color: var(--fg-dim); box-shadow: inset 3px 0 0 var(--fg); }
.cl-states__n { grid-area: n; align-self: center; font-size: 12px; color: var(--fg-dim); min-width: 1.2em; text-align: right; }
.cl-states__name { grid-area: name; font-weight: 600; color: var(--fg); font-size: 14px; }
.cl-states__when { grid-area: when; font-size: 13px; color: var(--fg-dim); line-height: 1.4; }
.cl-states__detail { display: grid; gap: 8px; border-top: 1px solid var(--line-soft); padding-top: 10px; }
.cl-states__title { margin: 0; font-size: 15px; font-weight: 600; color: var(--fg); }
.cl-states__detail .cl-dim { margin: 0; }
.cl-cond { border: 1px solid var(--line-soft); border-radius: 4px; padding: 8px; margin: 0; display: grid; gap: 6px; min-width: 0; }
.cl-cond__parts { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.cl-cond__part { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.cl-cond__part .cl-input { flex: 1 1 120px; min-width: 0; }
.cl-cond__min { flex: 0 0 72px !important; }
.cl-structure__states { flex: none; }
.cl-flow { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.cl-flow__item { border-top: 1px solid var(--line-soft); padding-top: 8px; }
.cl-flow__kv { margin-top: 4px; }
.cl-flow__kv > div { display: contents; }
.cl-flow__states { display: flex; flex-wrap: wrap; gap: 4px 12px; }
.cl-toolbar__status { position: relative; }
.cl-approve-pop { position: absolute; z-index: 20; top: calc(100% + 6px); left: 0; width: min(380px, 90vw); display: grid; gap: 8px; padding: 12px 14px; background: var(--bg-1); border: 1px solid var(--line); border-top: 2px solid var(--fg-dim); border-radius: 4px; box-shadow: var(--shadow-menu); }
.cl-lifecycle-over .cl-bar { position: static; margin: 0; }
/* Both panels chosen from 1280 px (J2): compact widths, so the canvas keeps the larger share. */
.cl[data-pair="on"] { --cl-panel-l: 248px; --cl-panel-r: 312px; }
/* The compact pair keeps the Structure toolbar on one row: slightly narrower gutters and groups, same targets. */
.cl[data-pair="on"] .cl-panel { padding-left: 12px; padding-right: 12px; }
.cl[data-pair="on"] .cl-tt__row { gap: 3px; }
.cl[data-pair="on"] .cl-tt__sep { margin: 4px 2px; }
.cl[data-pair="on"] .cl-tt__tool--label { padding: 0 8px 0 6px; }
/* Authoring (M1 A1 to A4): the solid accent marks the one primary action of the moment. */
.cl-tool--primary { background: var(--green); border-color: var(--green); color: var(--on-accent, #10120c); font-weight: 600; }
.cl-tool--primary:hover { background: var(--green-bright); border-color: var(--green-bright); color: var(--on-accent, #10120c); }
.cl-tool--danger { border-color: var(--err, #d9826b); color: var(--err, #d9826b); }
.cl-tool:disabled { opacity: 0.6; cursor: not-allowed; }
.cl-notice { font-size: 14px; line-height: 1.5; margin: 8px 0; padding: 8px 10px; border: 1px solid var(--line); border-left: 3px solid var(--fg-dim); border-radius: 4px; background: var(--bg); }
.cl-notice--ok { border-left-color: var(--green-bright); }
.cl-notice--warn { border-left-color: var(--warn, #c9a35a); }
.cl-notice--bad { border-left-color: var(--err, #d9826b); color: var(--fg); }
.cl-field { display: grid; gap: 4px; margin: 0 0 10px; min-width: 0; }
.cl-field--check { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: var(--cl-target); }
.cl-field--check input { width: 18px; height: 18px; margin: 0; accent-color: var(--fg); }
.cl-field__label { font-size: 13px; font-weight: 600; color: var(--fg); }
.cl-field__hint { font-size: 12px; font-weight: 400; color: var(--fg-dim); margin: 0; }
.cl-field__error { font-size: 13px; line-height: 1.45; color: var(--err, #d9826b); margin: 0; }
/* An edit's result sits under its control and scrolls into view clear of the sticky bars (F6). */
.cl-result { scroll-margin: 24px 0 140px; margin-top: 6px; }
.cl-content__control { display: grid; gap: 4px; }
.cl-input { width: 100%; min-height: var(--cl-target); font: inherit; font-size: 14px; box-sizing: border-box; }
.cl-input--number { max-width: 10rem; }
textarea.cl-input { min-height: 72px; resize: vertical; line-height: 1.45; }
.cl-fieldset { border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px 4px; margin: 0 0 10px; min-width: 0; }
.cl-fieldset legend { font-size: 13px; font-weight: 600; color: var(--fg); padding: 0 4px; }
.cl-fieldset--plain { border: 0; padding: 0; margin: 4px 0 10px; }
.cl-fieldset--plain > legend { padding: 0; margin-bottom: 6px; }
.cl-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; }
.cl-items { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 8px; }
.cl-items__item { border: 1px solid var(--line-soft); border-radius: 4px; padding: 8px; }
.cl-items__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.cl-items__title { font-size: 13px; font-weight: 600; color: var(--fg); min-width: 0; overflow-wrap: anywhere; }
.cl-examples { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 6px; }
.cl-examples__row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 6px; padding: 6px; }
.cl-examples__row--on { border-color: var(--fg-dim); background: var(--bg-2); }
.cl-examples__pick { flex: 1 1 10rem; min-width: 0; text-align: left; background: none; border: 0; color: inherit; font: inherit; cursor: pointer; display: grid; gap: 2px; padding: 4px; min-height: var(--cl-target); }
.cl-examples__name { font-size: 14px; font-weight: 600; color: var(--fg); }
.cl-examples__meta { font-size: 13px; color: var(--fg-dim); }
.cl-examples__actions { display: flex; gap: 6px; }
.cl-example-edit { border-top: 1px solid var(--line-soft); }
.cl-json-edit summary { cursor: pointer; font-size: 14px; color: var(--fg-dim); min-height: var(--cl-target); display: flex; align-items: center; }
.cl-json { display: grid; gap: 6px; }
.cl-json__text { font-family: var(--mono); font-size: 13px; min-height: 160px; }
.cl-issues-box { border: 1px solid var(--line); border-left: 3px solid var(--warn, #c9a35a); border-radius: 4px; padding: 8px 10px; margin: 8px 0; font-size: 14px; line-height: 1.5; }
.cl-issues-box p { margin: 0 0 4px; }
.cl-issues-box ul { margin: 0; padding-left: 18px; }
.cl-check-why { display: block; font-size: 14px; color: var(--fg-dim); margin: 4px 0; }
.cl-check-edit { margin: 2px 0 4px; }
.cl-structure-note { margin-top: 16px; }
.cl-preview-note { max-width: 760px; margin: 0 auto 6px; font-size: 13px; color: var(--warn, #c9a35a); }
.cl-version-select select { min-width: 11rem; }
.cl-bar { position: sticky; bottom: -14px; z-index: 3; margin: 16px -16px -14px; padding: 12px 16px; background: var(--bg-1); border-top: 1px solid var(--line); display: grid; gap: 8px; }
.cl[data-layout="narrow"] .cl-bar { bottom: calc(-1 * max(16px, env(safe-area-inset-bottom))); margin-bottom: calc(-1 * max(16px, env(safe-area-inset-bottom))); padding-bottom: max(12px, env(safe-area-inset-bottom)); }
.cl-bar__line { margin: 0; font-size: 14px; line-height: 1.45; }
.cl-bar__title { margin: 0; font-size: 15px; font-weight: 600; color: var(--fg); }
.cl-bar__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.cl-bar--confirm { border-top: 2px solid var(--fg-dim); }
/* V4.0 (C3): on a phone, the sheet's one next step, on one line with the status it follows. */
.cl-bar--next { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
.cl-bar--next .cl-bar__line { font-size: 13px; }
.cl-readiness { margin: 12px 0; padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--warn, #c9a35a); border-radius: 6px; scroll-margin: 52px 0 16px; }
.cl-readiness__lead { margin: 0 0 4px; font-size: 13px; font-weight: 600; color: var(--fg); }
.cl-readiness ul { margin: 0; padding: 0; list-style: none; font-size: 14px; line-height: 1.45; }
.cl-readiness li + li { margin-top: 4px; }
.cl-guide { border: 1px solid var(--line); border-radius: 6px; padding: 12px; margin: 4px 0 12px; font-size: 14px; line-height: 1.5; background: var(--bg); outline: none; }
.cl-guide:focus-visible { outline: 2px solid var(--green-bright); }
.cl-guide p { margin: 0 0 8px; }
.cl-guide__title { font-size: 15px; line-height: 1.35; color: var(--fg); margin: 0 0 6px; font-weight: 600; text-wrap: balance; }
.cl-guide__steps { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 6px; counter-reset: step; }
.cl-guide__steps li { counter-increment: step; }
.cl-guide__step { width: 100%; text-align: left; display: grid; grid-template-columns: 18px 1fr; gap: 0 8px; padding: 8px; border: 1px solid var(--line); border-radius: 4px; background: var(--bg-1); color: inherit; font: inherit; font-size: 14px; cursor: pointer; min-height: var(--cl-target); }
.cl-guide__step::before { content: counter(step); grid-row: span 2; font-size: 13px; font-weight: 600; color: var(--fg-dim); padding-top: 1px; }
.cl-guide__step:hover { border-color: var(--fg-faint); }
.cl-guide__step-title { color: var(--fg); font-weight: 600; }
.cl-guide__step-detail { color: var(--fg-dim); }
.cl-guide-show { display: inline-flex; align-items: center; min-height: var(--cl-target); margin: 0 0 8px; }
.cl-guide-strip { margin: 0; font-size: 14px; flex: 1 0 100%; order: -3; }
/* Only on narrow layouts: a 44 px target. */
.cl-guide-strip .cl-link { display: inline-flex; align-items: center; min-height: 44px; }
.cl-list { list-style: none; margin: 10px 0 12px; padding: 0; display: grid; gap: 8px; }
.cl-item { width: 100%; text-align: left; display: grid; gap: 6px; padding: 12px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.cl-item:hover { border-color: var(--fg-faint); }
.cl-item--selected { border-color: var(--fg-dim); background: var(--bg-2); }
.cl-item__name { color: var(--fg); font-weight: 600; font-size: 15px; }
.cl-item__summary { font-size: 14px; color: var(--fg-dim); line-height: 1.45; }
.cl-item__versions { display: flex; gap: 6px; flex-wrap: wrap; }
.cl-badge { display: inline-block; font-size: 12px; padding: 1px 8px; border: 1px solid var(--line); border-radius: 999px; color: var(--fg-dim); vertical-align: middle; white-space: nowrap; }
.cl-badge--ok { border-color: var(--green-deep); color: var(--green-bright); }
.cl-badge--caution { border-color: color-mix(in srgb, var(--warn) 60%, var(--line)); color: var(--fg-body); }
.cl-badge--caution::before { content: "!"; content: "!" / ""; display: inline-grid; place-items: center; width: 13px; height: 13px; margin-right: 5px; font-size: 10px; font-weight: 700; line-height: 1; color: var(--bg); background: var(--warn); border-radius: 50%; vertical-align: -1px; }
.cl-blocks { margin: 4px 0 12px; }
.cl-new { margin: 4px 0 12px; }
.cl-new > .cl-tool, .cl-new > .st-btn { justify-self: start; }
.cl-new .cl-bar { position: static; margin: 0; border: 1px solid var(--line); border-top: 2px solid var(--fg-dim); border-radius: 6px; }
.cl-new .cl-label { margin-top: 4px; }
.cl-picker__drawn { display: block; margin-top: 2px; }
.cl-picker__drawn[data-native="false"] { color: var(--fg-body); }
.cl-blocks .cl-list { margin-top: 6px; }
.cl-block { display: grid; gap: 6px; padding: 12px; border: 1px dashed var(--line); border-radius: 6px; }
.cl-block > .cl-tool { justify-self: start; }
.cl-promo { display: grid; gap: 8px; }
.cl-discovery { display: grid; gap: 8px; min-width: 0; }
.cl-discovery > * { min-width: 0; }
.cl-discovery__heading { margin: 8px 0 0; font-size: 13px; font-weight: 600; color: var(--fg); }
.cl-discovery__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.cl-discovery__item { display: grid; gap: 4px; padding: 8px; border: 1px solid var(--line-soft); border-left-width: 3px; border-radius: 4px; min-width: 0; overflow-wrap: anywhere; }
.cl-discovery__item--ok { border-left-color: var(--green-deep); }
.cl-discovery__actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.cl-discovery__json { max-width: 100%; max-height: 320px; overflow: auto; font-size: 12px; line-height: 1.4; background: var(--bg); border: 1px solid var(--line-soft); border-radius: 4px; padding: 8px; white-space: pre; }
.cl-eligibility { display: grid; gap: 6px; padding: 10px 12px; margin: 8px 0; border: 1px solid var(--line); border-left: 3px solid var(--warn, #c9a35a); border-radius: 4px; }
.cl-eligibility--ok { border-left-color: var(--green-deep); }
.cl-eligibility__headline { margin: 0; font-size: 14px; color: var(--fg-body); }
/* A5: the distinctions a project's eligibility line keeps apart, one to a row, each label above its words (the inspector
   is a narrow column at every width). Two classes, so .cl-kv's two columns, later in this sheet, do not apply. */
.cl-kv.cl-distinctions { grid-template-columns: minmax(0, 1fr); gap: 8px; margin: 2px 0 0; font-size: 13px; }
.cl-kv.cl-distinctions > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; min-width: 0; }
.cl-kv.cl-distinctions dt { font-weight: 600; }
.cl-agents-open { justify-self: start; margin: 2px 0 6px; font-size: 13px; }
.cl-tech summary { cursor: pointer; font-size: 13px; color: var(--fg-dim); }
.cl-flow__evidence { display: block; margin-top: 4px; font-size: 13px; }
.cl-promo__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.cl-promo__row { display: grid; gap: 4px; padding: 8px; border: 1px solid var(--line-soft); border-left-width: 3px; border-radius: 4px; }
.cl-promo__row--resolved { border-left-color: var(--green-deep); }
.cl-promo__row--to-resolve { border-left-color: var(--warn, #c9a35a); }
.cl-promo__title { font-size: 13px; font-weight: 600; color: var(--fg); display: flex; gap: 6px; align-items: baseline; min-width: 0; overflow-wrap: anywhere; }
.cl-promo__mark { width: 1em; text-align: center; color: var(--fg-dim); }
.cl-promo__row--resolved .cl-promo__mark { color: var(--green-bright); }
.cl-promo__row--to-resolve .cl-promo__mark { color: var(--warn, #c9a35a); }
.cl-promo__detail { font-size: 13px; color: var(--fg-body, var(--fg-dim)); line-height: 1.45; }
.cl-promo__actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.cl-toolbar { position: sticky; top: 0; z-index: 6; background: var(--bg); padding: 12px 0 10px; display: grid; gap: 8px; border-bottom: 1px solid var(--line-soft); }
.cl[data-layout="narrow"] .cl-toolbar { position: static; }
/* Where the page flows, a sticky application bar is above it (V1.11). */
.cl[data-frame="flow"] .cl-toolbar { top: var(--ab-offset, 0px); }
/* D1.1a: the version bar sits above the canvas, beside the panels, first in reading and Tab order. Title, picker,
   status sentence and primary action read as one line; the panel buttons keep to its end. */
.cl[data-dest="library"][data-layout="wide"] .cl-body, .cl[data-dest="library"][data-layout="medium"] .cl-body { grid-template-rows: auto minmax(0, 1fr); }
.cl[data-dest="library"] .cl-panel--library, .cl[data-dest="library"] .cl-panel--inspector { grid-row: 1 / span 2; }
.cl[data-dest="library"] .cl-canvas { grid-row: 2; }
.cl-vbar { grid-column: 2; grid-row: 1; container: vbar / inline-size; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; padding: 8px max(16px, env(safe-area-inset-left)) 4px; background: var(--bg); }
.cl-vbar__end { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.cl[data-layout="narrow"] .cl-vbar { grid-column: 1; }
.cl[data-layout="narrow"][data-dest="library"] .cl-canvas { grid-row: 2; }
.cl-title { font-family: var(--sans); font-weight: 600; color: var(--fg); font-size: 20px; margin: 0; outline: none; line-height: 1.2; white-space: nowrap; }
.cl-status { display: inline-flex; align-items: center; gap: 6px; min-height: var(--cl-target); padding: 2px 10px 2px 8px; font: inherit; font-size: 13px; line-height: 1.25; color: var(--fg); background: transparent; border: 1px solid var(--line); border-radius: 16px; cursor: pointer; text-align: left; min-width: 0; }
/* V3.3: from 1024 px the toolbar is one row, and it never wraps. On a tight bar the composition's name gives way
   first, with an ellipsis, down to 5em (its full name is its tooltip, the list's and the inspector's); only then does
   the status sentence wrap inside its pill, so its words are never cut. The name is the document's label,
   17 px, not a page heading: it does not compete with the status and the primary action beside it. A wrapped status
   breaks "pretty" (no word alone on its last line), so its pill fits its first line (V3 inspection, section 8).
   The order is strict: the name's flex basis is zero, so while it is above its minimum it is all that gives way, and
   the status keeps its whole width. With shrink factors alone (the name's 1000, the status's 1) the status took its
   share of any shortfall, a fraction of a pixel, and that was enough to wrap it (decision 14). */
.cl:not([data-layout="narrow"]) .cl-vbar > .cl-status { flex: 0 1 auto; max-width: max-content; min-width: 7.5em; }
.cl-vbar > .cl-status > span:last-child { text-wrap: pretty; }
.cl:not([data-layout="narrow"]) .cl-vbar { flex-wrap: nowrap; }
.cl:not([data-layout="narrow"]) .cl-vbar .cl-title { flex: 1 1 0%; max-width: max-content; min-width: 5em; overflow: hidden; text-overflow: ellipsis; font-size: 17px; }
.cl:not([data-layout="narrow"]) .cl-vbar > .cl-vbar__primary, .cl-vbar__end { flex: none; }
.cl-status:hover { border-color: var(--fg-faint); }
.cl-status > span:last-child { overflow-wrap: anywhere; }
.cl-status__dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--fg-dim); }
.cl-status--sample .cl-status__dot, .cl-status--device .cl-status__dot { background: var(--green-bright); }
.cl-status--draft .cl-status__dot { background: transparent; border: 1.5px dashed var(--fg-dim); }
.cl-status--withdrawn .cl-status__dot, .cl-status--private .cl-status__dot, .cl-status--not-here .cl-status__dot { background: var(--warn, #c9a35a); }
.cl-status--fail .cl-status__dot { background: var(--err, #d9826b); border: 0; }
.cl-toolbar__view { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-left: auto; }
.cl-toolbar__panels { display: flex; gap: 4px; }
.cl-toolbar__row--tools { flex-wrap: wrap; }
.cl-preview-protocol { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--fg-dim); white-space: nowrap; margin-right: 4px; }
.cl-preview-protocol select { width: auto; min-height: var(--cl-target); font-size: 13px; padding: 0 6px; field-sizing: content; }
@container vbar (max-width: 1320px) {
  /* A narrower bar keeps the panel and view buttons' icons; their names stay for assistive technology and as
     tooltips, and the A2UI control its short name. */
  .cl-vbar .cl-tool__text, .cl-preview-protocol__verb { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .cl-vbar .cl-toggle { padding: 0; }
}
@container vbar (max-width: 1000px) {
  /* "Test", as in the wireframe (W1); the button's name stays "Test in Playground" for assistive technology. */
  .cl-test-pg__rest { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
}
/* Wider screens: the examples, the example's outcome and the canvas tools share one row (C2, D1.1a review). The
   examples take the room the outcome and tools leave, up to their own width, and scroll within it when they need
   more: they never push the outcome or the tools onto a row of their own, so the canvas keeps its place. */
.cl:not([data-layout="narrow"]) .cl-toolbar { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px 10px; padding: 8px 0; }
.cl:not([data-layout="narrow"]) .cl-toolbar > :not(.cl-toolbar__row) { flex: 1 1 100%; }
.cl:not([data-layout="narrow"]) .cl-toolbar > .cl-toolbar__row--examples { flex: 1000 1 0%; max-width: max-content; min-width: min(100%, 12rem); }
.cl:not([data-layout="narrow"]) .cl-toolbar > .cl-toolbar__row--tools { flex: 1 0 auto; min-height: var(--cl-target); }
@container canvas (max-width: 1100px) {
  /* The examples speak for themselves here, so their outcome keeps their row; their group keeps its name for
     assistive technology. The A2UI control keeps its short name. */
  .cl-toolbar__label, .cl-toolbar .cl-preview-protocol__verb { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}
/* V3: on a tablet the examples' line is one row too: the examples, Select, the example's outcome and its A2UI version. */
@container canvas (min-width: 600px) {
  .cl[data-layout="narrow"] .cl-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
  .cl[data-layout="narrow"] .cl-toolbar > :not(.cl-toolbar__row) { flex: 1 1 100%; }
  .cl[data-layout="narrow"] .cl-toolbar > .cl-toolbar__row--examples { flex: 1000 1 0%; min-width: min(100%, 12rem); }
  .cl[data-layout="narrow"] .cl-toolbar > .cl-toolbar__row--tools { flex: 1 0 auto; }
}
@container canvas (max-width: 1260px) {
  /* Narrower canvases keep the view controls' icons; their names stay for assistive technology and as tooltips. */
  .cl-toolbar__view .cl-tool__text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .cl-toolbar__view .cl-tool { padding: 0; }
}
/* The Playground keeps its own toolbar head: title, version, status and the view controls, never wrapping away
   from the title. */
.cl-toolbar__head { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; grid-template-areas: "title versions status view"; align-items: center; gap: 6px; min-width: 0; }
.cl-toolbar__head .cl-title { grid-area: title; }
.cl-toolbar__versions { grid-area: versions; display: flex; align-items: center; min-width: 0; }
.cl-toolbar__status { grid-area: status; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-width: 0; }
.cl-toolbar__head .cl-toolbar__view { grid-area: view; flex-wrap: nowrap; }
@container canvas (max-width: 880px) {
  .cl-toolbar__head { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "title title view" "versions status status"; }
}
@container canvas (max-width: 480px) {
  .cl-toolbar__head { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "title title" "versions view" "status status"; gap: 6px 8px; }
}
.pg-protocol { display: flex; padding: 4px 0; }
.cl-vbar__head { display: contents; }
/* Narrow screens: the title, a short picker, the status and the one action; then the two panel buttons, which end
   the bar as they do on wider screens. They come last in the reading and Tab order, so the picker, the status and
   the primary action are the first stops after the header (AC14); on a phone-width bar they are drawn at the end
   of the first row, so a long status never pushes them onto a row of their own. */
.cl[data-layout="narrow"] .cl-vbar { padding: 4px max(16px, env(safe-area-inset-left)) 2px; gap: 4px 6px; }
.cl[data-layout="narrow"] .cl-vbar__head { display: flex; align-items: center; gap: 6px; flex: 0 1 auto; min-width: 0; }
.cl[data-layout="narrow"] .cl-vbar__panels { display: flex; gap: 6px; flex: none; }
.cl[data-layout="narrow"] .cl-vbar__end { gap: 6px; margin-left: auto; flex: none; }
/* V4: the gallery's button joins the panels' at the end of the first row (three 44 px buttons and their gaps). */
@container vbar (max-width: 560px) {
  .cl[data-layout="narrow"] .cl-vbar__head { flex: 1 0 calc(100% - 156px); order: -2; }
  .cl[data-layout="narrow"] .cl-vbar__end { order: -1; margin-left: 0; }
}
/* The status sentence gives way here too: it shares its row with the primary action whatever its length and the
   platform's text metrics (hinted text is a few pixels wider), wrapping inside its own 44 px pill, so the action
   never moves to a row of its own and the canvas never moves down by one (AC15). */
.cl[data-layout="narrow"] .cl-vbar > .cl-status { flex: 1 1 120px; max-width: max-content; }
.cl-keep { white-space: nowrap; }
.cl[data-layout="narrow"] .cl-vbar .cl-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 18px; }
.cl[data-layout="narrow"] .cl-toolbar__row--tools { flex-wrap: nowrap; }
.cl[data-layout="narrow"] .cl-toolbar__row--examples > .cl-tool { flex: none; padding: 0; }
.cl[data-layout="narrow"] .cl-toolbar__row--examples > .cl-tool .cl-tool__text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.cl[data-layout="narrow"] .cl-toolbar__row--tools .cl-preview-protocol { margin-right: 0; }
.cl-corpus-back { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
/* The approval dialog (D1.1a, item 9): modal, in the workspace's own surface and type. */
.cl-dialog { width: min(460px, calc(100vw - 32px)); padding: 16px 18px; color: var(--fg-body); background: var(--bg-1); border: 1px solid var(--line); border-top: 2px solid var(--fg-dim); border-radius: 6px; box-shadow: var(--shadow-menu); font-family: var(--sans); font-size: 14px; line-height: 1.5; }
.cl-dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
.cl-dialog h2 { font-size: 16px; margin: 0 0 8px; color: var(--fg); }
.cl-dialog ul { margin: 0 0 12px; }
/* The Agents segment, the Corpus's way back, and the Publish panel's details. */
.cl-agents { grid-column: 1 / -1; min-height: 0; overflow: auto; padding: 16px max(16px, env(safe-area-inset-left)) 32px; }
.cl-agents > * { max-width: 760px; }
/* V6d: where the page scrolls as a whole (a phone, a short window), the Agents view is not a scroller of its own, so
   its pictures mount by their distance from the window, not from a box that holds them all. */
.cl[data-frame="flow"] .cl-agents { overflow: visible; }
.cl-agents__title { font-size: 20px; margin: 0 0 4px; }
.cl-corpus-back { grid-column: 1 / -1; margin: 10px 0 0; padding: 0 max(16px, env(safe-area-inset-left)); }
.cl-reference { margin-top: 16px; border-top: 1px solid var(--line-soft); padding-top: 12px; }
.cl-reference .cl-link { display: inline-flex; align-items: center; min-height: var(--cl-target); }
.cl-approvals { margin: 8px 0; }
/* V6d: Approved for, here and in the connected Publish tab, is one labelled line per A2UI version: its label and its words
   in the list's two columns, one line under the other. (Each line's wrapper had been one cell of the two columns, so the
   lines sat side by side; in the connected tab the second was squeezed to a few characters a line.) */
.cl-approvals--lines > div { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; }
.cl-steps { list-style: decimal; padding-left: 20px; }
.cl-toolbar__row { display: flex; align-items: center; gap: 8px 10px; min-width: 0; }
.cl-toolbar__label { font-size: 12px; font-weight: 600; color: var(--fg-dim); white-space: nowrap; align-self: flex-start; line-height: var(--cl-target); }
.cl-seg { border: 0; padding: 0; margin: 0; display: inline-flex; flex-wrap: wrap; gap: 4px; align-items: center; min-width: 0; }
.cl-seg__opt { display: inline-flex; align-items: center; gap: 6px; min-height: var(--cl-target); padding: 0 8px; border: 1px solid var(--line); border-radius: 4px; font-size: 13px; cursor: pointer; white-space: nowrap; }
.cl-seg__opt input { margin: 0; width: 14px; height: 14px; accent-color: var(--fg); }
.cl-seg__opt--on { border-color: var(--fg-dim); background: var(--bg-2); color: var(--fg); }
.cl-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; padding: 3px 6px; border-radius: 999px; border: 1px solid var(--line); white-space: nowrap; color: var(--fg-body); }
.cl-pill--ok .cl-pill__icon { color: var(--green-bright); }
/* The outcome may shorten, never push the row past the screen (a phone's tools row does not wrap). */
.cl-pill { min-width: 0; }
.cl-pill__text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cl[data-layout="narrow"] .cl-toolbar__row--tools .cl-pill { flex: 0 1 auto; }
.cl-pill--bad { color: var(--err, #d9826b); border-color: color-mix(in srgb, var(--err, #d9826b) 60%, transparent); }
.cl-pill--warn { color: var(--warn, #c9a35a); border-color: color-mix(in srgb, var(--warn, #c9a35a) 60%, transparent); }
.cl-draft { position: relative; }
.cl-draft summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.3em; min-height: var(--cl-target); padding: 0 6px; border: 1px dashed var(--fg-faint); border-radius: 999px; font-size: 13px; color: var(--fg); white-space: nowrap; }
.cl-draft summary::-webkit-details-marker { display: none; }
.cl-draft summary::after { content: " ▾"; margin-left: 4px; color: var(--fg-dim); }
.cl-draft__pop { position: absolute; top: calc(100% + 6px); left: 0; z-index: 12; width: min(360px, 86vw); background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu); padding: 10px 12px; font-size: 14px; line-height: 1.5; }
.cl-draft__pop p { margin: 0 0 8px; }
.cl-draft__pop ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
.cl-draft__lead { font-weight: 600; color: var(--fg); }
.cl-toolbar__row--examples { flex-wrap: nowrap; align-items: flex-start; }
.cl-chips-wrap { position: relative; min-width: 0; flex: 1; }
/* The examples keep one row and scroll sideways within it when they need more room than it has (C2): an edge with
   more beyond it says so, a focused example is scrolled fully into view, clear of the edge, and so is the selected
   one whenever the row changes. */
.cl-chips { display: flex; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; scroll-padding-inline: 32px; overscroll-behavior-x: contain; gap: 6px; min-width: 0; padding: 2px; }
.cl-chips::-webkit-scrollbar { display: none; }
/* Wider screens: a pointer can page the examples with the edge's chevron; the keyboard moves through them with Tab. */
.cl-chips-more { position: absolute; top: 0; bottom: 0; z-index: 1; width: 36px; display: flex; align-items: center; font-size: 18px; line-height: 1; color: var(--fg); cursor: pointer; user-select: none; }
.cl-chips-more--end { right: 0; justify-content: flex-end; padding-right: 4px; background: linear-gradient(to right, transparent, var(--bg) 60%); }
.cl-chips-more--start { left: 0; padding-left: 4px; background: linear-gradient(to left, transparent, var(--bg) 60%); }
.cl-chips-more:hover { color: var(--fg); text-shadow: 0 0 1px currentColor; }
.cl-chip { flex: none; display: inline-flex; align-items: center; gap: 0.3em; font: inherit; font-size: 13px; min-height: var(--cl-target); padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--fg-body); cursor: pointer; white-space: nowrap; }
.cl-chip:hover { border-color: var(--fg-faint); }
.cl-chip--on { background: var(--fg); color: var(--bg); border-color: var(--fg); }
/* Wider screens: a little less side padding, the same height and type, so five examples and the canvas tools share
   one row with a side panel open at 1280 px. */
.cl:not([data-layout="narrow"]) .cl-chip { padding: 0 10px; }
.cl:not([data-layout="narrow"]) .cl-chips { gap: 5px; }
.cl-chip__note { opacity: 0.8; }
.cl-ok { color: var(--green-bright); }
.cl-bad { color: var(--err, #d9826b); }
.cl-warn { color: var(--warn, #c9a35a); }
p.cl-ok, p.cl-bad, p.cl-warn { font-size: 14px; line-height: 1.5; margin: 0 0 8px; }
.cl-note { font-size: 14px; line-height: 1.5; border-left: 3px solid var(--fg-faint); padding: 6px 10px; margin: 0; background: var(--bg-1); }
.cl-note--warn { border-left-color: var(--warn, #c9a35a); }
.cl-refusal code, .cl-table code, .cl-tech code { font-family: var(--mono); font-size: 13px; overflow-wrap: anywhere; }
.cl-stage { max-width: 760px; margin: 0 auto; }
.cl-stage--fit { max-width: none; }
/* V2: the stage. Below its toolbar the canvas column is one surface, derived from the workspace's own ground and ink
   (STAGE in appearance.ts) or the surround the designer chose, reaching the column's edges; the artboard sits on it as
   a sheet. Above the artboard, a line only while Select is on or something is selected. */
.cl-canvas { display: flex; flex-direction: column; }
/* The stage starts at the toolbar's edge and takes the gap the toolbar used to leave, so the artboard keeps its place. */
.cl-board { flex: 1 0 auto; margin: 0 calc(-1 * max(16px, env(safe-area-inset-left))) -24px; padding: 14px max(16px, env(safe-area-inset-left)) 32px; background: var(--cl-stage, ${STAGE}); }
.cl:not([data-layout="narrow"]) .cl-board { padding-top: 10px; }
/* Where the page flows, the workspace ends with its content: below a short composition the stage still reaches the
   window's bottom edge. A shadow, not a height, so the page grows by nothing; where the canvas scrolls by itself it
   clips the shadow, and the stage already fills it. */
.cl[data-frame="flow"] .cl-board { box-shadow: 0 50vh 0 50vh var(--cl-stage, ${STAGE}); }
/* Its line: the two texts share one cell, so the line is as tall as the taller, whichever is shown. */
.cl-board__meta { max-width: 760px; margin: 0 auto 8px; display: grid; align-items: center; font-size: 13px; line-height: 1.4; color: var(--fg-body); }
.cl-board__meta > * { grid-area: 1 / 1; }
.cl-board--fit .cl-board__meta { max-width: none; }
.cl-board__line { margin: 0; min-width: 0; overflow-wrap: anywhere; }
.cl-board__line[data-shown="false"] { visibility: hidden; }
.cl-board__key { color: var(--fg-dim); }
.cl-frame { border: 1px solid var(--line); border-radius: 4px; padding: clamp(10px, 2.2vw, 22px); color: #111; box-shadow: var(--shadow-menu); }
.cl-frame--kept { opacity: 0.55; margin-top: 8px; }
/* A wireframe on a design system's canvas takes that canvas's own text colour, not the workspace's (D1.3a remediation,
   condition 6). The wireframe renderer reads --fg, --line and --bg-1, which the workspace defines for its chrome: on the
   white shadcn/ui canvas a dark workspace's --fg drew the designer's labels at 1.2 to 1. Set on what the frame holds, so
   the frame's own edge keeps the workspace's line, and derived from the text colour the design system gives its canvas,
   so no colour is fixed here and no workspace appearance reaches the canvas. */
.cl-frame[data-design-system] > *, .cl-frame[data-astryx-canvas] > * { --fg: currentColor; --line: color-mix(in srgb, currentColor 32%, transparent); --bg-1: color-mix(in srgb, currentColor 5%, transparent); }
.cl-refusal { max-width: 760px; margin: 0 auto 12px; border: 1px solid var(--line); border-left: 4px solid var(--fg-faint); border-radius: 4px; padding: 12px 14px; background: var(--bg-1); display: grid; gap: 8px; }
.cl-refusal p { margin: 0; font-size: 14px; line-height: 1.55; }
.cl-refusal--bad { border-left-color: var(--err, #d9826b); }
.cl-refusal--warn { border-left-color: var(--warn, #c9a35a); }
.cl-refusal--neutral { border-left-color: var(--fg-dim); }
.cl-refusal__title { color: var(--fg); font-weight: 600; font-size: 15px !important; }
.cl-refusal__lead { color: var(--fg); }
.cl-refusal .cl-tool { justify-self: start; }
.cl-kept { max-width: 760px; margin: 8px auto 0; }
.cl-kept summary { cursor: pointer; font-size: 13px; color: var(--fg-dim); padding: 6px 0; min-height: var(--cl-target); display: flex; align-items: center; }
.cl-action { position: sticky; bottom: 12px; z-index: 5; display: flex; gap: 12px; align-items: center; justify-content: space-between; max-width: 760px; margin: 12px auto 0; padding: 10px 12px; border: 1px solid var(--line); border-left: 3px solid var(--fg-dim); border-radius: 4px; background: var(--bg-1); box-shadow: var(--shadow-menu); font-size: 14px; line-height: 1.5; }
.cl-action p { margin: 0; min-width: 0; }
.cl-tabs { display: flex; gap: 2px; border-bottom: 1px solid var(--line); margin: 6px 0 4px; }
/* V3 inspection: the inspector's tabs stay in view while its content scrolls, so a section reached from elsewhere (the
   Approval section from the status, a block's promotion report, the states) is read under the tab it belongs to, and
   its own heading lands just below the tabs, not under them. They stick at the panel's edge, above its 14 px padding:
   stuck inside it, the line scrolling past showed cut in half above them (V3 inspection, decision 16). A section
   reached from elsewhere stops 7 px below them: tabs 33 px tall on a desktop, 45 px on a phone. */
.cl-panel--inspector .cl-tabs { position: sticky; top: -14px; z-index: 3; background: var(--bg-1); }
#cl-approval-section, #cl-promotion-section, #cl-conversion-section, #cl-states-section { scroll-margin-top: 40px; }
.cl[data-layout="narrow"] :is(#cl-approval-section, #cl-promotion-section, #cl-conversion-section, #cl-states-section) { scroll-margin-top: 52px; }
.cl-tab { font: inherit; font-size: 14px; min-height: var(--cl-target); padding: 0 12px; background: none; border: 0; border-bottom: 2px solid transparent; color: var(--fg-dim); cursor: pointer; margin-bottom: -1px; }
.cl-tab--on { color: var(--fg); border-bottom-color: var(--fg); }
.cl-tab__flag { color: var(--err, #d9826b); }
.cl-section { padding-top: 12px; margin-top: 4px; }
.cl-section + .cl-section { border-top: 1px solid var(--line-soft); margin-top: 12px; }
.cl-text { font-size: 14px; line-height: 1.5; margin: 0 0 8px; }
.cl-plain { margin: 0; padding-left: 18px; font-size: 14px; line-height: 1.55; display: grid; gap: 3px; }
.cl-versions { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 6px; font-size: 14px; line-height: 1.5; }
.cl-versions__on { color: var(--fg); }
.cl-crumbs { font-size: 14px; color: var(--fg-dim); margin: 0; }
.cl-tech { margin-top: 16px; border-top: 1px solid var(--line); padding-top: 10px; font-size: 14px; }
.cl-tech summary { cursor: pointer; color: var(--fg-dim); font-size: 14px; min-height: var(--cl-target); display: flex; align-items: center; }
.cl-tech--inline { margin-top: 2px; border-top: 0; padding-top: 0; }
.cl-tech--inline p { font-size: 14px !important; color: var(--fg-dim); margin-top: 6px !important; }
.cl-facts { display: grid; gap: 6px; margin: 8px 0; font-size: 14px; }
.cl-facts div { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); gap: 8px; }
.cl-facts dt { color: var(--fg-dim); }
.cl-facts dd { margin: 0; overflow-wrap: anywhere; }
.cl-table { width: 100%; border-collapse: collapse; font-size: 14px; margin: 8px 0; }
.cl-table th, .cl-table td { text-align: left; padding: 5px 6px 5px 0; border-bottom: 1px solid var(--line-soft); vertical-align: top; }
.cl-table th { font-size: 12px; font-weight: 600; color: var(--fg-dim); }
.cl-empty { border: 1px dashed var(--line); border-radius: 4px; padding: 20px; margin-top: 12px; }
.cl-empty__title { color: var(--fg); font-weight: 600; margin: 0 0 4px; }
.cl-loading { color: var(--fg-dim); padding: 24px 0; }
.cl-issues { margin-top: 12px; font-size: 13px; color: var(--fg-dim); }
.cl-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@media (max-width: 899px) {
  .cl-head__next { display: none; }
  .cl-head__protocol select { min-height: 44px; }
}
/* The application bar (V1) draws the workspace's destinations and chip at every width (experimental/shell/app-bar.tsx);
   the A2UI version selector stacks on a row of its own (P2b review N2). */
@media (max-width: 720px) {
  .cl-new .af-input, .cl-new .st-btn, .cl-new .cl-tool, .cl-empty-open { min-height: 44px; }
  .cl-head__protocol { flex: 1 1 100%; min-height: 44px; }
  .cl-head__protocol select { flex: 1; min-height: 44px; }
  .cl-switched .cl-tool { min-height: 44px; }
  .cl-corpus__bar label { flex: 1 1 100%; }
  .cl-corpus__bar select { flex: 1; min-height: 44px; }
  .cl-toolbar { padding: 2px 0 4px; gap: 4px; }
  .cl-board { padding-top: 4px; }
  /* The examples' row is as tall as its 44 px targets: the room their focus ring needs is drawn over the gap. */
  .cl-chips { margin: -2px; }
  .cl-title { font-size: 18px; }
  .cl-toolbar__label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}
/* On a phone or a tablet the examples are swiped; faded edges and a chevron show there are more. Until V3 this was the
   phone's alone: a tablet's examples wrapped. V3 put a tablet's examples' line on one row, so its examples scroll too,
   and without these the Sample's last two were out of sight with nothing to say so (V3, decision 17). */
.cl[data-layout="narrow"] .cl-chips-wrap[data-more-end]::after, .cl[data-layout="narrow"] .cl-chips-wrap[data-more-start]::before { position: absolute; top: 0; bottom: 0; width: 36px; pointer-events: none; display: flex; align-items: center; font-size: 18px; color: var(--fg); }
.cl[data-layout="narrow"] .cl-chips-wrap[data-more-end]::after { content: "›"; right: 0; justify-content: flex-end; padding-right: 2px; background: linear-gradient(to right, transparent, var(--bg) 70%); }
.cl[data-layout="narrow"] .cl-chips-wrap[data-more-start]::before { content: "‹"; left: 0; z-index: 1; padding-left: 2px; background: linear-gradient(to left, transparent, var(--bg) 70%); }
@media (prefers-reduced-motion: reduce) { .cl * { transition: none !important; } }
/* Advanced authoring: Structure, canvas selection and the element inspector. Chrome only: the selection layer
   sits beside the canvas frame, so nothing inside the canvas is restyled. */
.cl-stage { position: relative; }
.cl-stage--select { cursor: crosshair; }
.cl-sel { position: absolute; pointer-events: none; border-radius: 6px; z-index: 3; }
.cl-sel--on { outline: 2px solid var(--fg); outline-offset: 0; box-shadow: 0 0 0 4px color-mix(in srgb, var(--bg) 70%, transparent); }
.cl-sel--also { outline: 1px dashed var(--fg-dim); }
.cl-sel--hover { outline: 1px solid var(--fg-dim); }
.cl-pick { position: absolute; z-index: 4; cursor: crosshair; background: transparent; }
.cl-switch { display: inline-flex; gap: 4px; margin: 8px 0 12px; }
.cl-panel__head .cl-switch { margin: 0; min-width: 0; }
/* Three views (Compositions, Structure, Agents) in the panel's width: a little tighter than elsewhere. */
.cl-panel__head .cl-switch__opt { padding: 4px 8px; font-size: 13px; white-space: nowrap; }
.cl-switch__opt { min-height: var(--cl-target); padding: 4px 12px; border: 1px solid var(--line); border-radius: 4px; background: transparent; color: var(--fg-body); font: inherit; font-size: 14px; cursor: pointer; }
.cl-switch__opt--on { background: var(--bg-2); color: var(--fg); border-color: var(--fg-dim); font-weight: 600; }
.cl-switch__opt:disabled { opacity: 0.55; cursor: not-allowed; }
/* Structure (refinement, Priority 2): one line per row, the component's icon first, content as the label, what
   it carries as small trailing glyphs, a count once on a repeat. Rows never wrap; the full name is in the tooltip
   and the accessible name. 16 px of indent per level. */
.cl-structure { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
.cl-structure__state { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cl-structure__state .cl-label { margin: 0; white-space: nowrap; }
.cl-structure__state select { flex: 1; min-width: 0; margin: 0; }
.cl-structure__note { margin: 0; font-size: 13px; }
.cl-tree, .cl-tree ul { list-style: none; margin: 0; padding: 0; }
.cl-tree__item { display: flex; align-items: center; gap: 4px; height: calc(28px * var(--cl-type, 1)); min-height: 28px; padding: 0 6px 0 calc(4px + var(--level, 0) * 16px); border-radius: 4px; cursor: pointer; font-size: 13px; color: var(--fg-body); white-space: nowrap; min-width: 0; }
.cl[data-layout="narrow"] .cl-tree__item { height: auto; min-height: 44px; }
.cl-tree__item:hover { background: var(--bg-2); }
.cl-tree__item:focus-visible { outline: 2px solid var(--fg); outline-offset: -2px; }
.cl-tree__item--on { background: var(--bg-2); color: var(--fg); box-shadow: inset 3px 0 0 var(--fg); }
.cl-tree__chev { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 16px; height: 16px; color: var(--fg-dim); border-radius: 3px; }
.cl-tree__chev .cl-icon { width: 12px; height: 12px; transition: transform 0.12s; }
.cl-tree__chev--open .cl-icon { transform: rotate(90deg); }
.cl-tree__chev--none { visibility: hidden; }
.cl-tree__chev:not(.cl-tree__chev--none):hover { background: var(--line-soft); color: var(--fg); }
.cl-tree__type { color: var(--fg-dim); }
.cl-tree__item--on .cl-tree__type { color: var(--fg); }
.cl-tree__label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.cl-tree__label--name { color: var(--fg); font-weight: 600; }
.cl-tree__item--group .cl-tree__label { font-style: italic; }
.cl-tree__marks { display: inline-flex; gap: 2px; color: var(--fg-dim); flex: none; }
.cl-tree__marks .cl-icon { width: calc(12px * var(--cl-type, 1)); height: calc(12px * var(--cl-type, 1)); }
.cl-tree__count { flex: none; }
.cl-keys { font-size: 12px; color: var(--fg-dim); }
.cl-keys summary { cursor: pointer; min-height: var(--cl-target); display: flex; align-items: center; }
.cl-keys__list { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; margin: 4px 0 0; font-size: 12px; }
.cl-keys__list dt { font-weight: 600; color: var(--fg-body); white-space: nowrap; }
.cl-keys__list dd { margin: 0; }
/* Arrow-key help is for keyboards: touch screens do not show it. */
@media (pointer: coarse) { .cl-keys { display: none; } }
.cl-tree__badge, .cl-tree__count, .cl-src { font-size: 12px; padding: 0 6px; border: 1px solid var(--line); border-radius: 999px; color: var(--fg-dim); white-space: nowrap; }
.cl-element__head { margin: 8px 0; }
.cl-element__title { font-size: 16px; font-weight: 600; color: var(--fg); margin: 0; }
.cl-element__kind { margin: 2px 0 0; font-size: 13px; line-height: 1.4; color: var(--fg-dim); }
.cl-element__summary { font-weight: 400; color: var(--fg-body); }
.cl-trail { font-size: 14px; color: var(--fg-dim); display: flex; flex-wrap: wrap; align-items: center; gap: 2px; }
.cl-trail .cl-link { min-height: 24px; }
.cl-kv { display: grid; grid-template-columns: minmax(80px, max-content) 1fr; gap: 4px 12px; margin: 0 0 8px; font-size: 14px; }
.cl-kv dt { color: var(--fg-dim); }
.cl-kv dd { margin: 0; color: var(--fg-body); overflow-wrap: anywhere; }
.cl-form { display: grid; gap: 4px; }
.cl-form__title { font-size: 14px; font-weight: 600; color: var(--fg); margin: 12px 0 4px; }
.cl-form__pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cl-check { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 2px 8px; min-height: var(--cl-target); font-size: 14px; }
.cl-check input { width: 18px; height: 18px; margin: 0; accent-color: var(--fg); }
.cl-check .cl-field__hint { grid-column: 2; margin: 0; }
.cl-payload { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 6px; }
.cl-payload__row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; font-size: 14px; }
.cl-payload__key { font-family: var(--mono); font-size: 13px; color: var(--fg); min-width: 64px; }
.cl-payload__source { display: inline-flex; flex-wrap: wrap; gap: 6px; flex: 1 1 160px; min-width: 0; }
.cl-payload__new { display: grid; gap: 4px; padding: 8px; border: 1px solid var(--line); border-radius: 4px; margin: 4px 0 8px; }
.cl-pre { font-family: var(--mono); font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--bg-1); border: 1px solid var(--line-soft); border-radius: 4px; padding: 8px; margin: 8px 0 0; }
/* Visual template editing: Structure's editing controls, the content parts editor, and identity. */
/* The Structure toolbar (Priority 3): one row, three groups, kept in view while the tree scrolls. */
.cl-tt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; margin: 0; }
.cl-tt__row { position: sticky; top: -14px; z-index: 2; display: flex; flex-wrap: wrap; row-gap: 6px; align-items: center; gap: 4px; padding: 6px 0; background: var(--bg-1); border-bottom: 1px solid var(--line-soft); }
.cl-tt__tool { padding: 0; width: var(--cl-target); flex: none; }
.cl-tt__tool--label { width: auto; padding: 0 10px 0 8px; font-weight: 600; }
.cl-tt__tool[aria-disabled="true"] { opacity: 0.45; cursor: not-allowed; }
.cl-tt__tool--danger:not([aria-disabled="true"]):hover { border-color: var(--err, #d9826b); color: var(--err, #d9826b); }
.cl-tt__sep { width: 1px; align-self: stretch; margin: 4px 4px; background: var(--line); }
.cl-tt__extra { display: inline-flex; margin-left: auto; }
.cl-tt__extra .cl-toolbar__history { margin: 0; }
.cl[data-layout="narrow"] .cl-tt__row { flex-wrap: wrap; row-gap: 6px; }
.cl-tt__panel { display: grid; gap: 6px; border-top: 1px solid var(--line-soft); padding-top: 8px; }
/* The component picker (Priority 4): a popover beside the Structure panel, or part of the phone's sheet. */
.cl-picker { position: fixed; z-index: 40; width: min(340px, calc(100vw - 16px)); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; background: var(--bg-1); border: 1px solid var(--line); border-radius: 6px; box-shadow: var(--shadow-menu); font-size: 14px; }
.cl-picker--sheet { position: static; width: auto; box-shadow: none; border-color: var(--fg-dim); }
.cl-picker__head { display: grid; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--line-soft); }
.cl-picker__title { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 14px; font-weight: 600; color: var(--fg); min-width: 0; }
.cl-picker__title > span:first-of-type { white-space: nowrap; }
.cl-picker__target { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cl-picker__pos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; border: 1px solid var(--line); border-radius: 4px; padding: 0; margin: 0; overflow: hidden; }
.cl-picker__seg { position: relative; display: flex; align-items: center; justify-content: center; min-height: var(--cl-target); font-size: 13px; cursor: pointer; color: var(--fg-body); border-left: 1px solid var(--line); }
.cl-picker__seg:first-of-type { border-left: 0; }
.cl-picker__seg input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: inherit; }
.cl-picker__seg--on { background: var(--bg-2); color: var(--fg); font-weight: 600; }
.cl-picker__seg--off { color: var(--fg-faint); cursor: not-allowed; text-decoration: line-through; text-decoration-color: var(--line); }
.cl-picker__seg:has(input:focus-visible) { outline: 2px solid var(--green-bright); outline-offset: -2px; }
.cl-picker__why { margin: 0; font-size: 13px; line-height: 1.4; color: var(--fg-dim); }
.cl-picker__list { overflow: auto; padding: 4px 6px 8px; min-height: 0; }
.cl-picker__group { margin: 8px 6px 2px; font-size: 12px; font-weight: 600; color: var(--fg-dim); }
.cl-picker__opt { display: grid; grid-template-columns: auto auto minmax(0, 1fr); grid-template-areas: "radio icon name" "radio icon hint"; column-gap: 8px; align-items: center; padding: 6px 8px; margin-bottom: 2px; border-radius: 4px; cursor: pointer; min-height: 40px; }
.cl[data-layout="narrow"] .cl-picker__opt { min-height: 44px; }
.cl-picker__opt input { grid-area: radio; margin: 0; width: 16px; height: 16px; accent-color: var(--fg); }
.cl-picker__opt > .cl-icon { grid-area: icon; color: var(--fg-dim); }
.cl-picker__name { grid-area: name; font-weight: 600; color: var(--fg); font-size: 14px; }
.cl-picker__hint { grid-area: hint; font-size: 13px; line-height: 1.35; color: var(--fg-dim); }
.cl-picker__opt:hover, .cl-picker__opt--on { background: var(--bg-2); }
.cl-picker__opt--blocked { cursor: not-allowed; }
.cl-picker__opt--blocked .cl-picker__name { color: var(--fg-dim); font-weight: 500; }
.cl-picker__opt--blocked > .cl-icon, .cl-picker__opt--blocked input { opacity: 0.45; }
/* A reason why something cannot go here stays at full reading contrast; only the option itself is muted. */
.cl-picker__reason { color: var(--fg-body); }
.cl-picker__foot { display: grid; gap: 6px; padding: 10px 12px; border-top: 1px solid var(--line-soft); }
.cl-picker__foot .cl-dim { margin: 0; font-size: 13px; }
/* A reason why something cannot go here stays at full reading contrast; only the option itself is muted. */
.cl-tt__why { color: var(--fg-dim); font-size: 13px; }
.cl-tt__status { margin: 0; font-size: 13px; line-height: 1.4; color: var(--green-bright); }
.cl-tt__status--bad { color: var(--err, #d9826b); }
/* The removal confirmation is its own block inside the tools, never wider than them (F16). */
.cl-tt__confirm { display: grid; gap: 8px; border-top: 2px solid var(--fg-dim); padding-top: 8px; min-width: 0; overflow-wrap: anywhere; }
.cl-tt__title { margin: 0; font-size: 14px; font-weight: 600; color: var(--fg); }
.cl-tt__actions { display: flex; flex-wrap: wrap; gap: 8px; }
.cl-tt__actions .cl-tool { white-space: normal; text-align: left; max-width: 100%; }
/* A state's Remove… and the button that then removes never share columns (F-5; INSPECTOR-SAFETY.md IS-D1): the panel and
   the page scroll the confirmation up or down only, so a second press where Remove… was meets "Keep it" or nothing.
   Remove… stays at the end of its row, wrapped or not; the last column, "Keep it"'s, is at least as wide as Remove…. */
.cl-states__remove { margin-inline-start: auto; }
.cl-states__confirm { display: grid; grid-template-columns: minmax(0, 1fr) minmax(6.5em, auto); gap: 8px; align-items: start; }
.cl-states__confirm .cl-tool { white-space: normal; text-align: left; max-width: 100%; justify-self: end; }
.cl-states__confirm .cl-tool--danger { justify-self: start; }
/* The same for Withdraw approval… and Restore approval…, which their confirmations replace (IS-RL-1, IS-RL-7;
   INSPECTOR-SAFETY.md IW-D1, IX-D1): each stands at the end of its own row, and the last column, the safe button's, is
   wider than it (146 and 134 px at 13 px). Opened from elsewhere, the two buttons may change over (confirm-place.ts). */
.cl-withdraw { display: flex; width: fit-content; margin-inline-start: auto; }
.cl-withdraw__confirm { display: grid; grid-template-columns: minmax(0, 1fr) minmax(12em, auto); gap: 8px; align-items: start; font-size: 13px; }
.cl-withdraw__confirm .cl-tool { white-space: normal; text-align: left; max-width: 100%; justify-self: end; }
.cl-withdraw__confirm .cl-tool--danger { justify-self: start; }
.cl-withdraw__confirm .cl-tool--primary { justify-self: start; }
.cl-withdraw__confirm[data-swapped] { grid-template-columns: minmax(12em, auto) minmax(0, 1fr); }
.cl-withdraw__confirm[data-swapped] .cl-tool:first-child { order: 1; justify-self: end; }
.cl-withdraw__confirm[data-swapped] .cl-tool:last-child { justify-self: start; }
.cl-parts { border: 1px solid var(--line-soft); border-radius: 6px; padding: 8px; margin: 0 0 10px; display: grid; gap: 6px; min-width: 0; }
.cl-parts__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.cl-parts__row { display: flex; gap: 6px; align-items: center; min-width: 0; }
.cl-parts__row .cl-input { flex: 1 1 auto; min-width: 0; }
.cl-parts__add { display: flex; flex-wrap: wrap; gap: 6px; }
.cl-parts__row--wrap { flex-wrap: wrap; }
/* Workspace appearance (T4): labels follow the chosen case, and the canvas may sit on its own surround. With the
   default choices these compute to exactly what they were before. */
.cl-label, .cl-toolbar__label, .cl-table th, .cl-field__label, .cl-crumbs { text-transform: var(--cl-label-transform, none); letter-spacing: var(--cl-label-tracking, 0); }
.cl-stage { background: var(--cl-surround, transparent); padding: var(--cl-surround-pad, 0); border-radius: 8px; }
`) +
  // The canvas is not part of the workspace: it keeps the size it inherited before any workspace choice existed, and
  // no choice reaches inside it. Outside the scaling above on purpose. composer-appearance.spec.ts holds this.
  `
.cl-frame { font-size: 14px; --cl-type: 1; --cl-space: 1; --cl-label-transform: none; --cl-label-tracking: 0; }
`;

/**
 * The workspace choices (T4) as CSS: every font size scales with --cl-type and every plain length of padding, gap
 * and margin with --cl-space. Both default to 1, so the computed styles are exactly the ones written. Minimum target
 * sizes (min-height) are deliberately left alone: density never shrinks a control below D0.1's floors.
 */
function withWorkspaceChoices(css: string): string {
  return css
    .replace(/font-size: (\d+(?:\.\d+)?)px/g, "font-size: calc($1px * var(--cl-type, 1))")
    .replace(/\b(padding|gap|margin)(-(?:top|bottom|left|right|block|inline))?: ([^;{}!]+)(!important)?;/g, (m, prop: string, side: string | undefined, value: string, important: string | undefined) =>
      /^(?:\d+(?:\.\d+)?px|0)(?:\s+(?:\d+(?:\.\d+)?px|0|auto))*$/.test(value.trim())
        ? `${prop}${side ?? ""}: ${value.trim().replace(/(\d+(?:\.\d+)?)px/g, "calc($1px * var(--cl-space, 1))")}${important ? " !important" : ""};`
        : m,
    );
}
