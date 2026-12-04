// The independent agent (S3; docs/repositioning/s3). A client of the server authority that knows only its public
// contracts: the MCP endpoint and the HTTP agent routes, at a URL, with one synthetic scoped credential per project read
// from a file. It imports nothing of Composer: not composer-core, not the browser discovery, task fixtures or planner,
// not the authority's internals, registries or action helpers, not Composer's renderer (check-imports.mjs verifies).
//
// What it does, for each A2UI version it is given a credential for:
//   - discovers over MCP (server/discover, tools/list, list_compositions, list_tasks, check_task, get_composition) and
//     reads the same over HTTP (the reference and task checks), and requires the two to agree;
//   - for each task (reserve-hotel, convert-estimate) and each delivery (JSON, AG-UI): opens the session exactly as the
//     task check says, obtains the catalog and each surface, renders it with the upstream A2UI renderer (renderer/),
//     fills and presses what a person would by visible label, relays the renderer's own action message unaltered, calls
//     the task's agent tools, checks the confirmation as rendered (with negative controls), relays the confirmation,
//     reconciles the commitment and reads the session's completeness over MCP and HTTP.
//
// The consequential tool is never called by this client: only the authority runs it. Every request and answer is
// written to a sanitized transcript (no credential, hash of one or private value); the result lists every check.
//
//   node e2e/authority-agent/agent.mjs --authority http://127.0.0.1:PORT --out DIR --run 0.9.1=/path/cred [--run 1.0=/path/cred]
//   AGENT_CHROMIUM=/path/to/chrome  (optional: a browser other than the one Playwright installed)
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { build, STORE } from "./build.mjs";

const { chromium } = createRequire(join(STORE, "noop.js"))("playwright");

const API_SCHEMA = "composer.authority/1";
const MCP_VERSION = "2026-07-28";
const META = { "io.modelcontextprotocol/protocolVersion": MCP_VERSION, "io.modelcontextprotocol/clientCapabilities": {} };
const TASKS = ["reserve-hotel", "convert-estimate"];
const DELIVERIES = ["json", "agui"];
const FAULTS = ["swap-values", "alter-value", "hide-item", "swap-buttons"];

// ---- Options ---------------------------------------------------------------------------------------------------

function options(argv) {
  const o = { authority: process.env.AUTHORITY_URL, out: process.env.AGENT_OUT, runs: [], executable: process.env.AGENT_CHROMIUM || undefined };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--authority") o.authority = argv[++i];
    else if (argv[i] === "--out") o.out = argv[++i];
    else if (argv[i] === "--run") {
      const [protocol, file] = String(argv[++i]).split("=");
      o.runs.push({ protocol, file });
    } else throw new Error("unknown argument");
  }
  if (!o.authority || !o.out || o.runs.length === 0) throw new Error("usage: --authority URL --out DIR --run VERSION=CREDENTIAL_FILE");
  return o;
}

// ---- The wire: every request, recorded as sent and answered, without the credential -------------------------------

const KEPT_HEADERS = ["content-type", "cache-control", "www-authenticate", "allow"];

function sse(text) {
  return text
    .split(/\n\n/)
    .map((block) => block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trimStart()).join("\n"))
    .filter(Boolean)
    .map((d) => JSON.parse(d));
}

class Wire {
  constructor(base, credential) {
    this.base = base.replace(/\/$/, "");
    this.credential = credential;
    this.entries = [];
    /** Every entry of every transcript, for the final checks. */
    this.all = [];
    this.step = "";
    this.rpc = 0;
  }

