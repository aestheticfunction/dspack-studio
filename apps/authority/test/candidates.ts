/**
 * The candidates the S2b tests upload, approve and publish, built from the packaged sidecar alone. Kept apart from the
 * runtime harness so that the startup measurement (scripts/startup.mjs) can bundle and upload the same definitions.
 */
import sidecar from "@dspack-studio/contracts/astryx.compositions.json";

type Json = Record<string, any>;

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
