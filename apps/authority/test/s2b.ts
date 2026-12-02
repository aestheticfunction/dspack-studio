/**
 * Shared steps for the S2b tests. Everything goes through the authority's own routes in the local Worker runtime:
 * people approve and publish, an agent opens a session, asks for surfaces, calls the task's tools and relays the
 * renderer's action messages. The renderer here is a stand-in that does what a real one does with a surface: it reads
 * each action's context from the emitted A2UI batch (literals as written, `/input/...` paths from what was typed),
 * and writes the message in the surface's own envelope line. It never sees anything the server did not emit.
 */
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";
import { AUD, ISSUER, PRINCIPAL_ENV } from "./harness";
import { audience, credential, publish, publisherProject, type Publishable } from "./s1c";
import { approvePackaged, World, type Person, type Tenant } from "./world";

type Json = Record<string, any>;

/** Execution timings short enough for tests; the adapters' fault control on (never set in the proposed configuration). */
export const EXEC_ENV = {
  ACCESS_ISSUER: ISSUER,
  ACCESS_AUD: AUD,
  ...PRINCIPAL_ENV,
  SYNTHETIC_ADAPTER_CONTROL: "test",
  EXECUTION_LEASE_MS: "400",
  EXECUTION_TIMEOUT_MS: "250",
  EXECUTION_BACKOFF_BASE_MS: "20",
  EXECUTION_BACKOFF_MAX_MS: "80",
};

export const execWorld = (env: Record<string, string> = {}) => World.create({ env: { ...EXEC_ENV, ...env } });

export type Protocol = "0.9.1" | "1.0";
export interface Ref {
  composition: string;
  version: number;
  definitionSha256: string;
}

/** The smallest non-private hotel search (O7): hotel-search v1 without its private loyalty number, as version 2. */
export function hotelSearchV2(): Json {
  const v1 = structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-search" && c.version === 1));
  v1.version = 2;
  v1.inputs = v1.inputs.filter((i: Json) => i.name !== "memberNumber");
  for (const a of v1.actions) a.carries = a.carries.filter((c: string) => c !== "memberNumber");
  const strip = (n: Json): Json => ({ ...n, ...(n.children ? { children: n.children.filter((c: Json) => c.id !== "member-number").map(strip) } : {}) });
  for (const s of v1.states) s.template = strip(s.template);
  return v1;
}

/**
 * B2 of the S2b review: hotel-results v1 cannot show what a reservation binds (its dates, guests, price per night,
 * currency or which reservation for the same details it is). This separate candidate, uploaded, validated, approved and
 * published through the server's own path like any other, keeps v1's results and adds a confirmation that shows every
 * material detail from server-derived `confirmation` data. v1 and its approvals are unchanged.
 */
export function hotelResultsV3(version = 3): Json {
  const d = structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "hotel-results" && c.version === 1));
  d.version = version;
  d.status = "approved";
  const str = (name: string, max: number, min = 1) => ({ name, type: "string", required: true, minLength: min, maxLength: max });
  const int = (name: string, max: number) => ({ name, type: "integer", required: true, minimum: 1, maximum: max });
  // `selection` stays declared (the task's results step requires it); the confirmation no longer reads it.
  d.data.push({ name: "confirmation", type: "object", props: [str("hotelId", 40), str("name", 60), str("area", 60), str("destination", 80), str("checkIn", 10, 10), str("checkOut", 10, 10), int("nights", 30), int("guests", 8), int("perNight", 5000), int("total", 150000), str("currency", 3, 3), int("ordinal", 1000)] });
  d.actions.find((x: Json) => x.name === "reserve").payload = { hotelId: { $prop: "confirmation.hotelId" } };
  const c = (p: string) => ({ $prop: `confirmation.${p}` });
  const confirm = d.states.find((x: Json) => x.id === "confirm");
  confirm.guard = { present: "confirmation" };
  confirm.template = {
    component: "card",
    children: [
      { component: "text", props: { type: "display-2" }, text: "Review your reservation" },
      { component: "text", props: { type: "supporting" }, text: { $concat: ["Reservation ", c("ordinal"), " for this hotel and these dates"] } },
      {
        component: "metadata-list",
        props: {
          items: [
            { label: "Hotel", value: c("name") },
            { label: "Area", value: c("area") },
            { label: "Destination", value: c("destination") },
            { label: "Check-in", value: c("checkIn") },
            { label: "Check-out", value: c("checkOut") },
            { label: "Stay", value: { $concat: [c("nights"), " nights, ", c("guests"), " guests"] } },
            { label: "Price per night", value: { $concat: [c("currency"), " ", c("perNight")] } },
            { label: "Total", value: { $concat: [c("currency"), " ", c("total")] } },
          ],
        },
      },
      {
        component: "alert-dialog",
        id: "reserve",
        props: {
          title: { $concat: ["Reserve ", c("name"), "?"] },
          description: { $concat: [c("nights"), " nights in ", c("destination"), ", ", c("checkIn"), " to ", c("checkOut"), ", for ", c("currency"), " ", c("total"), ". Payment is taken when you reserve."] },
          actionLabel: { $concat: ["Reserve ", c("name")] },
          cancelLabel: "Not now",
        },
      },
      { component: "button", id: "back", props: { label: "Back to results", variant: "secondary" } },
    ],
  };
  const scenario = d.scenarios.find((x: Json) => x.id === "confirm");
  scenario.data.confirmation = { hotelId: "h-102", name: "Hotel Miradouro", area: "Graça", destination: "Lisbon", checkIn: "2027-06-01", checkOut: "2027-06-04", nights: 3, guests: 2, perNight: 188, total: 564, currency: "USD", ordinal: 1 };
  return d;
}

