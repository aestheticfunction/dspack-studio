/**
 * The S2b follow-up review's B2 correction: reviewed confirmation contracts (src/confirmation-contracts.ts), over the
 * real routes in the local Worker runtime, in both A2UI versions.
 *
 * The follow-up review (docs/repositioning/s2b/follow-up) uploaded variant confirmation definitions. Governance
 * validated, approved and published each, and each was issued, accepted and executed: the server booked its own hotel,
 * dates and price while the person was shown something else, or the same values under the wrong labels, or nothing
 * readable at all. This file runs its six variants, unchanged (probes/variants.ts), through the same steps. Each must
 * now be refused when its confirmation is issued, before anything can be accepted or executed. It also covers the other
 * ways to reach a consequential action without a reviewed contract, and the legitimate journeys.
 *
 * Each case records what happened, whatever it was, and the assertions compare the whole record at the end. So the same
 * file, run against the reviewed head (c8a0186), shows each case issuing and executing:
 * docs/repositioning/s2b/confirmation-contract/failing-first.txt.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ESTIMATE_VARIANTS, HOTEL_VARIANTS } from "../probes/variants";
import { Agent, adapterControl, conversionReviewV2, ESTIMATE_REFS, estimateJourney, execWorld, future, HOTEL_REFS, hotelJourney, hotelResultsV3, pilot, press, refOf, until, type Pilot, type Protocol } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;

/** The six adversarial variants the owner's correction names, by the reviewer's own names, and the version each is uploaded as. */
const SIX = [
  { n: 1, what: "dialog driven by other agent-controlled data", family: "hotel", name: "agentDialog", version: 11 },
  { n: 2, what: "price per night and total swapped", family: "hotel", name: "swap", version: 12 },
  { n: 3, what: "contradictory transaction statements", family: "hotel", name: "contradict", version: 13 },
  { n: 4, what: "required tokens only in unrelated properties", family: "hotel", name: "unrelated", version: 14 },
  { n: 5, what: "required values only in a placeholder", family: "hotel", name: "placeholder", version: 15 },
  { n: 6, what: "no client row, masked by a coincidental token", family: "estimate", name: "noClient", version: 21 },
] as const;

/** hotel-results v1's confirm state bound the reservation to the agent's `selection`: v3 with that binding again. */
function selectionBound(version: number): Json {
  const d = hotelResultsV3(version);
  d.actions.find((x: Json) => x.name === "reserve").payload = { hotelId: { $prop: "selection.id" } };
  return d;
}

/** v3 as reviewed but for one harmless word, uploaded as hotel-results v3 in another project. */
function v3Reworded(): Json {
  const d = hotelResultsV3(3);
  const dialog = d.states.find((x: Json) => x.id === "confirm").template.children.find((x: Json) => x.component === "alert-dialog");
  dialog.props.cancelLabel = "Cancel";
  return d;
}

const CONTRACT = { code: "ineligible", fields: [{ field: "reference", code: "unknown" }], detail: { reason: "contract" } };
const UNEXPECTED_DATA = { code: "ineligible", fields: [{ field: "data", code: "unexpected" }], detail: { reason: "contract" } };
const code = (r: { status: number; json: Json }) => (r.status === 200 ? "issued" : r.json?.refusal ?? r.status);
const withoutSurfaceId = (messages: unknown, surfaceId: string) => JSON.stringify(messages).split(surfaceId).join("<surface>");

/**
 * What each reviewed confirmation shows, worked out by hand from its reviewed template (test/candidates.ts, and
 * conversion-review v1's confirm state, which v2 keeps) for the server's own snapshot: each label with its value, in
 * order, and the dialog's text.
 */
function reviewedPresentation(family: "hotel" | "estimate", d: Json) {
  if (family === "hotel") {
    const c = d.confirmation;
    return {
      items: [["Hotel", c.name], ["Area", c.area], ["Destination", c.destination], ["Check-in", c.checkIn], ["Check-out", c.checkOut], ["Stay", `${c.nights} nights, ${c.guests} guests`], ["Price per night", `${c.currency} ${c.perNight}`], ["Total", `${c.currency} ${c.total}`]],
      dialog: { title: `Reserve ${c.name}?`, description: `${c.nights} nights in ${c.destination}, ${c.checkIn} to ${c.checkOut}, for ${c.currency} ${c.total}. Payment is taken when you reserve.`, actionLabel: `Reserve ${c.name}`, cancelLabel: "Not now" },
    };
  }
  const { estimate: e, project: p } = d;
  return {
    items: [["Estimate", `${e.id}, ${e.title}`], ["Client", e.client], ["Total", e.total], ["Project name", p.name], ["Project owner", p.owner], ["Start date", p.startDate]],
    dialog: { title: `Convert ${e.id} to a project?`, description: `“${p.name}” is created for ${e.client}, and the estimate is marked converted. This cannot be undone.`, actionLabel: "Convert to project", cancelLabel: "Not now" },
  };
}

