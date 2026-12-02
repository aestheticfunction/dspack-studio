/**
 * Reference task 2: Convert an estimate to a project (experimental, synthetic). An enterprise journey of a different
 * shape from a purchase: review a business record and its approval status, configure what will be created, confirm
 * a conversion that creates something, and receive a synthetic creation outcome.
 *
 * Its compositions (Estimate review, Project setup, Conversion review) are packaged drafts: a person runs their checks
 * and approves them in the Library before an agent can use them. Nothing here approves anything.
 */
import type { Conditions, ScriptedTask, ToolRecord } from "./planning";

type Json = Record<string, any>;

export interface Estimate {
  id: string;
  title: string;
  client: string;
  total: string;
  status: "Approved" | "Awaiting approval" | "Converted";
  validUntil: string;
  preparedBy: string;
}

/** Synthetic estimates. Nothing here is real. */
export const ESTIMATES: Estimate[] = [
  { id: "E-1042", title: "Harbor Clinic fit-out", client: "Harbor Clinic", total: "€48,200", status: "Approved", validUntil: "2027-02-28", preparedBy: "Estimating team" },
  { id: "E-1043", title: "Riverside office move", client: "Riverside Partners", total: "€12,900", status: "Approved", validUntil: "2027-03-15", preparedBy: "Estimating team" },
  { id: "E-1051", title: "Warehouse lighting retrofit", client: "Northgate Logistics", total: "€31,450", status: "Awaiting approval", validUntil: "2027-01-31", preparedBy: "Estimating team" },
  { id: "E-1060", title: "Café terrace extension", client: "Mill Street Café", total: "€9,800", status: "Converted", validUntil: "2026-12-31", preparedBy: "Estimating team" },
];
/** Projects that already exist (synthetic): a new project may not reuse their names. */
export const EXISTING_PROJECTS = ["Café terrace extension", "Riverside office move"];