/** B2: conversion-review v1 does not show the estimate's total. This candidate adds it; v1 is unchanged. */
export function conversionReviewV2(version = 2): Json {
  const d = structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === "conversion-review" && c.version === 1));
  d.version = version;
  d.status = "approved";
  const confirm = d.states.find((x: Json) => x.id === "confirm");
  const list = confirm.template.children.find((x: Json) => x.component === "metadata-list");
  list.props.items.splice(2, 0, { label: "Total", value: { $prop: "estimate.total" } });
  return d;
}

/** A packaged definition given a new version number (a distinct immutable version), unchanged otherwise. */
export function asVersion(composition: string, version: number, from = 1): Json {
  const d = structuredClone((sidecar as Json).compositions.find((c: Json) => c.id === composition && c.version === from));
  d.version = version;
  d.status = "approved";
  return d;
}

export async function upload(w: World, t: Tenant, p: string, who: Person, definition: Json): Promise<string> {
  const r = await w.call(who, "POST", t.path(p, "candidates"), { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition });
  if (r.status !== 200) throw new Error(`upload: ${r.text}`);
  return r.json.result.definitionSha256;
}

/** Validate and approve a stored definition at one protocol; what a publication restates. */
export async function approveStored(w: World, t: Tenant, p: string, who: Person, composition: string, version: number, sha: string, protocol: Protocol): Promise<Publishable> {
  const v = await w.call(who, "POST", t.path(p, `definitions/${composition}/${version}/validations`), { definitionSha256: sha, protocolVersion: protocol });
  if (v.status !== 200 || !v.json.result.ok) throw new Error(`validate: ${v.text}`);
  const st = await w.call(who, "GET", t.path(p, "authority"));
  const ap = await w.call(who, "POST", t.path(p, `definitions/${composition}/${version}/approvals`), { definitionSha256: sha, protocolVersion: protocol, validationId: v.json.result.validationId, expectedGeneration: st.json.result.generation });
  if (ap.status !== 200) throw new Error(`approve: ${ap.text}`);
  return { composition, version, definitionSha256: sha, protocolVersion: protocol, approvalId: ap.json.result.approvalId, approvalGeneration: ap.json.result.generation };
}

export interface Pilot {
  w: World;
  t: Tenant;
  p: string;
  owner: Person;
  audienceId: string;
  /** Published references, by `${composition}@${version}/${protocol}`. */
  refs: Map<string, Ref & { publicationId: string; approvalId: string }>;
}

/** A project, its owner (every role), one audience, and the given definitions approved and published at each protocol. */
export async function pilot(w: World, what: Array<{ composition: string; version: number; upload?: Json }>, protocols: Protocol[] = ["0.9.1", "1.0"]): Promise<Pilot> {
  const { t, p, owner } = await publisherProject(w, "s2b");
  const audienceId = await audience(w, t, p, owner, "agents");
  const refs = new Map<string, Ref & { publicationId: string; approvalId: string }>();
  for (const d of what) {
    let sha: string | undefined;
    if (d.upload) sha = await upload(w, t, p, owner, d.upload);
    for (const protocol of protocols) {
      let a: Publishable;
      if (sha) a = await approveStored(w, t, p, owner, d.composition, d.version, sha, protocol);
      else {
        const r = await approvePackaged(w, t, p, owner, d.composition, d.version, protocol);
        if (r.approval.status !== 200) throw new Error(`approve ${d.composition}: ${r.approval.text}`);
        a = { composition: d.composition, version: d.version, definitionSha256: r.sha, protocolVersion: protocol, approvalId: r.approval.json.result.approvalId, approvalGeneration: r.approval.json.result.generation };
      }
      const pub = await publish(w, t, p, owner, a, audienceId);
      if (pub.status !== 200) throw new Error(`publish: ${pub.text}`);
      refs.set(`${d.composition}@${d.version}/${protocol}`, { composition: d.composition, version: d.version, definitionSha256: a.definitionSha256, publicationId: pub.json.result.publicationId, approvalId: a.approvalId });
    }
  }
  return { w, t, p, owner, audienceId, refs };
}