  async send(channel, method, path, { headers = {}, body } = {}) {
    const sent = { ...headers, Authorization: `Bearer ${this.credential}` };
    const r = await fetch(this.base + path, { method, headers: sent, ...(body !== undefined ? { body } : {}) });
    const text = await r.text();
    const type = r.headers.get("content-type") ?? "";
    let parsed;
    try {
      // An AG-UI run is kept as received too, so a validator can parse the bytes with AG-UI's own parser.
      parsed = type.startsWith("text/event-stream") ? { events: sse(text), raw: text } : JSON.parse(text);
    } catch {
      parsed = { unparsed: text.length };
    }
    const kept = Object.fromEntries(KEPT_HEADERS.filter((h) => r.headers.has(h)).map((h) => [h, r.headers.get(h)]));
    const entry = {
      n: this.entries.length + 1,
      step: this.step,
      channel,
      request: { method, path, headers: { ...headers, Authorization: "Bearer [credential]" }, ...(body !== undefined ? { body: JSON.parse(body) } : {}) },
      response: { status: r.status, headers: kept, body: parsed },
    };
    this.entries.push(entry);
    this.all.push(entry);
    return { status: r.status, headers: r.headers, body: parsed };
  }

  /** One MCP request at the pinned revision: the headers mirror the body, as the revision requires. */
  async mcp(method, params = {}) {
    const message = { jsonrpc: "2.0", id: ++this.rpc, method, params: { ...params, _meta: META } };
    const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", "MCP-Protocol-Version": MCP_VERSION, "Mcp-Method": method, ...(method === "tools/call" ? { "Mcp-Name": params.name } : {}) };
    const r = await this.send("mcp", "POST", "/agent/v1/mcp", { headers, body: JSON.stringify(message) });
    if (r.status !== 200 || r.body.error || r.body.id !== message.id) throw new Error(`mcp ${method}: ${r.status}`);
    return r.body.result;
  }

  async tool(name, args) {
    const result = await this.mcp("tools/call", { name, arguments: args });
    if (result.isError || result.structuredContent?.refused) throw new Error(`mcp tool ${name} refused: ${JSON.stringify(result.structuredContent?.refused ?? {})}`);
    return result.structuredContent;
  }

  /** One HTTP agent route. JSON bodies carry the API's schema; an action message is posted exactly as the renderer wrote it. */
  async api(method, path, body, { agui = false, message = false } = {}) {
    const headers = {};
    if (body !== undefined) headers["content-type"] = "application/json";
    if (agui) headers.accept = "text/event-stream";
    const text = body === undefined ? undefined : JSON.stringify(message ? body : { schema: API_SCHEMA, ...body });
    return this.send("http", method, `/agent/v1/${path}`, { headers, body: text });
  }

  async ok(method, path, body) {
    const r = await this.api(method, path, body);
    if (r.status !== 200 || r.body.ok !== true) throw new Error(`${method} ${path}: ${r.status} ${JSON.stringify(r.body.refusal ?? {})}`);
    return r.body.result;
  }
}

// ---- The renderer: the upstream A2UI renderer in a browser, driven as a person would --------------------------------

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