const listItem = (e: Estimate) => ({ id: e.id, title: e.title, client: e.client, total: e.total, status: e.status });
const summaryOf = (e: Estimate) => ({ id: e.id, title: e.title, client: e.client, total: e.total });
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The project a run started midway uses (synthetic): it starts on the 1st of the month after next. */
export function defaultProject(today: Date) {
  return { name: "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 2, 1))) };
}


const lookupTool = (e: Estimate, synthetic = false): ToolRecord => ({ name: "get_estimate", input: { estimateId: e.id }, output: { estimateId: e.id, status: e.status }, summary: `get_estimate returned ${e.id}, ${e.status.toLowerCase()}${synthetic ? " (a synthetic prerequisite for a run started midway)" : ""}.`, ok: true });

export const ESTIMATE_TASK: ScriptedTask = {
  id: "convert-estimate",
  version: 1,
  title: "Convert an estimate to a project",
  purpose: "Review an approved estimate, set up the project it becomes, and confirm a simulated conversion.",
  phrases: ["convert an estimate", "convert estimate", "convert an estimate to a project"],
  start: "estimate",
  steps: {
    estimate: { select: "fixed", composition: "estimate-review", title: "Estimate review", data: ["estimates", "selection", "blocker"], actions: [{ name: "choose", sends: ["estimateId"] }, { name: "continue", sends: ["estimateId"] }, { name: "back" }] },
    configure: {
      select: "capability",
      suggest: "project-setup",
      title: "Project setup",
      data: ["estimate", "errors"],
      inputs: [{ name: "projectName" }, { name: "owner" }, { name: "startDate" }],
      actions: [{ name: "review", carries: ["projectName", "owner", "startDate"] }, { name: "back" }],
    },
    confirm: { select: "fixed", composition: "conversion-review", title: "Conversion review", data: ["estimate", "project"], actions: [{ name: "convert", sends: ["estimateId"], consequential: true }, { name: "edit" }, { name: "cancel" }] },
  },
  preconditions: [
    { id: "estimate-approved", text: "The estimate is approved and has not been converted." },
    { id: "project-valid", text: "The project has a new name, an owner and a start date that is not in the past." },
  ],
  tools: [
    { name: "list_estimates", purpose: "List the estimates a person can act on.", reads: [], returns: ["estimates"] },
    { name: "get_estimate", purpose: "Read one estimate's business details and approval status.", reads: ["estimateId"], returns: ["estimateId", "status"] },
    { name: "check_project", purpose: "Check a proposed project's name and start date.", reads: ["projectName", "owner", "startDate"], returns: ["valid"] },
    { name: "convert_estimate", purpose: "Create the project from the estimate (simulated).", reads: ["estimateId", "idempotencyKey"], returns: ["estimateId", "projectId"] },
  ],
  conditions: [
    {
      id: "lookup",
      label: "Estimate lookup",
      options: [
        { id: "normal", label: "As expected", detail: "The estimate's details and status are returned." },
        { id: "unexpected-next", label: "The list instead of the estimate", detail: "Reviewing an estimate returns the list again." },
        { id: "unacceptable-data", label: "Data the screen cannot accept", detail: "The estimate's details break the composition's own data rules." },
      ],
    },
    {
      id: "outcome",
      label: "Conversion outcome",
      options: [
        { id: "normal", label: "Succeeds", detail: "The simulated project is created from this estimate." },
        { id: "fails", label: "Fails", detail: "The simulated conversion fails; trying again is safe." },
        { id: "unknown", label: "Unknown", detail: "The simulated tool cannot say; the outcome waits to be reconciled." },
        { id: "pending", label: "Stays pending", detail: "No outcome yet; a second press is refused." },
        { id: "wrong-entity", label: "Converts a different estimate", detail: "Reports success, for another estimate than the one confirmed." },
      ],
    },
  ],
  consequential: { action: "convert", tool: "convert_estimate", noun: "conversion" },
  recovery: { cancel: ["cancel"], afterFailure: "new-confirmation" },
  completion: {
    entity: "estimate",
    requirements: [
      { id: "reviewed", kind: "tool", tool: "get_estimate", where: { status: "Approved" }, entity: "estimateId", text: "The approved estimate was reviewed in this run" },
      { id: "configured", kind: "action", step: "configure", action: "review", carries: ["projectName", "owner", "startDate"], text: "The project's name, owner and start date were provided" },
      { id: "validated", kind: "tool", tool: "check_project", where: { valid: true }, text: "The project details were checked and accepted" },
      { id: "confirmed", kind: "action", step: "confirm", action: "convert", entity: "estimateId", text: "The conversion of that estimate was confirmed" },
      { id: "created", kind: "commitment", action: "convert", tool: "convert_estimate", entity: "estimateId", text: "The project was created from that estimate" },
    ],
  },
  wording: {
    greeting: "Which estimate should become a project? Review one to see its details.",
    simulated: "Simulated · nothing is created",
    fixtures: `Estimates: E-1042 and E-1043 approved · E-1051 awaiting approval · E-1060 already converted · existing project names: ${EXISTING_PROJECTS.join(", ")}`,
  },

  entry(step, memory, today) {
    if (step === "estimate") return { data: { estimates: ESTIMATES.map(listItem) }, say: this.wording.greeting, prerequisites: [] };
    const e = ESTIMATES[0]!;
    memory.estimate = e;
    if (step === "configure") return { data: { estimate: summaryOf(e) }, say: `You started on project setup, so I used the approved estimate ${e.id}. Name the project, then choose its owner and start date.`, prerequisites: [lookupTool(e, true)] };
    if (step === "confirm") {
      memory.project = defaultProject(today);
      return { data: { estimate: summaryOf(e), project: memory.project }, say: `You started on the review, so I used ${e.id} and a sample project. Check it, then convert or change the details.`, prerequisites: [lookupTool(e, true), { name: "check_project", input: { ...memory.project }, output: { valid: true }, summary: "check_project accepted a sample project (a synthetic prerequisite).", ok: true }] };
    }
    return null;
  },

  respond(e, memory, conditions: Conditions, today) {
    const lookup = conditions.lookup ?? "normal";
    const list = { estimates: ESTIMATES.map(listItem) };
    const est = memory.estimate as Estimate | undefined;
    switch (`${e.step}:${e.action}`) {
      case "estimate:choose": {
        const found = ESTIMATES.find((x) => x.id === String(e.payload.estimateId));
        if (!found) return { say: { text: "That estimate is not in the list. Please choose again.", tone: "warn" } };
        if (lookup === "unexpected-next") return { tool: { name: "get_estimate", input: { estimateId: found.id }, summary: "get_estimate returned the list again (simulated unexpected data).", ok: false }, next: { step: "estimate", data: list }, say: { text: "I could not open that estimate. Please choose again.", tone: "warn" } };
        if (lookup === "unacceptable-data") {
          const broken = { ...found, validUntil: "" };
          return { tool: { name: "get_estimate", input: { estimateId: found.id }, summary: "get_estimate returned details with no validity date (simulated unacceptable data).", ok: false }, next: { step: "estimate", data: { ...list, selection: broken } }, refused: () => ({ text: "I could not show that estimate: what I received did not fit the screen. Please choose again.", tone: "warn" }) };
        }
        const tool = lookupTool(found);
        if (found.status !== "Approved") {
          const why = found.status === "Converted" ? "This estimate has already been converted to a project." : "Only an approved estimate can be converted. This one is awaiting approval.";
          memory.estimate = undefined;
          return { tool, precondition: { id: "estimate-approved", text: `${found.id}: ${why}` }, next: { step: "estimate", data: { ...list, selection: found, blocker: why } }, say: { text: `${found.id} cannot be converted: ${why.charAt(0).toLowerCase()}${why.slice(1)} Choose an approved estimate.`, tone: "warn" } };
        }
        memory.estimate = found;
        return { tool, next: { step: "estimate", data: { ...list, selection: found } }, say: { text: `Check the details of ${found.id}, then set up the project.` } };
      }
      case "estimate:back":
        return { next: { step: "estimate", data: list }, say: { text: "Here are the estimates again." } };
      case "estimate:continue": {
        if (!est || est.id !== String(e.payload.estimateId) || est.status !== "Approved") return { say: { text: "Only the approved estimate you reviewed can be converted. Review it again.", tone: "warn" }, next: { step: "estimate", data: list } };
        return { next: { step: "configure", data: { estimate: summaryOf(est) } }, say: { text: "Name the project, then choose its owner and start date." } };
      }
      case "configure:back":
        return est ? { next: { step: "estimate", data: { ...list, selection: est } }, say: { text: `Back to ${est.id}.` } } : { next: { step: "estimate", data: list }, say: { text: "Here are the estimates again." } };
      case "configure:review": {
        if (!est) return { next: { step: "estimate", data: list }, say: { text: "Choose an estimate first.", tone: "warn" } };
        const project = { name: (e.values.projectName ?? "").trim(), owner: (e.values.owner ?? "").trim(), startDate: (e.values.startDate ?? "").trim() };
        const errors: string[] = [];
        if (EXISTING_PROJECTS.some((p) => p.toLowerCase() === project.name.toLowerCase())) errors.push(`A project named “${project.name}” already exists. Choose another name.`);
        if (project.startDate < iso(today)) errors.push("The start date cannot be in the past.");
        const tool: ToolRecord = { name: "check_project", input: { ...project }, output: { valid: errors.length === 0 }, summary: errors.length ? `check_project rejected the project: ${errors.length === 1 ? "one problem" : `${errors.length} problems`}.` : "check_project accepted the project.", ok: errors.length === 0 };
        if (errors.length) return { tool, precondition: { id: "project-valid", text: errors.join(" ") }, next: { step: "configure", data: { estimate: summaryOf(est), errors } }, say: { text: `The project needs another look: ${errors.join(" ")}`, tone: "warn" } };
        memory.project = project;
        return { tool, next: { step: "confirm", data: { estimate: summaryOf(est), project } }, say: { text: "Check the conversion, then convert, change the details or cancel." } };
      }
      case "confirm:edit":
        return est ? { next: { step: "configure", data: { estimate: summaryOf(est) } }, say: { text: "Change the project details." } } : { say: { text: "Choose an estimate first.", tone: "warn" } };
      case "confirm:cancel":
        return { cancel: { text: "Cancelled. Nothing was converted." } };
      case "confirm:convert": {
        const outcome = conditions.outcome ?? "normal";
        const status = outcome === "fails" ? "failed" : outcome === "unknown" ? "unknown" : outcome === "pending" ? "pending" : "succeeded";
        const requested = String(e.payload.estimateId);
        const converted = outcome === "wrong-entity" ? (ESTIMATES.find((x) => x.id !== requested && x.status === "Approved")?.id ?? "E-0000") : requested;
        if (status === "succeeded") memory.created = { estimateId: converted, projectId: "P-2201" };
        return {
          tool: { name: "convert_estimate", input: { estimateId: requested }, ...(status === "succeeded" ? { output: { estimateId: converted, projectId: "P-2201" } } : {}), summary: status === "pending" ? "convert_estimate has no outcome yet (simulated)." : status === "succeeded" ? `convert_estimate created project P-2201 from ${converted} (simulated; nothing was created).` : `convert_estimate reported ${status} (simulated).`, ok: status === "succeeded" },
          commit: { outcome: status },
        };
      }
      default:
        return { say: { text: "I have no scripted answer to that.", tone: "warn" } };
    }
  },

  outcome(memory) {
    const p = memory.project as Json | undefined;
    const c = memory.created as Json | undefined;
    return { title: "Project created (simulated)", lines: [p ? `${p.name} · owner ${p.owner} · starts ${p.startDate}` : "The project", c ? `From estimate ${c.estimateId}, project ${c.projectId}.` : "", "Nothing was created anywhere."].filter(Boolean) };
  },

  retry(memory) {
    const e = memory.estimate as Estimate | undefined;
    return e && memory.project ? { step: "confirm", data: { estimate: summaryOf(e), project: memory.project } } : null;
  },

  resume(step, state, memory) {
    const e = memory.estimate as Estimate | undefined;
    if (step === "estimate") return { estimates: ESTIMATES.map(listItem), ...(state !== "list" && e ? { selection: e } : {}) };
    if (step === "configure") return e ? { estimate: summaryOf(e) } : {};
    return e && memory.project ? { estimate: summaryOf(e), project: memory.project } : {};
  },
};