export const ESTIMATE_REFS = [
  { composition: "estimate-review", version: 1 },
  { composition: "project-setup", version: 1 },
  { composition: "conversion-review", version: 2, upload: conversionReviewV2() },
];
export const HOTEL_REFS = [{ composition: "hotel-search", version: 2, upload: hotelSearchV2() }, { composition: "hotel-results", version: 3, upload: hotelResultsV3() }];

export const refOf = (pl: Pilot, composition: string, version: number, protocol: Protocol): Ref => {
  const r = pl.refs.get(`${composition}@${version}/${protocol}`);
  if (!r) throw new Error(`no ref ${composition}@${version}/${protocol}`);
  return { composition: r.composition, version: r.version, definitionSha256: r.definitionSha256 };
};

/** An agent: a credential's text, and its requests. */
export class Agent {
  constructor(
    readonly w: World,
    readonly text: string,
    readonly credentialId: string,
  ) {}

  static async issue(pl: Pilot, scopes = ["session", "act"]): Promise<Agent> {
    const c = await credential(pl.w, pl.t, pl.p, pl.owner, pl.audienceId, { scopes });
    return new Agent(pl.w, c.text, c.credentialId);
  }

  call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    return this.w.a.request(method, `/agent/v1/${path}`, { headers: { Authorization: `Bearer ${this.text}`, ...headers }, ...(body !== undefined ? { body } : {}) });
  }

  /** The renderer's message, posted exactly as written: no schema field added. */
  relay(session: string, message: unknown, headers: Record<string, string> = {}) {
    return this.w.a.request("POST", `/agent/v1/sessions/${session}/actions`, { headers: { Authorization: `Bearer ${this.text}`, "content-type": "application/json", ...headers }, raw: JSON.stringify(message) });
  }

  async open(protocolVersion: Protocol, references: Ref[], task?: { id: string; version: number }) {
    return this.call("POST", "sessions", { protocolVersion, references, ...(task ? { task } : {}) });
  }

  async surface(session: string, reference: Ref, data: Json = {}, state?: string) {
    return this.call("POST", `sessions/${session}/surfaces`, { reference, data, ...(state ? { state } : {}) });
  }

  tool(session: string, tool: string, input: Json = {}) {
    return this.call("POST", `sessions/${session}/tools/${tool}`, input);
  }

  commitment(session: string, key: string) {
    return this.call("GET", `sessions/${session}/commitments/${encodeURIComponent(key)}`);
  }

  completeness(session: string) {
    return this.call("GET", `sessions/${session}/completeness`);
  }
}

/** The renderer stand-in: the action message for `name` on an issued surface, its context read from the emitted batch. */
export function press(surface: Json, name: string, typed: Record<string, string> = {}, k = 0): Json {
  const expected = (surface.actions as Json[]).filter((a) => a.name === name)[k];
  if (!expected) throw new Error(`no ${name} on the surface`);
  const components = (surface.messages as Json[]).flatMap((m) => m.updateComponents?.components ?? []);
  const component = components.find((c: Json) => c.id === expected.componentId);
  const declared = component?.action?.event?.context ?? {};
  const context: Json = {};
  for (const [key, v] of Object.entries(declared as Json)) {
    const path = v && typeof v === "object" ? (v.path ?? v["@path"]) : undefined;
    context[key] = typeof path === "string" && path.startsWith("/input/") ? (typed[path.slice("/input/".length)] ?? "") : v;
  }
  const envelope = (surface.messages as Json[])[0]!.version;
  return { version: envelope, action: { name, surfaceId: surface.surfaceId, sourceComponentId: expected.componentId, timestamp: new Date().toISOString(), context } };
}

/** Wait until `probe` answers something `done` accepts, polling (the alarm dispatches on its own schedule). */
export async function until<T>(probe: () => Promise<T>, done: (v: T) => boolean, ms = 8_000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const v = await probe();
    if (done(v) || Date.now() > end) return v;
    await new Promise((r) => setTimeout(r, 40));
  }
}

