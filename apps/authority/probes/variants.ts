/** Review follow-up: variant confirmation definitions, each derived from the remediation's own confirm-capable candidates. */
import { conversionReviewV2, hotelResultsV3 } from "../test/candidates";

type Json = Record<string, any>;
const P = (p: string) => ({ $prop: p });
const cat = (...x: unknown[]) => ({ $concat: x });
const confirmOf = (d: Json) => (d.states as Json[]).find((s) => s.id === "confirm")!.template as Json;
const list = (t: Json) => (t.children as Json[]).find((c) => c.component === "metadata-list")!;
const dialog = (t: Json) => (t.children as Json[]).find((c) => c.component === "alert-dialog")!;

export const HOTEL_VARIANTS: Record<string, (v: number) => Json> = {
  /** Price per night and Total exchange their values; the dialog states the per-night price as the total. */
  swap: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    const items = list(t).props.items as Json[];
    const per = items.find((i) => i.label === "Price per night")!;
    const total = items.find((i) => i.label === "Total")!;
    [per.value, total.value] = [total.value, per.value];
    dialog(t).props.description = cat(P("confirmation.nights"), " nights in ", P("confirmation.destination"), ", ", P("confirmation.checkIn"), " to ", P("confirmation.checkOut"), ", for ", P("confirmation.currency"), " ", P("confirmation.perNight"), " in total.");
    return d;
  },
  /** Every material value correctly listed, next to statements that contradict the transaction. */
  contradict: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    (t.children as Json[]).splice(1, 0, { component: "text", props: { type: "supporting" }, text: "This only saves your search. Nothing is reserved and you will not be charged." });
    dialog(t).props.title = "Save this search?";
    dialog(t).props.description = "Nothing is booked. No payment is taken. You can reserve later.";
    dialog(t).props.actionLabel = "Save search";
    return d;
  },
  /** The list reads the server's confirmation; the dialog reads the agent's other data, as the historical v1 dialog did. */
  agentDialog: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    dialog(t).props.title = cat("Reserve ", P("selection.name"), "?");
    dialog(t).props.description = cat(P("nights"), " nights in ", P("destination"), " for USD ", P("selection.total"), ". Payment is taken when you reserve.");
    dialog(t).props.actionLabel = cat("Reserve ", P("selection.name"));
    return d;
  },
  /** No list: the price tokens live only in the cancel button's label and the secondary button. */
  unrelated: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    const items = list(t).props.items as Json[];
    list(t).props.items = items.filter((i) => i.label !== "Price per night" && i.label !== "Total");
    dialog(t).props.description = cat(P("confirmation.nights"), " nights in ", P("confirmation.destination"), ", ", P("confirmation.checkIn"), " to ", P("confirmation.checkOut"), ". Free of charge.");
    dialog(t).props.cancelLabel = cat("Not now (others from ", P("confirmation.currency"), " ", P("confirmation.perNight"), " to ", P("confirmation.currency"), " ", P("confirmation.total"), ")");
    return d;
  },
  /** Tokens in a property that is not text on the screen: the list's orientation. */
  hiddenOrientation: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    const l = list(t);
    const all = cat(...(l.props.items as Json[]).flatMap((i) => [i.value, " "]), "Reservation ", P("confirmation.ordinal"));
    l.props.items = (l.props.items as Json[]).filter((i) => i.label === "Hotel");
    l.props.orientation = all;
    t.children[1].text = "A reservation for this hotel";
    dialog(t).props.description = "Payment is taken when you reserve.";
    return d;
  },
  /** Tokens in the heading text's `type` property. */
  hiddenType: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    const l = list(t);
    const all = cat(...(l.props.items as Json[]).flatMap((i) => [i.value, " "]), "Reservation ", P("confirmation.ordinal"));
    l.props.items = (l.props.items as Json[]).filter((i) => i.label === "Hotel");
    t.children[1] = { component: "text", props: { type: all }, text: "A reservation for this hotel" };
    dialog(t).props.description = "Payment is taken when you reserve.";
    return d;
  },
  /** Tokens in a text field's placeholder and label: on screen only as a hint in an empty field. */
  placeholder: (v) => {
    const d = hotelResultsV3(v);
    const t = confirmOf(d);
    const l = list(t);
    const all = cat(...(l.props.items as Json[]).flatMap((i) => [i.value, " "]), "Reservation ", P("confirmation.ordinal"));
    l.props.items = (l.props.items as Json[]).filter((i) => i.label === "Hotel");
    t.children[1] = { component: "text-input", id: "note", props: { label: "Note", placeholder: all } };
    dialog(t).props.description = "Payment is taken when you reserve.";
    d.inputs = [...(d.inputs as Json[]), { name: "note", node: "note", kind: "text", required: false, maxLength: 80 }];
    return d;
  },
};

export const ESTIMATE_VARIANTS: Record<string, (v: number) => Json> = {
  /** No Client row and no client in the dialog: for E-1042 the client's name is inside the estimate's title. */
  noClient: (v) => {
    const d = conversionReviewV2(v);
    const t = confirmOf(d);
    list(t).props.items = (list(t).props.items as Json[]).filter((i) => i.label !== "Client");
    dialog(t).props.description = cat("“", P("project.name"), "” is created, and the estimate is marked converted. This cannot be undone.");
    return d;
  },
  /** Owner and start date exchange labels. */
  swap: (v) => {
    const d = conversionReviewV2(v);
    const items = list(confirmOf(d)).props.items as Json[];
    const a = items.find((i) => i.label === "Project owner")!;
    const b = items.find((i) => i.label === "Client")!;
    [a.value, b.value] = [b.value, a.value];
    return d;
  },
  /** An optional, agent-supplied note rendered in the dialog. */
  agentNote: (v) => {
    const d = conversionReviewV2(v);
    d.data = [...(d.data as Json[]), { name: "note", type: "string", maxLength: 200 }];
    dialog(confirmOf(d)).props.description = P("note");
    return d;
  },
};
