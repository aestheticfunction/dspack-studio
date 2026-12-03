// S3 transcripts, AG-UI: every AG-UI run the authority answered the independent agent with (surfaces and actions,
// requested with Accept: text/event-stream), checked with AG-UI's own packages at the versions this repository pins:
//   - the bytes as received, parsed by @ag-ui/client's own HTTP event-stream transform (runHttpRequest and
//     transformHttpEventStream), which must yield exactly the events the agent read;
//   - each event against @ag-ui/core's EventSchemas;
//   - each run's sequence through @ag-ui/client's verifyEvents (the client's own rules: one run started and finished,
//     tool calls started before their arguments, ended before their result);
//   - each surface run's generate_a2ui result as the operations envelope @ag-ui/a2ui-toolkit defines (its
//     A2UI_OPERATIONS_KEY), holding the run's A2UI messages.
// Controls first, on the agent's own first run: an event without its type, a tool call without its id, a run without
// its start and a tool call ended before it started must each be refused.
//
//   node s3_agui.mjs WORK TRANSCRIPTS
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..", "..", "..", "..");
const need = createRequire(join(repo, "node_modules", ".pnpm", "node_modules", "noop.js"));
const { EventSchemas } = need("@ag-ui/core/schemas");
const { runHttpRequest, transformHttpEventStream, verifyEvents } = need("@ag-ui/client");
const { A2UI_OPERATIONS_KEY, GENERATE_A2UI_TOOL_NAME } = need("@ag-ui/a2ui-toolkit");
const { from, lastValueFrom, toArray } = need("rxjs");
const versions = Object.fromEntries(["@ag-ui/core", "@ag-ui/client", "@ag-ui/a2ui-toolkit"].map((p) => [p, need(`${p}/package.json`).version]));

const [work, transcripts] = process.argv.slice(2);
const controls = [];
const results = [];
const control = (name, expectedOk, ok, detail = "") => controls.push({ name, expected: expectedOk ? "valid" : "invalid", trustworthy: ok === expectedOk, detail: String(detail).slice(0, 400) });
const add = (subject, expected, outcome, detail = "") => results.push({ subject, expected, outcome, detail: String(detail).slice(0, 600) });

const schemaIssues = (events) =>
  events.flatMap((e, i) => {
    const r = EventSchemas.safeParse(e);
    return r.success ? [] : [`event ${i} ${e?.type ?? "(no type)"}: ${r.error.issues.map((x) => `${x.path.join("/")} ${x.message}`).join("; ")}`];
  });

async function sequenceIssue(events) {
  try {
    await lastValueFrom(from(events).pipe(verifyEvents(false), toArray()));
    return "";
  } catch (e) {
    return String(e?.message ?? e);
  }
}

/** The bytes as received, through AG-UI's own HTTP event-stream parsing. */
async function officialParse(raw) {
  const response = () => Promise.resolve(new Response(raw, { status: 200, headers: { "content-type": "text/event-stream" } }));
  return lastValueFrom(transformHttpEventStream(runHttpRequest(response)).pipe(toArray()));
}

const runs = [];
for (const file of readdirSync(transcripts).filter((f) => f.endsWith(".json")).sort()) {
  const doc = JSON.parse(readFileSync(join(transcripts, file), "utf8"));
  for (const e of doc.entries) if (e.response.body?.events) runs.push({ where: `${file} #${e.n} ${e.request.path.split("/").pop()}`, kind: e.request.path.endsWith("/surfaces") ? "surface" : "action", e });
}

if (runs.length) {
  const first = runs.find((r) => r.kind === "surface").e.response.body.events;
  control("the agent's first surface run, as received", true, schemaIssues(first).length === 0 && (await sequenceIssue(first)) === "");
  control("its first event without its type", false, schemaIssues([{ ...first[0], type: undefined }]).length === 0);
  const start = first.findIndex((x) => x.type === "TOOL_CALL_START");
  const noId = first.map((x, i) => (i === start ? { ...x, toolCallId: undefined } : x));
  control("its tool call start without its toolCallId", false, schemaIssues(noId).length === 0);
  const withoutStart = first.filter((x) => x.type !== "RUN_STARTED");
  const s1 = await sequenceIssue(withoutStart);
  control("the run without RUN_STARTED (verifyEvents)", false, s1 === "", s1);
  const end = first.findIndex((x) => x.type === "TOOL_CALL_END");
  const reordered = [...first];
  [reordered[start], reordered[end]] = [reordered[end], reordered[start]];
  const s2 = await sequenceIssue(reordered);
  control("the run with its tool call ended before it started (verifyEvents)", false, s2 === "", s2);
}

for (const { where, kind, e } of runs) {
  const { events, raw } = e.response.body;
  const parsed = await officialParse(raw).catch((x) => ({ error: String(x) }));
  add(`${where} bytes`, "AG-UI's own parser yields the events the agent read", !parsed.error && JSON.stringify(parsed) === JSON.stringify(events) ? "pass" : "fail", parsed.error ?? "");
  const issues = schemaIssues(events);
  add(`${where} events`, "each valid in @ag-ui/core EventSchemas", issues.length ? "fail" : "pass", issues.join(" | "));
  const seq = await sequenceIssue(events);
  add(`${where} sequence`, "accepted by @ag-ui/client verifyEvents", seq ? "fail" : "pass", seq);
  if (kind === "surface") {
    const startEvent = events.find((x) => x.type === "TOOL_CALL_START");
    const result = events.find((x) => x.type === "TOOL_CALL_RESULT");
    let ops = null;
    try {
      ops = JSON.parse(result.content)[A2UI_OPERATIONS_KEY];
    } catch {}
    const ok = startEvent?.toolCallName === GENERATE_A2UI_TOOL_NAME && Array.isArray(ops) && ops.length > 0 && ops.every((m) => typeof m.version === "string");
    add(`${where} result`, `a ${GENERATE_A2UI_TOOL_NAME} result: the toolkit's operations envelope of A2UI messages`, ok ? "pass" : "fail");
  } else {
    const named = events.filter((x) => x.type === "CUSTOM").map((x) => x.name);
    const ok = named.length > 0 && named.every((n) => n.startsWith("studio.action."));
    add(`${where} outcome`, "the action's outcome as studio.action.* custom events", ok ? "pass" : "fail", named.join(", "));
  }
}

const trustworthy = controls.length > 0 && controls.every((c) => c.trustworthy);
writeFileSync(join(work, "result-s3-agui.json"), JSON.stringify({ check: "s3-agui", versions, trustworthy, controls, results }, null, 1));
const counts = {};
for (const r of results) counts[r.outcome] = (counts[r.outcome] ?? 0) + 1;
console.log(`s3-agui: controls ${trustworthy ? "ok" : "NOT TRUSTWORTHY"}; ${Object.entries(counts).sort().map(([k, v]) => `${k} ${v}`).join(", ")}`);