/** The adapters' own records and faults, through the binding (tests only; no route reaches them). */
export async function adapterControl(w: World, tenantId: string, projectId: string, adapter: "estimate" | "hotel", control: Json): Promise<Json> {
  const ns = (await w.a.mf.getDurableObjectNamespace("ADAPTERS")) as unknown as DurableObjectNamespace;
  const name = `${tenantId}:${projectId}:${adapter}`;
  const r = await ns.get(ns.idFromName(name)).fetch("https://adapter.internal/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, op: "control", control }) });
  return (await r.json()) as Json;
}

export const future = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** The estimate journey up to an accepted conversion: what each step answered. */
export async function estimateJourney(agent: Agent, pl: Pilot, protocol: Protocol, o: { estimateId?: string; projectName?: string; conversionVersion?: number; stopBeforeConvert?: boolean } = {}) {
  const estimateId = o.estimateId ?? "E-1042";
  const refs = ESTIMATE_REFS.map((r) => refOf(pl, r.composition, r.composition === "conversion-review" ? (o.conversionVersion ?? 2) : r.version, protocol));
  const open = await agent.open(protocol, refs, { id: "convert-estimate", version: 1 });
  if (open.status !== 200) throw new Error(`open: ${open.text}`);
  const session = open.json.result.sessionId as string;
  const list = await agent.tool(session, "list_estimates");
  const s1 = await agent.surface(session, refs[0]!, { estimates: list.json.result.result.estimates });
  if (s1.status !== 200) throw new Error(`surface 1: ${s1.text}`);
  const chooses = (s1.json.result.actions as Json[]).filter((x) => x.name === "choose").length;
  const chooseK = [...Array(chooses).keys()].find((k) => press(s1.json.result, "choose", {}, k).action.context.estimateId === estimateId)!;
  const pressed = await agent.relay(session, press(s1.json.result, "choose", {}, chooseK));
  const got = await agent.tool(session, "get_estimate", { estimateId });
  const e = got.json.result.result;
  const s2 = await agent.surface(session, refs[0]!, { estimates: list.json.result.result.estimates, selection: e }, "detail");
  const cont = await agent.relay(session, press(s2.json.result, "continue"));
  const s3 = await agent.surface(session, refs[1]!, { estimate: { id: e.id, title: e.title, client: e.client, total: e.total } });
  const project = { projectName: o.projectName ?? "Harbor Clinic fit-out 2027", owner: "Avery Lindqvist", startDate: future(40) };
  const review = await agent.relay(session, press(s3.json.result, "review", project));
  const checked = await agent.tool(session, "check_project", project);
  const s4 = await agent.surface(session, refs[2]!, { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: project.projectName, owner: project.owner, startDate: project.startDate } });
  const convert = o.stopBeforeConvert ? null : await agent.relay(session, press(s4.json.result, "convert"));
  return { session, refs, list, s1, pressed, got, s2, cont, s3, review, checked, s4, project, convert: convert! };
}

/** The non-private hotel journey up to an accepted reservation. */
export async function hotelJourney(agent: Agent, pl: Pilot, protocol: Protocol, o: { destination?: string; hotel?: number; newReservation?: boolean; checkIn?: string; checkOut?: string; session?: string; resultsVersion?: number; reserveHeaders?: Record<string, string> } = {}) {
  const refs = [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", o.resultsVersion ?? 3, protocol)];
  let session = o.session;
  if (!session) {
    const open = await agent.open(protocol, refs, { id: "reserve-hotel", version: 1 });
    if (open.status !== 200) throw new Error(`open: ${open.text}`);
    session = open.json.result.sessionId as string;
  }
  const query = { destination: o.destination ?? "Lisbon", checkIn: o.checkIn ?? future(50), checkOut: o.checkOut ?? future(53), guests: "2" };
  const s1 = await agent.surface(session, refs[0]!, {});
  const search = await agent.relay(session, press(s1.json.result, "search", query));
  const found = await agent.tool(session, "search_hotels", { ...query, guests: 2 });
  const results = found.json.result.result;
  const s2 = await agent.surface(session, refs[1]!, results);
  const k = o.hotel ?? 1;
  const chosenId = results.hotels[k].id as string;
  const choose = await agent.relay(session, press(s2.json.result, "choose", {}, k));
  const held = await agent.tool(session, "hold_choice", { hotelId: chosenId, ...(o.newReservation ? { newReservation: true } : {}) });
  const s3 = await agent.surface(session, refs[1]!, { ...results, confirmation: held.json.result?.result?.confirmation }, "confirm");
  const reserveMessage = press(s3.json.result, "reserve");
  const reserve = await agent.relay(session, reserveMessage, o.reserveHeaders);
  return { reserveMessage, session, refs, query, s1, search, found, s2, choose, held, s3, reserve, chosenId };
}