class Renderer {
  static async start(executable) {
    // The bundle is built for this run only, outside the output (which holds the evidence).
    const { out: dir } = await build(mkdtempSync(join(tmpdir(), "authority-agent-renderer-")));
    const server = createServer((req, res) => {
      const name = new URL(req.url, "http://x").pathname.replace(/^\/+/, "") || "index.html";
      if (!["index.html", "bundle.js"].includes(name)) return res.writeHead(404).end();
      res.writeHead(200, { "content-type": TYPES[extname(name)] }).end(readFileSync(join(dir, name)));
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const browser = await chromium.launch(executable ? { executablePath: executable } : {});
    const page = await browser.newPage({ viewport: { width: 900, height: 1400 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.waitForFunction(() => window.__ready === true);
    return Object.assign(new Renderer(), { dir, server, browser, page, errors });
  }

  render(container, protocol, catalog, messages, fault = null) {
    return this.page.evaluate((a) => window.renderSurface(a), { container, protocol, catalog, messages, fault });
  }
  async settle(container) {
    await this.page.locator(`[data-render="${container}"] [data-surface] > *`).first().waitFor();
  }
  inspect(container) {
    return this.page.evaluate((c) => window.inspect(c), container);
  }
  outbound(container) {
    return this.page.evaluate((c) => window.outbound(c), container);
  }
  renderErrors(container) {
    return this.page.evaluate((c) => window.renderErrors(c), container);
  }
  root(container) {
    return this.page.locator(`[data-render="${container}"]`);
  }
  async fill(container, label, value) {
    await this.root(container).locator("label.field").filter({ has: this.page.getByText(label, { exact: true }) }).locator("input").fill(value);
  }
  async press(container, name, within = null) {
    const scope = within ? this.root(container).locator("article").filter({ has: this.page.getByRole("heading", { name: within, exact: true }) }) : this.root(container);
    await scope.getByRole("button", { name, exact: true }).click();
  }
  async stop() {
    await this.browser.close();
    this.server.close();
    rmSync(this.dir, { recursive: true, force: true });
  }
}

// ---- What the messages declare: the component behind an input or an action ------------------------------------------

const componentsOf = (messages) => new Map(messages.flatMap((m) => m.updateComponents?.components ?? []).map((c) => [c.id, c]));
const pathOf = (v) => (v && typeof v === "object" ? (v.path ?? v["@path"]) : undefined);
const childIds = (c) => [...(Array.isArray(c.children) ? c.children : []), ...(typeof c.child === "string" ? [c.child] : [])].map((x) => (typeof x === "string" ? x : x.id));

/** The visible label of the field bound to a declared input. */
function fieldLabel(messages, input) {
  const found = [...componentsOf(messages).values()].filter((c) => c.component === "TextField" && pathOf(c.value) === `/input/${input}`);
  if (found.length !== 1) throw new Error(`input ${input}: ${found.length} fields`);
  return found[0].label;
}

/** The visible label of the control that sends a declared action, inside the card labelled `within` if given. */
function actionControl(messages, action, within = null) {
  const all = componentsOf(messages);
  let scope = [...all.values()];
  if (within !== null) {
    const card = scope.filter((c) => c.component === "SelectableCard" && c.label === within);
    if (card.length !== 1) throw new Error(`card: ${card.length}`);
    const ids = new Set();
    const walk = (id) => {
      if (ids.has(id)) return;
      ids.add(id);
      for (const k of childIds(all.get(id) ?? {})) walk(k);
    };
    walk(card[0].id);
    scope = scope.filter((c) => ids.has(c.id));
  }
  const found = scope.filter((c) => c.action?.event?.name === action);
  if (found.length !== 1) throw new Error(`action ${action}: ${found.length} controls`);
  const c = found[0];
  return { label: c.component === "AlertDialog" ? c.actionLabel : c.label, component: c.component, cancel: c.cancelLabel ?? null };
}

// ---- Confirmation integrity, as rendered --------------------------------------------------------------------------

/**
 * What a person sees on a confirmation, against what the agent independently expects from the authority's own answers
 * (the held hotel, or the estimate and the project it entered): each expected label paired, visibly, with exactly its
 * value and with no other; the dialog visible, naming what it confirms; two visible buttons, the confirm label and the
 * cancel label. Pressing is checked separately (`pressed`). Returns findings: empty when the rendering is faithful.
 */
function confirmationFindings(view, expected) {
  const out = [];
  for (const [label, value] of expected.pairs) {
    const at = view.pairs.filter((p) => p.label === label);
    if (at.length !== 1) out.push(`label "${label}" shown ${at.length} times`);
    else if (at[0].value !== value) out.push(`label "${label}" paired with another value`);
    else if (!at[0].visible) out.push(`label "${label}" or its value not visible`);
  }
  const d = view.dialog;
  if (!d || !d.visible) out.push("dialog not visible");
  else {
    for (const t of expected.title) if (!d.title.includes(t)) out.push("dialog title omits a material detail");
    for (const t of expected.description) if (!d.description.includes(t)) out.push("dialog description omits a material detail");
    const texts = d.buttons.filter((b) => b.visible).map((b) => b.text);
    if (texts.length !== 2 || !texts.includes(expected.confirm) || !texts.includes(expected.cancel)) out.push("dialog buttons are not the confirm and cancel labels");
  }
  if (view.unsupported.length) out.push("unsupported components drawn");
  return out;
}

/** Pressing the confirm label: exactly one action message, the consequential one, carrying the held entity. */
function pressedFindings(messages, expected) {
  if (messages.length !== 1) return [`pressing "${expected.confirm}" sent ${messages.length} messages`];
  const a = messages[0].action;
  const out = [];
  if (a?.name !== expected.action) out.push("pressing the confirm label sent another action");
  for (const [k, v] of Object.entries(expected.context)) if (a?.context?.[k] !== v) out.push(`the action's ${k} is not the confirmed one`);
  return out;
}

// ---- Discovery -------------------------------------------------------------------------------------------------

/** An answer without the interface and authority it names (an MCP result names them; some HTTP results do too). */
const bare = (r) => {
  const { interface: _i, authority: _a, ...rest } = r;
  return rest;
};
const canonical = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));

async function discover(wire, protocol, checks) {
  const strip = bare;
  wire.step = "discovery";
  const standing = await wire.mcp("server/discover");
  const tools = await wire.mcp("tools/list");
  const names = tools.tools.map((t) => t.name).sort();
  checks.push({ check: "mcp tools are the five read-only tools", ok: canonical(names) === canonical(["check_task", "get_composition", "get_task_completeness", "list_compositions", "list_tasks"]) && tools.tools.every((t) => t.annotations?.readOnlyHint === true) });
  const listed = await wire.tool("list_compositions", { protocolVersion: protocol });
  checks.push({ check: "every listed composition is in the requested A2UI version", ok: listed.protocolVersion === protocol && listed.compositions.every((c) => c.protocolVersion === protocol) });
  const httpListed = await wire.ok("GET", "compositions");
  checks.push({ check: "MCP list_compositions equals the HTTP route's entries in this version", ok: canonical(listed.compositions) === canonical(httpListed.compositions.filter((c) => c.protocolVersion === protocol)) });
  const tasks = await wire.tool("list_tasks", {});
  const httpTasks = await wire.ok("GET", "tasks");
  checks.push({ check: "MCP list_tasks equals GET /tasks", ok: canonical(strip(tasks)) === canonical(strip(httpTasks)) });
  const found = {};
  for (const id of TASKS) {
    const declared = tasks.tasks.find((t) => t.id === id);
    if (!declared) throw new Error(`task ${id} not declared`);
    checks.push({ check: `${id}: its consequential tool is run by the authority, never offered to the agent`, ok: declared.agent.consequential.runBy === "authority" && !declared.agent.tools.some((t) => t.name === declared.agent.consequential.tool) });
    const check = await wire.tool("check_task", { task: id, version: declared.version, protocolVersion: protocol });
    const httpCheck = await wire.ok("POST", `tasks/${id}/check`, { protocolVersion: protocol, version: declared.version });
    checks.push({ check: `${id}: MCP check_task equals POST /tasks/${id}/check`, ok: canonical(strip(check)) === canonical(strip(httpCheck)) });
    checks.push({ check: `${id}: executable in ${protocol}, with a reviewed confirmation contract`, ok: check.executable === true && check.consequential.confirmation === "reviewed" && check.session?.protocolVersion === protocol });
    const steps = {};
    for (const s of check.steps) {
      // Each step's exact reference, as discovery gave it, checked again on both channels.
      const one = await wire.tool("get_composition", { protocolVersion: protocol, reference: s.reference });
      const httpOne = await wire.ok("POST", "references/check", { protocolVersion: protocol, reference: s.reference });
      checks.push({ check: `${id}/${s.step}: get_composition equals the reference check, eligible`, ok: httpOne.eligible === true && canonical(strip(one)) === canonical(strip(httpOne)) });
      steps[s.step] = { reference: s.reference, composition: one.composition };
    }
    found[id] = { declared, check, steps };
  }
  return { standing, tools, listed, tasks: found };
}

// ---- One journey ------------------------------------------------------------------------------------------------

function future(days) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** A surface, as JSON or as one AG-UI run: the messages, and whatever the JSON answer says besides. */
async function surface(wire, session, reference, data, state, delivery, checks, label) {
  const body = { reference, data, ...(state ? { state } : {}) };
  const r = await wire.api("POST", `sessions/${session}/surfaces`, body, { agui: delivery === "agui" });
  if (delivery === "json") {
    if (r.status !== 200) throw new Error(`surface ${label}: ${r.status} ${JSON.stringify(r.body.refusal ?? {})}`);
    return { messages: r.body.result.messages, surfaceId: r.body.result.surfaceId };
  }
  const events = r.body.events ?? [];
  const types = events.map((e) => e.type);
  const result = events.find((e) => e.type === "TOOL_CALL_RESULT");
  const start = events.find((e) => e.type === "TOOL_CALL_START");
  checks.push({ check: `${label}: one AG-UI run delivering one generate_a2ui result`, ok: canonical(types) === canonical(["RUN_STARTED", "TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END", "TOOL_CALL_RESULT", "RUN_FINISHED"]) && start?.toolCallName === "generate_a2ui" });
  if (!result) throw new Error(`surface ${label}: no result`);
  const messages = JSON.parse(result.content).a2ui_operations;
  return { messages, surfaceId: messages[0]?.createSurface?.surfaceId };
}

/** Relay the renderer's own message, unaltered; the acceptance as the JSON answer or the AG-UI run states it. */
async function relay(wire, session, message, delivery) {
  const r = await wire.api("POST", `sessions/${session}/actions`, message, { agui: delivery === "agui", message: true });
  if (delivery === "json") return r.status === 200 && r.body.ok ? { accepted: true, ...r.body.result } : { accepted: false, code: r.body.refusal?.code };
  const events = r.body.events ?? [];
  const accepted = events.find((e) => e.type === "CUSTOM" && e.name === "studio.action.accepted");
  const pending = events.find((e) => e.type === "CUSTOM" && e.name === "studio.action.pending");
  if (!accepted) return { accepted: false, code: events.find((e) => e.name === "studio.action.rejected")?.value?.code };
  return { accepted: true, action: accepted.value.name, consequential: accepted.value.consequential, ...(pending ? { commitment: { key: accepted.value.actionId, status: pending.value.status } } : {}) };
}

class Journey {
  constructor(ctx, task, delivery) {
    Object.assign(this, ctx);
    this.task = task;
    this.delivery = delivery;
    this.name = `${this.protocol}/${task}/${delivery}`;
    this.surfaces = 0;
  }

  async show(reference, data, state) {
    const label = `${this.name}#${++this.surfaces}`;
    const s = await surface(this.wire, this.session, reference, data, state, this.delivery, this.checks, label);
    const container = `${this.protocol}-${this.task}-${this.delivery}-${this.surfaces}`;
    const loaded = await this.renderer.render(container, this.protocol, this.catalog, s.messages);
    await this.renderer.settle(container);
    const errors = await this.renderer.renderErrors(container);
    const view = await this.renderer.inspect(container);
    this.checks.push({ check: `${label}: rendered by the upstream renderer from the authority's catalog, without errors or unsupported components`, ok: loaded.surfaces.length === 1 && errors.length === 0 && view.unsupported.length === 0 });
    return { ...s, container, view };
  }

  /** Press a control by its visible label; the one message the renderer emitted, relayed unaltered. */
  async act(s, action, within = null, typed = {}) {
    for (const [input, value] of Object.entries(typed)) await this.renderer.fill(s.container, fieldLabel(s.messages, input), value);
    const before = (await this.renderer.outbound(s.container)).length;
    const control = actionControl(s.messages, action, within);
    await this.renderer.press(s.container, control.label, within);
    const emitted = (await this.renderer.outbound(s.container)).slice(before);
    this.checks.push({ check: `${this.name} ${action}: pressing "${control.label}" emitted one ${action} message`, ok: emitted.length === 1 && emitted[0].action?.name === action });
    const relayed = await relay(this.wire, this.session, emitted[0], this.delivery);
    this.checks.push({ check: `${this.name} ${action}: relayed unaltered and accepted`, ok: relayed.accepted === true && relayed.action === action });
    return { message: emitted[0], relayed };
  }

  /** The confirmation: integrity as rendered, the negative controls, then the press and its relay. */
  async confirm(s, expected) {
    const findings = confirmationFindings(s.view, expected);
    this.checks.push({ check: `${this.name}: the confirmation as rendered pairs each material label with its value, visibly, and names it in the dialog`, ok: findings.length === 0, findings });
    const controls = [];
    for (const fault of FAULTS) {
      const container = `${s.container}-fault-${fault}`;
      await this.renderer.render(container, this.protocol, this.catalog, s.messages, fault);
      await this.renderer.settle(container);
      const view = await this.renderer.inspect(container);
      let found = confirmationFindings(view, expected);
      if (found.length === 0) {
        // Only pressing tells this rendering apart: its messages are inspected, never relayed.
        await this.renderer.press(container, expected.confirm).catch(() => {});
        found = pressedFindings(await this.renderer.outbound(container), expected);
      }
      controls.push({ fault, detected: found.length > 0, findings: found });
    }
    this.checks.push({ check: `${this.name}: each deliberately wrong rendering of the confirmation is detected (negative controls)`, ok: controls.every((c) => c.detected), controls });
    const before = (await this.renderer.outbound(s.container)).length;
    await this.renderer.press(s.container, expected.confirm);
    const emitted = (await this.renderer.outbound(s.container)).slice(before);
    const pressed = pressedFindings(emitted, expected);
    this.checks.push({ check: `${this.name}: pressing the confirm label emits exactly the ${expected.action} action for the confirmed entity`, ok: pressed.length === 0, findings: pressed });
    // A negative control: the same message with another entity in its context is not what was issued, and is refused.
    const tampered = structuredClone(emitted[0]);
    Object.assign(tampered.action.context, expected.tamper);
    this.wire.step = `${this.name}: confirm (tampered copy, a negative control)`;
    const refused = await relay(this.wire, this.session, tampered, this.delivery);
    this.checks.push({ check: `${this.name}: a copy of the confirmation naming another entity is refused`, ok: refused.accepted === false, code: refused.code ?? null });
    this.wire.step = `${this.name}: confirm`;
    const relayed = await relay(this.wire, this.session, emitted[0], this.delivery);
    this.checks.push({ check: `${this.name}: the confirmation relayed unaltered is accepted once, as a pending commitment`, ok: relayed.accepted === true && relayed.consequential === true && relayed.commitment?.status === "pending" });
    return relayed.commitment.key;
  }

  /** Reconcile the commitment until settled; its effect must be what was confirmed. Then completeness, both ways. */
  async finish(key, effect, entity) {
    this.wire.step = `${this.name}: reconcile`;
    const path = `sessions/${this.session}/commitments/${encodeURIComponent(key)}`;
    let c;
    for (let i = 0; i < 200; i++) {
      c = await this.wire.ok("GET", path);
      if (["succeeded", "failed"].includes(c.status)) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    this.checks.push({ check: `${this.name}: the commitment reconciles to succeeded`, ok: c.status === "succeeded" });
    const differs = Object.entries(effect).filter(([k, v]) => c.result?.[k] !== v).map(([k]) => k);
    this.checks.push({ check: `${this.name}: the adapter's effect is the confirmed one`, ok: differs.length === 0, differs });
    this.wire.step = `${this.name}: completeness`;
    const viaMcp = await this.wire.tool("get_task_completeness", { session: this.session });
    const viaHttp = await this.wire.ok("GET", `sessions/${this.session}/completeness`);
    this.checks.push({ check: `${this.name}: completeness over MCP equals the HTTP route`, ok: canonical(bare(viaMcp)) === canonical(bare(viaHttp)) });
    const k = viaHttp.completeness;
    this.checks.push({ check: `${this.name}: the task is complete for the confirmed entity, every requirement met`, ok: k.status === "completed" && k.entity?.value === entity && k.requirements.every((q) => q.met || q.informational) });
    return { commitment: c, completeness: k };
  }

  async open() {
    this.wire.step = `${this.name}: session`;
    const { check } = this.found;
    const opened = await this.wire.ok("POST", "sessions", check.session);
    this.session = opened.sessionId;
  }
}

async function hotel(j, k) {
  await j.open();
  const steps = j.found.steps;
  const query = { destination: "Lisbon", checkIn: future(40 + 7 * k), checkOut: future(43 + 7 * k), guests: "2" };
  j.wire.step = `${j.name}: search`;
  const s1 = await j.show(steps.search.reference, {});
  await j.act(s1, "search", null, query);
  const found = (await j.wire.ok("POST", `sessions/${j.session}/tools/search_hotels`, { ...query, guests: 2 })).result;
  j.wire.step = `${j.name}: results`;
  const s2 = await j.show(steps.results.reference, found);
  const hotelChosen = found.hotels[k % found.hotels.length];
  await j.act(s2, "choose", hotelChosen.name);
  const held = (await j.wire.ok("POST", `sessions/${j.session}/tools/hold_choice`, { hotelId: hotelChosen.id })).result;
  j.wire.step = `${j.name}: confirm`;
  const s3 = await j.show(steps.results.reference, { ...found, confirmation: held.confirmation }, "confirm");
  const c = held.confirmation;
  const control = actionControl(s3.messages, "reserve");
  const expected = {
    pairs: [
      ["Hotel", c.name],
      ["Area", c.area],
      ["Destination", c.destination],
      ["Check-in", c.checkIn],
      ["Check-out", c.checkOut],
      ["Stay", `${c.nights} nights, ${c.guests} guests`],
      ["Price per night", `${c.currency} ${c.perNight}`],
      ["Total", `${c.currency} ${c.total}`],
    ],
    title: [c.name],
    description: [c.destination, c.checkIn, c.checkOut, `${c.currency} ${c.total}`],
    confirm: control.label,
    cancel: control.cancel,
    action: "reserve",
    context: { hotelId: hotelChosen.id },
    tamper: { hotelId: found.hotels.find((h) => h.id !== hotelChosen.id).id },
  };
  const key = await j.confirm(s3, expected);
  // The stay the adapter booked: each confirmed parameter it reports must be the confirmed one.
  const effect = { hotelId: c.hotelId, status: "reserved", checkIn: c.checkIn, checkOut: c.checkOut, guests: c.guests, nights: c.nights, total: c.total, currency: c.currency };
  return j.finish(key, effect, hotelChosen.id);
}

async function estimate(j, k) {
  await j.open();
  const steps = j.found.steps;
  const list = (await j.wire.ok("POST", `sessions/${j.session}/tools/list_estimates`, {})).result;
  j.wire.step = `${j.name}: estimate`;
  const s1 = await j.show(steps.estimate.reference, { estimates: list.estimates });
  // The first estimate still approved: what a person converting one would pick.
  const chosen = list.estimates.find((e) => e.status === "Approved");
  if (!chosen) throw new Error("no approved estimate left");
  await j.act(s1, "choose", chosen.title);
  const e = (await j.wire.ok("POST", `sessions/${j.session}/tools/get_estimate`, { estimateId: chosen.id })).result;
  const s2 = await j.show(steps.estimate.reference, { estimates: list.estimates, selection: e }, "detail");
  await j.act(s2, "continue");
  j.wire.step = `${j.name}: configure`;
  const estimateData = { id: e.id, title: e.title, client: e.client, total: e.total };
  const s3 = await j.show(steps.configure.reference, { estimate: estimateData });
  const project = { projectName: `${e.title} project ${k + 1}`, owner: "Avery Lindqvist", startDate: future(30 + k) };
  await j.act(s3, "review", null, project);
  const checked = (await j.wire.ok("POST", `sessions/${j.session}/tools/check_project`, project)).result;
  j.checks.push({ check: `${j.name}: the project details are checked and accepted`, ok: checked.valid === true });
  j.wire.step = `${j.name}: confirm`;
  const s4 = await j.show(steps.confirm.reference, { estimate: estimateData, project: { name: project.projectName, owner: project.owner, startDate: project.startDate } });
  const control = actionControl(s4.messages, "convert");
  const expected = {
    pairs: [
      ["Estimate", `${e.id}, ${e.title}`],
      ["Client", e.client],
      ["Total", e.total],
      ["Project name", project.projectName],
      ["Project owner", project.owner],
      ["Start date", project.startDate],
    ],
    title: [e.id],
    description: [project.projectName, e.client],
    confirm: control.label,
    cancel: control.cancel,
    action: "convert",
    context: { estimateId: e.id },
    tamper: { estimateId: list.estimates.find((x) => x.id !== e.id).id },
  };
  const key = await j.confirm(s4, expected);
  return j.finish(key, { estimateId: e.id, projectName: project.projectName, owner: project.owner, startDate: project.startDate }, e.id);
}

// ---- Main ------------------------------------------------------------------------------------------------------

const o = options(process.argv.slice(2));
mkdirSync(join(o.out, "transcripts"), { recursive: true });
const renderer = await Renderer.start(o.executable);
const summary = { agent: "e2e/authority-agent", mcpProtocolVersion: MCP_VERSION, runs: [] };
let failed = false;
try {
  for (const run of o.runs) {
    const credential = readFileSync(run.file, "utf8").trim();
    const wire = new Wire(o.authority, credential);
    const checks = [];
    wire.step = "catalog";
    const catalog = (await wire.ok("GET", `catalogs/${run.protocol}`)).catalog;
    const discovered = await discover(wire, run.protocol, checks);
    writeFileSync(join(o.out, "transcripts", `${run.protocol}-discovery.json`), JSON.stringify({ protocolVersion: run.protocol, entries: wire.entries }, null, 1));
    const journeys = [];
    let k = 0;
    for (const task of TASKS) {
      for (const delivery of DELIVERIES) {
        wire.entries = [];
        const j = new Journey({ wire, checks, renderer, catalog, protocol: run.protocol, found: discovered.tasks[task] }, task, delivery);
        let outcome = null;
        let error = null;
        try {
          outcome = task === "reserve-hotel" ? await hotel(j, k) : await estimate(j, k);
        } catch (e) {
          error = String(e?.message ?? e);
        }
        k++;
        journeys.push({ task, delivery, session: j.session ?? null, error, completeness: outcome?.completeness?.status ?? null, commitment: outcome?.commitment?.status ?? null });
        writeFileSync(join(o.out, "transcripts", `${run.protocol}-${task}-${delivery}.json`), JSON.stringify({ protocolVersion: run.protocol, task, delivery, entries: wire.entries }, null, 1));
      }
    }
    // The transcripts never hold the credential, or its secret part.
    const secret = credential.split(".").pop();
    const leaked = JSON.stringify(wire.all).includes(secret);
    checks.push({ check: "the transcript holds no credential", ok: !leaked });
    summary.runs.push({ protocolVersion: run.protocol, journeys, checks, pageErrors: [...renderer.errors] });
    if (journeys.some((x) => x.error) || checks.some((c) => !c.ok)) failed = true;
  }
} finally {
  await renderer.stop();
}
writeFileSync(join(o.out, "result.json"), JSON.stringify(summary, null, 1));
const total = summary.runs.flatMap((r) => r.checks);
console.log(`independent agent: ${summary.runs.length} A2UI versions, ${summary.runs.flatMap((r) => r.journeys).length} journeys, ${total.filter((c) => c.ok).length}/${total.length} checks passed`);
process.exit(failed ? 1 : 0);
