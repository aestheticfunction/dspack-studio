/**
 * V4: what Build offers before anything has been made — starting points a designer can recognise, drawn from the
 * design system itself, never invented.
 *
 * - A screen starter is one of the design system's own worked examples: the one a build for that purpose replays when
 *   no model is connected (`scriptedReplaySource`), so the picture on the card is exactly what the replay produces.
 *   Starting one runs the ordinary build with that example's own brief and purpose; nothing about the build changes.
 * - A journey starter is a short outline written in advance for one packaged design system: a name, a goal, and
 *   steps that each name one of that system's purposes. Choosing one fills the flow composer with that outline, marked
 *   as written in advance (no model call), for the designer to edit before anything is built. A journey is offered
 *   only when every one of its purposes is in the project's contract. Each step's purpose is one whose replay can be
 *   drawn (build-starters.test.ts), so a journey built without a model runs to its end.
 */
import { replayLabel, scriptedReplaySource, type FlowPlan } from "@dspack-studio/composer-core";

type ContractLike = { intents?: unknown; examples?: unknown };
type ExampleLike = { id?: unknown; intent?: unknown; name?: unknown; prompt?: unknown; description?: unknown; surface?: unknown };

export interface ScreenStarter {
  /** The purpose (contract intent) the build is held to. */
  intent: string;
  /** The purpose's own name in the contract, e.g. "Overlay task". */
  intentName: string;
  /** What the screen is for, in a designer's words (V4.1, K3), e.g. "A short task over the page"; else the purpose's name. */
  subtitle: string;
  /** The worked example's id: the sample a replay names. */
  exampleId: string;
  /** The worked example's name, e.g. "Invite teammates dialog". */
  name: string;
  /** The brief the build is given: the example's own prompt, else its name. */
  prompt: string;
  /** The surface a replay plays (the card's picture). */
  surface: unknown;
}

const intentsOf = (contract: ContractLike | null | undefined): Array<{ id: string; name: string }> =>
  (Array.isArray(contract?.intents) ? (contract!.intents as Array<Record<string, unknown>>) : [])
    .filter((i) => typeof i.id === "string" && i.id)
    .map((i) => ({ id: i.id as string, name: typeof i.name === "string" && i.name.trim() ? i.name : (i.id as string) }));

/**
 * V4.1 (K3): each packaged purpose in a designer's words, and the order starters are offered in: something to make
 * first, what removes things last. A purpose not listed here (a connected repository's own) keeps its contract name and
 * its place in the contract's order, after these and before anything destructive.
 */
const PLAIN: ReadonlyArray<readonly [intent: string, words: string]> = [
  ["overlay-task", "A short task over the page"],
  ["data-collection", "Ask for a few details"],
  ["structured-input", "A form to fill in and submit"],
  ["scheduling", "Choose a time"],
  ["record-detail", "One record, shown whole"],
  ["record-collection", "A list to scan and act on"],
  ["transactional-review", "Compare, then choose"],
  ["structured-editing", "Edit something made of parts"],
  ["preference-settings", "Settings that apply as you change them"],
  ["panel-navigation", "One screen, several panels"],
  ["supplementary-detail", "Help beside the work"],
  ["status-feedback", "How an operation went"],
  ["wayfinding", "Where you are, and the way back"],
  ["loading-state", "While content loads"],
];
const DESTRUCTIVE = "destructive-action";
const plainWords = new Map<string, string>([...PLAIN, [DESTRUCTIVE, "Confirm before something is lost"]]);
const rank = (intent: string) => (intent === DESTRUCTIVE ? PLAIN.length + 2 : (PLAIN.findIndex(([id]) => id === intent) + 1 || PLAIN.length + 1));

/**
 * V6b: the order Home offers examples in, by purpose, as V4.1 (K3) ordered starters: something to make first, anything
 * destructive last. Purposes of equal rank keep the order they came in (Array.prototype.sort is stable).
 */
export const byOfferOrder = (a: { intent: string }, b: { intent: string }) => rank(a.intent) - rank(b.intent);