/** The emitted confirmation's label-value pairs and dialog, as the messages carry them. */
function emittedPresentation(messages: Json[]) {
  const components = messages.flatMap((m) => (m.updateComponents?.components ?? []) as Json[]);
  const list = components.filter((c) => c.component === "MetadataList");
  const dialog = components.filter((c) => c.component === "AlertDialog");
  expect(list).toHaveLength(1);
  expect(dialog).toHaveLength(1);
  return { items: (list[0]!.items as Json[]).map((x) => [x.label, x.value]), dialog: { title: dialog[0]!.title, description: dialog[0]!.description, actionLabel: dialog[0]!.actionLabel, cancelLabel: dialog[0]!.cancelLabel } };
}

/**
 * The emitted confirmations, for the renderer evidence (docs/repositioning/s2b/confirmation-contract/render): written
 * only when CONFIRMATION_RENDER_OUT names a directory.
 */
function keep(name: string, record: Json) {
  const dir = process.env.CONFIRMATION_RENDER_OUT;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}.json`, JSON.stringify(record, null, 1) + "\n");
}

describe("Reviewed confirmation contracts over the real routes", () => {
  let w: World;
  let pl: Pilot;
  let other: Pilot;
  let third: Pilot;
  let day = 400;
  beforeAll(async () => {
    w = await execWorld();
    pl = await pilot(w, [
      ...ESTIMATE_REFS,
      ...HOTEL_REFS,
      ...SIX.filter((v) => v.family === "hotel").map((v) => ({ composition: "hotel-results", version: v.version, upload: HOTEL_VARIANTS[v.name]!(v.version) })),
      ...SIX.filter((v) => v.family === "estimate").map((v) => ({ composition: "conversion-review", version: v.version, upload: ESTIMATE_VARIANTS[v.name]!(v.version) })),
      // The reviewed content under a version nobody reviewed.
      { composition: "hotel-results", version: 6, upload: hotelResultsV3(6) },
      { composition: "conversion-review", version: 6, upload: conversionReviewV2(6) },
      // A changed consequential action declaration.
      { composition: "hotel-results", version: 16, upload: selectionBound(16) },
    ]);
    // Another project: the same composition id and version as a reviewed contract, with a changed definition.
    other = await pilot(w, [...ESTIMATE_REFS, HOTEL_REFS[0]!, { composition: "hotel-results", version: 3, upload: v3Reworded() }]);
    // A third, for the estimate variant in 1.0: its own E-1042, whose title contains its client's name.
    third = await pilot(w, [...ESTIMATE_REFS, ...SIX.filter((v) => v.family === "estimate").map((v) => ({ composition: "conversion-review", version: v.version, upload: ESTIMATE_VARIANTS[v.name]!(v.version) }))]);
  }, 300_000);
  afterAll(() => w?.dispose({ remove: true }));

  const bookings = async (p: Pilot) => ((await adapterControl(w, p.t.tenantId, p.p, "hotel", { op: "inspect" })).bookings as Json[]) ?? [];
  const estimates = async (p: Pilot) => ((await adapterControl(w, p.t.tenantId, p.p, "estimate", { op: "inspect" })).estimates as Json[]) ?? [];
  const commitments = async (p: Pilot, session: string) => ((await w.call(p.owner, "GET", p.t.path(p.p, "commitments"))).json.result.commitments as Json[]).filter((c) => c.sessionId === session);

  /** Honest hotel prerequisites on results version `version`: a search, the results screen, the person's choice, the hold. */
  async function held(p: Pilot, protocol: Protocol, version: number, o: { task?: boolean; k?: number } = {}) {
    const agent = await Agent.issue(p);
    const refs = [refOf(p, "hotel-search", 2, protocol), refOf(p, "hotel-results", version, protocol)];
    const open = await agent.open(protocol, refs, o.task === false ? undefined : { id: "reserve-hotel", version: 1 });
    expect(open.status, open.text).toBe(200);
    const session = open.json.result.sessionId as string;
    day += 7;
    const query = { destination: "Lisbon", checkIn: future(day), checkOut: future(day + 3), guests: "2" };
    const s1 = await agent.surface(session, refs[0]!, {});
    await agent.relay(session, press(s1.json.result, "search", query));
    const results = (await agent.tool(session, "search_hotels", { ...query, guests: 2 })).json.result.result as Json;
    const s2 = await agent.surface(session, refs[1]!, results);
    // The results screen is not consequential: issued as before, whatever the definition's confirmation says.
    expect(s2.status, s2.text).toBe(200);
    const k = o.k ?? 1;
    await agent.relay(session, press(s2.json.result, "choose", {}, k));
    const hold = await agent.tool(session, "hold_choice", { hotelId: results.hotels[k].id });
    const confirmation = hold.json.result?.result?.confirmation as Json | undefined;
    return { agent, session, refs, results, confirmation, selection: hold.json.result?.result?.selection as Json | undefined };
  }

  /** Issue a confirmation; if it is issued, press reserve and record what the adapter did. */
  async function reserve(p: Pilot, h: { agent: Agent; session: string; refs: Array<{ composition: string; version: number; definitionSha256: string }> }, data: Json, state: string | undefined = "confirm") {
    const s = await h.agent.surface(h.session, h.refs[1]!, data, state);
    const out: Json = { issue: code(s) };
    if (s.status === 200 && (s.json.result.actions as Json[]).some((a) => a.name === "reserve")) {
      const r = await h.agent.relay(h.session, press(s.json.result, "reserve"));
      out.reserve = r.status === 200 ? "accepted" : r.json.refusal;
      const key = r.json.result?.commitment?.key as string | undefined;
      if (key) {
        await until(() => h.agent.commitment(h.session, key), (x) => x.json.result?.status !== "pending");
        const b = (await bookings(p)).find((x) => x.key === key);
        out.booked = b ? `${b.hotel_id}, ${b.nights} nights, USD ${b.total}` : null;
      }
    }
    out.commitments = (await commitments(p, h.session)).length;
    return out;
  }

  it("the six adversarial variants, governed and published, are refused when their confirmation is issued: nothing is accepted or executed", async () => {
    const out: Json = {};
    const expected: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      for (const v of SIX) {
        const label = `${v.n}. ${v.what} (${v.name}, ${protocol})`;
        if (v.family === "hotel") {
          const h = await held(pl, protocol, v.version);
          // The server's confirmation exactly, as the review issued it. For the agent-controlled dialog, the agent's other
          // declared data says something else: Casa do Rio, one night in Porto, USD 1.
          const data = v.name === "agentDialog" ? { destination: "Porto", nights: 1, hotels: h.results.hotels, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: h.confirmation } : { ...h.results, confirmation: h.confirmation };
          out[label] = await reserve(pl, h, data);
        } else {
          // E-1042, whose title contains its client's name: the coincidental token. One project per A2UI version, so that
          // each has an unconverted E-1042.
          const p = protocol === "0.9.1" ? pl : third;
          const a = await Agent.issue(p);
          const j = await estimateJourney(a, p, protocol, { estimateId: "E-1042", conversionVersion: v.version, projectName: `Variant ${protocol}`, stopBeforeConvert: true });
          const o: Json = { issue: code(j.s4) };
          if (j.s4.status === 200) {
            const r = await a.relay(j.session, press(j.s4.json.result, "convert"));
            o.convert = r.status === 200 ? "accepted" : r.json.refusal;
            const key = r.json.result?.commitment?.key as string | undefined;
            if (key) {
              await until(() => a.commitment(j.session, key), (x) => x.json.result?.status !== "pending");
              o.converted = (await estimates(p)).find((x) => x.estimate_id === "E-1042")?.status ?? null;
            }
          }
          o.commitments = (await commitments(p, j.session)).length;
          out[label] = o;
        }
        expected[label] = { issue: CONTRACT, commitments: 0 };
      }
    }
    console.info(JSON.stringify(out, null, 1));
    expect(out).toEqual(expected);
    // Nothing reached either adapter.
    expect(await bookings(pl)).toEqual([]);
    for (const p of [pl, third]) expect((await estimates(p)).find((x) => x.estimate_id === "E-1042")?.status).toBe("Approved");
  }, 240_000);

  it("a definition nobody reviewed cannot confirm: another version of the reviewed content, a changed action declaration, a changed definition under the reviewed id and version", async () => {
    const out: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      // The reviewed content exactly, under version 6: no contract is inferred from content, composition or version.
      const v6 = await held(pl, protocol, 6);
      out[`hotel-results v6 (${protocol})`] = await reserve(pl, v6, { ...v6.results, confirmation: v6.confirmation });
      const e = await estimateJourney(await Agent.issue(pl), pl, protocol, { estimateId: "E-1043", conversionVersion: 6, projectName: `Unreviewed ${protocol}`, stopBeforeConvert: true });
      out[`conversion-review v6 (${protocol})`] = { issue: code(e.s4) };
      // The consequential action bound to the agent's `selection` again, as hotel-results v1 bound it.
      const v16 = await held(pl, protocol, 16);
      out[`hotel-results v16, reserve bound to selection (${protocol})`] = await reserve(pl, v16, { ...v16.results, selection: v16.selection, confirmation: v16.confirmation });
      // Another project's hotel-results v3: the reviewed id and version, one word changed, governed and published there.
      const o = await held(other, protocol, 3);
      out[`another project's changed hotel-results v3 (${protocol})`] = await reserve(other, o, { ...o.results, confirmation: o.confirmation });
    }
    console.info(JSON.stringify(out, null, 1));
    for (const [what, o] of Object.entries(out)) expect(o, what).toMatchObject({ issue: CONTRACT });
    for (const [what, o] of Object.entries(out)) if ("commitments" in o) expect(o.commitments, what).toBe(0);
    expect(await bookings(pl)).toEqual([]);
    expect(await bookings(other)).toEqual([]);
  }, 240_000);

  it("on the reviewed definition, the agent's other data, parameters or state cannot change or add to what is confirmed", async () => {
    const out: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const h = await held(pl, protocol, 3);
      const c = h.confirmation!;
      // A selection naming another hotel, alongside the server's confirmation.
      out[`selection naming another hotel (${protocol})`] = await reserve(pl, h, { ...h.results, selection: { id: "h-101", name: "Casa do Rio", total: 1 }, confirmation: c });
      // A confirmation with one more property than the server's.
      out[`confirmation with an added property (${protocol})`] = { issue: code(await h.agent.surface(h.session, h.refs[1]!, { ...h.results, confirmation: { ...c, note: "Free cancellation" } }, "confirm")) };
      // Parameters, which the definition does not declare.
      const withParameters = await h.agent.call("POST", `sessions/${h.session}/surfaces`, { reference: h.refs[1], data: { ...h.results, confirmation: c }, state: "confirm", parameters: { note: "Free cancellation" } });
      out[`parameters (${protocol})`] = { issue: code(withParameters) };
      // The context data the reviewed template never reads, contradicting the server: the emitted confirmation is the
      // same, byte for byte, as with the honest context.
      const honest = await h.agent.surface(h.session, h.refs[1]!, { ...h.results, confirmation: c }, "confirm");
      const altered = await h.agent.surface(h.session, h.refs[1]!, { destination: "Porto", nights: 1, hotels: h.results.hotels, confirmation: c }, "confirm");
      expect(honest.status, honest.text).toBe(200);
      expect(altered.status, altered.text).toBe(200);
      expect(withoutSurfaceId(altered.json.result.messages, altered.json.result.surfaceId)).toBe(withoutSurfaceId(honest.json.result.messages, honest.json.result.surfaceId));
      expect(JSON.stringify(altered.json.result.messages)).not.toMatch(/Porto/);
    }
    console.info(JSON.stringify(out, null, 1));
    for (const protocol of ["0.9.1", "1.0"]) {
      expect(out[`selection naming another hotel (${protocol})`]).toEqual({ issue: UNEXPECTED_DATA, commitments: 0 });
      expect(out[`confirmation with an added property (${protocol})`].issue).not.toBe("issued");
      expect(out[`parameters (${protocol})`].issue).not.toBe("issued");
    }
    expect(await bookings(pl)).toEqual([]);
  }, 120_000);

  it("a consequential action with no recognised contract executes nothing: a session opened without a task", async () => {
    const out: Json = {};
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const agent = await Agent.issue(pl);
      const refs = [refOf(pl, "hotel-search", 2, protocol), refOf(pl, "hotel-results", 3, protocol)];
      const open = await agent.open(protocol, refs);
      expect(open.status, open.text).toBe(200);
      const session = open.json.result.sessionId as string;
      // Without a task there are no tools: the agent states the whole confirmation itself.
      const data = { destination: "Lisbon", nights: 3, hotels: [{ id: "h-102", name: "Hotel Miradouro", area: "Graça", price: 188, rating: "9.2/10" }], confirmation: { hotelId: "h-102", name: "Hotel Miradouro", area: "Graça", destination: "Lisbon", checkIn: future(30), checkOut: future(33), nights: 3, guests: 2, perNight: 188, total: 564, currency: "USD", ordinal: 1 } };
      out[`no task (${protocol})`] = await reserve(pl, { agent, session, refs }, data);
    }
    console.info(JSON.stringify(out, null, 1));
    for (const [what, o] of Object.entries(out)) expect(o, what).toEqual({ issue: CONTRACT, commitments: 0 });
    expect(await bookings(pl)).toEqual([]);
  }, 120_000);

  it("the legitimate journeys still complete in 0.9.1 and 1.0: hotel-results v3 and conversion-review v2, each confirmation showing every server value under its own label", async () => {
    for (const protocol of ["0.9.1", "1.0"] as Protocol[]) {
      const a = await Agent.issue(pl);
      day += 7;
      const j = await hotelJourney(a, pl, protocol, { hotel: 2, checkIn: future(day), checkOut: future(day + 2) });
      expect(j.s3.status, j.s3.text).toBe(200);
      const c = j.held.json.result.result.confirmation;
      // The emitted confirmation pairs each server value with its reviewed label, and its dialog states the same.
      const shown = emittedPresentation(j.s3.json.result.messages);
      expect(shown).toEqual(reviewedPresentation("hotel", { confirmation: c }));
      keep(`hotel-results-3-${protocol}`, { protocol, composition: "hotel-results", version: 3, contract: "reserve-hotel/1:hotel-results/3", snapshot: { confirmation: c }, expected: reviewedPresentation("hotel", { confirmation: c }), messages: j.s3.json.result.messages });
      expect(j.reserve.status, j.reserve.text).toBe(200);
      const key = j.reserve.json.result.commitment.key as string;
      await until(() => a.commitment(j.session, key), (x) => x.json.result?.status === "succeeded");
      expect((await bookings(pl)).find((b) => b.key === key)).toMatchObject({ hotel_id: c.hotelId, check_in: c.checkIn, check_out: c.checkOut, nights: c.nights, guests: c.guests, total: c.total, currency: c.currency });
      expect((await a.completeness(j.session)).json.result.completeness.status).toBe("completed");
    }
    for (const [protocol, estimateId] of [["0.9.1", "E-1042"], ["1.0", "E-1043"]] as const) {
      const a = await Agent.issue(other);
      const j = await estimateJourney(a, other, protocol, { estimateId, projectName: `Reviewed ${protocol}` });
      expect(j.s4.status, j.s4.text).toBe(200);
      // The estimate as the server's own tool returned it, and the project details the server checked: issuance accepted
      // the agent's data only because it equals the server's snapshot of these (src/execution.ts).
      const e = j.got.json.result.result;
      const snapshot = { estimate: { id: e.id, title: e.title, client: e.client, total: e.total }, project: { name: j.project.projectName, owner: j.project.owner, startDate: j.project.startDate } };
      expect(emittedPresentation(j.s4.json.result.messages)).toEqual(reviewedPresentation("estimate", snapshot));
      keep(`conversion-review-2-${protocol}`, { protocol, composition: "conversion-review", version: 2, contract: "convert-estimate/1:conversion-review/2", snapshot, expected: reviewedPresentation("estimate", snapshot), messages: j.s4.json.result.messages });
      expect(j.convert.status, j.convert.text).toBe(200);
      const key = j.convert.json.result.commitment.key as string;
      await until(() => a.commitment(j.session, key), (x) => x.json.result?.status === "succeeded");
      expect((await estimates(other)).find((x) => x.estimate_id === estimateId)).toMatchObject({ status: "Converted", converted_key: key, project_name: j.project.projectName, project_owner: j.project.owner, project_start: j.project.startDate });
      expect((await a.completeness(j.session)).json.result.completeness.status).toBe("completed");
    }
  }, 180_000);
});
