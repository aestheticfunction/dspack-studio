/**
 * The sample world (D1.1a, decision 223): the packaged Astryx compositions, with the authority's own synthetic,
 * non-private and reviewed test definitions added beside them, so that a fresh profile can run "Reserve a hotel" to its
 * simulated end with no editing and no approval.
 *
 * Built exactly as the authority's test candidates build them (apps/authority/test/candidates.ts), from the packaged
 * sidecar alone. That file cannot be imported here (no Composer file imports the authority), so the construction is
 * repeated, and sample-world.test.ts holds it to the authority's confirmation registry by hash: Hotel results v3 and
 * v4 must hash to the registry's exact entries, or the test fails.
 *
 * What changes and what does not:
 * - Added: Hotel search v2 (Hotel search v1 without the private member number), and Hotel results v3 and v4 (Hotel
 *   results v1 with a confirmation that shows every material detail). All approved in the sample.
 * - Kept exactly: every packaged definition in the sidecar, which stays byte-identical and pinned.
 * - Not loaded here: the packaged Hotel results v2 draft. composer-core numbers a draft above every approved version,
 *   so a v2 draft cannot sit below v3 and v4. It stays in the sidecar unchanged.
 *
 * Sample approvals are a convenience of this page: "Approved in the sample", never a person's approval, and they carry
 * no weight anywhere else. The authority never counts an approval that came with a sample.
 */
import { versionKey, type CompositionDefinition } from "@dspack-studio/composer-core/compositions";

type Json = Record<string, any>;

/** The packaged draft the sample world leaves out, and why. */
export const SAMPLE_EXCLUDED = Object.freeze([{ key: "hotel-results@2", reason: "a draft is numbered above every approved version, and the sample adds Hotel results v3 and v4" }]);

function packaged(sidecar: Json, composition: string, version: number): Json {
  const d = (sidecar.compositions as Json[]).find((c) => c.id === composition && c.version === version);
  if (!d) throw new Error(`the packaged sidecar has no ${composition} v${version}`);
  return structuredClone(d);
}

/** Hotel search v1 without its private loyalty number, as version 2 (the authority's hotelSearchV2). */
export function hotelSearchV2(sidecar: Json): Json {
  const v1 = packaged(sidecar, "hotel-search", 1);
  v1.version = 2;
  v1.inputs = v1.inputs.filter((i: Json) => i.name !== "memberNumber");
  for (const a of v1.actions) a.carries = a.carries.filter((c: string) => c !== "memberNumber");
  const strip = (n: Json): Json => ({ ...n, ...(n.children ? { children: n.children.filter((c: Json) => c.id !== "member-number").map(strip) } : {}) });
  for (const s of v1.states) s.template = strip(s.template);
  return v1;
}

/**
 * Hotel results v1 with a confirmation that shows every material detail of a reservation from `confirmation` data
 * (the authority's hotelResultsV3). Version 3 and version 4 are the two entries on the reviewed confirmation list.
 */
export function hotelResultsReviewed(sidecar: Json, version: 3 | 4): Json {
  const d = packaged(sidecar, "hotel-results", 1);
  d.version = version;
  d.status = "approved";
  const str = (name: string, max: number, min = 1) => ({ name, type: "string", required: true, minLength: min, maxLength: max });
  const int = (name: string, max: number) => ({ name, type: "integer", required: true, minimum: 1, maximum: max });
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

/** The versions the sample adds, in the order they are considered. */
export function sampleAdditions(sidecar: Json): Json[] {
  return [hotelSearchV2(sidecar), hotelResultsReviewed(sidecar, 3), hotelResultsReviewed(sidecar, 4)];
}

/** One sample version the device's own versions keep out, with the sentence the Library shows. */
export interface SampleSkip {
  key: string;
  composition: string;
  version: number;
  because: "same-number" | "draft-below";
  /** The device version that is kept. */
  kept: { version: number; status: "draft" | "approved" };
}

/**
 * Which sample additions load beside this device's versions. A device version is never overwritten:
 * - a device version with the same composition and number as a sample version is kept, and that sample version is not
 *   loaded ("same-number");
 * - a device draft that a sample approved version would leave numbered below it is kept, and that sample version is not
 *   loaded ("draft-below"), since composer-core numbers a draft above every approved version.
 */
export function placeSample(additions: CompositionDefinition[], device: { drafts: CompositionDefinition[]; approved: CompositionDefinition[] }): { load: CompositionDefinition[]; skipped: SampleSkip[] } {
  const load: CompositionDefinition[] = [];
  const skipped: SampleSkip[] = [];
  const all = [...device.drafts.map((c) => ({ c, status: "draft" as const })), ...device.approved.map((c) => ({ c, status: "approved" as const }))];
  for (const s of additions) {
    const key = versionKey(s.id, s.version);
    const same = all.find((d) => d.c.id === s.id && d.c.version === s.version);
    if (same) {
      skipped.push({ key, composition: s.id, version: s.version, because: "same-number", kept: { version: same.c.version, status: same.status } });
      continue;
    }
    const below = device.drafts.find((d) => d.id === s.id && d.version < s.version);
    if (below) {
      skipped.push({ key, composition: s.id, version: s.version, because: "draft-below", kept: { version: below.version, status: "draft" } });
      continue;
    }
    load.push(s);
  }
  return { load, skipped };
}

/** The Library's sentence for a sample version the device keeps out. */
export function skipSentence(s: SampleSkip, name: string): string {
  return s.because === "same-number"
    ? `Your ${name} v${s.kept.version} on this device has the same number as the sample's. Yours is kept; the sample's v${s.version} is not loaded.`
    : `Your ${name} draft v${s.kept.version} on this device would be numbered below the sample's v${s.version}. Your draft is kept; the sample's v${s.version} is not loaded.`;
}