/** One starter per purpose that has a worked example: something to make first, anything destructive last (V4.1, K3). */
export function screenStarters(contract: ContractLike | null | undefined): ScreenStarter[] {
  const examples = (Array.isArray(contract?.examples) ? contract!.examples : []) as ExampleLike[];
  const out: ScreenStarter[] = [];
  for (const intent of intentsOf(contract)) {
    const source = scriptedReplaySource(examples, intent.id);
    if (!source || !source.id || !source.example.surface) continue;
    const name = replayLabel(source);
    out.push({ intent: intent.id, intentName: intent.name, subtitle: plainWords.get(intent.id) ?? intent.name, exampleId: source.id, name, prompt: source.prompt ?? name, surface: source.example.surface });
  }
  // A stable sort: purposes of equal rank keep the contract's order.
  return out.sort(byOfferOrder);
}

export interface JourneyStarter {
  id: string;
  /** The packaged design system it was written for. */
  reference: "shadcn" | "astryx";
  name: string;
  /** One line for the card. */
  summary: string;
  /** The whole journey in words: what the flow composer's goal field is filled with. */
  goal: string;
  steps: Array<{ title: string; goal: string; intent: string }>;
}

export const JOURNEY_REASON = "The starter’s own outline, written in advance: no model call. Edit the steps before you build.";

export const JOURNEYS: readonly JourneyStarter[] = [
  {
    id: "teammate-onboarding",
    reference: "shadcn",
    name: "Bring a teammate on board",
    summary: "An invitation, their notifications, then the project they join.",
    goal: "Invite a teammate by email. Let them choose how they hear about changes. Show them the project they have joined, with its overview, activity and access.",
    steps: [
      { title: "Invite a teammate", goal: "a dialog for inviting teammates to the workspace", intent: "overlay-task" },
      { title: "Notification settings", goal: "a settings panel for notification preferences", intent: "preference-settings" },
      { title: "The project", goal: "a project workspace with tabs for overview, activity, and access", intent: "panel-navigation" },
    ],
  },
  {
    id: "close-project",
    reference: "shadcn",
    name: "Close a project",
    summary: "Review the project, then delete it with a confirmation.",
    goal: "Open the project to review its overview, activity and access. Delete the project, with a confirmation step.",
    steps: [
      { title: "Project overview", goal: "a project workspace with tabs for overview, activity, and access", intent: "panel-navigation" },
      { title: "Delete the project", goal: "a danger zone panel for deleting a project, with a confirmation step", intent: "destructive-action" },
    ],
  },
  {
    id: "order-follow-up",
    reference: "shadcn",
    name: "Follow up an order",
    summary: "An order, the customer behind it, and the import that brought it in.",
    goal: "Read a customer's order. See the customer's context beside it. Check the status of the import that brought it in.",
    steps: [
      { title: "Order detail", goal: "the detail view for a single customer order", intent: "record-detail" },
      { title: "Customer context", goal: "a side panel showing customer context next to a support ticket", intent: "supplementary-detail" },
      { title: "Import status", goal: "a panel showing the status of a running customer import", intent: "status-feedback" },
    ],
  },
  {
    id: "plan-and-call",
    reference: "astryx",
    name: "Choose a plan and book a call",
    summary: "Compare plans, sign up, then pick a time.",
    goal: "Compare the available plans and choose one. Sign up with a name and email. Book a consultation time.",
    steps: [
      { title: "Compare plans", goal: "compare the available plans and choose one", intent: "transactional-review" },
      { title: "Sign up", goal: "a signup form asking for name and email, with a clear call to action", intent: "data-collection" },
      { title: "Book a call", goal: "a screen to book a consultation time", intent: "scheduling" },
    ],
  },
  {
    id: "wind-down",
    reference: "astryx",
    name: "Wind down a project",
    summary: "Triage what is still open, then delete the project.",
    goal: "Triage the support tickets that are still open. Then delete the project, with a confirmation.",
    steps: [
      { title: "Open tickets", goal: "a triage view of open support tickets with status and priority", intent: "record-collection" },
      { title: "Delete the project", goal: "a screen to delete a project", intent: "destructive-action" },
    ],
  },
];

/** The journeys written for this design system whose every purpose the contract has. */
export function journeyStarters(referenceId: string | null | undefined, contract: ContractLike | null | undefined): JourneyStarter[] {
  const have = new Set(intentsOf(contract).map((i) => i.id));
  return JOURNEYS.filter((j) => j.reference === referenceId && j.steps.every((s) => have.has(s.intent)));
}

/** The outline a journey starter puts in the flow composer: marked as written in advance, never as a model's. */
export function journeyPlan(journey: JourneyStarter): FlowPlan {
  return { name: journey.name, steps: journey.steps.map((s) => ({ ...s })), reason: JOURNEY_REASON, source: "scripted" };
}
