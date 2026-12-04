/**
 * The authority's startup verification (S1b; repeated for S1c and, with the synthetic adapters' Durable Object class
 * and an agent's whole execution lifecycle, for S2b): the complete authority bundle (authentication, routing, the directory, the Durable
 * Object implementation and its storage discipline, the engine with its build-time gate preparation; with S3, the agent's
 * discovery routes and every MCP method and tool), measured the
 * way S1a measured its representative startup (packages/worker-runtime/scripts/startup.mjs), and against the same
 * 700 ms target.
 *
 *   1. workerd CPU: CPU time of the workerd process (every thread, from /proc schedstat) once the runtime reports it
 *      ready, and of its busiest thread, for each entry and for a control Worker, alternately, each in a fresh
 *      process (a cold start). Every run uses the same runtime configuration: the proposed bindings (two SQLite
 *      Durable Object classes since S2b, one D1 database) and the Access settings, so only the module differs. The
 *      control exports empty Durable Object classes and does nothing at startup.
 *   2. workerd wall-clock, the same way.
 *   3. Code generation at startup and while serving, counted from before the authority's first module evaluates (a
 *      separate build with a counter installed first), across a full lifecycle of requests.
 *
 * Entries: the authority bundle, and S1a's B1 representative startup in the same configuration and session, for
 * comparison. Usage: node scripts/startup.mjs [runs=15] [out=docs/repositioning/s3/startup-results.json]
 * Nothing is sent anywhere. Linux only (it reads /proc). A local measurement is not proof about a deployment.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { build as esbuild } from "esbuild";
import { pathToFileURL } from "node:url";
import { bundle, ROOT, RUNTIME } from "./bundle.mjs";

const runs = Number(process.argv[2] ?? 15);
const outFile = process.argv[3] ?? join(ROOT, "../../docs/repositioning/s3/startup-results.json");
const dir = mkdtempSync(join(tmpdir(), "s1b-startup-"));
const ISSUER = "https://synthetic-team.cloudflareaccess.com";
const AUD = "a".repeat(64);
const { privateKey, publicKey } = await generateKeyPair("RS256", { extractable: true });
const JWKS = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: "k", alg: "RS256", use: "sig" }] });
// The issuer's published keys, answered locally (the bundle has no other trust root).
const outboundService = (request) => (new URL(request.url).href === `${ISSUER}/cdn-cgi/access/certs` ? new Response(JWKS, { headers: { "content-type": "application/json" } }) : new Response("unavailable", { status: 503 }));

function options(file, persist) {
  return convertV4MiniflareOptions({
    modules: [{ type: "ESModule", path: "worker.mjs", contents: readFileSync(file, "utf8") }],
    compatibilityDate: RUNTIME.compatibilityDate,
    compatibilityFlags: RUNTIME.compatibilityFlags,
    durableObjects: { PROJECTS: { className: "ProjectAuthority", useSQLite: true }, ADAPTERS: { className: "SyntheticAdapter", useSQLite: true } },
    d1Databases: { DIRECTORY: "directory" },
    bindings: { ACCESS_ISSUER: ISSUER, ACCESS_AUD: AUD },
    outboundService,
    ...(persist ? { resourcePersistencePath: persist } : {}),
    handleStructuredLogs: () => {},
  });
}

/** The workerd processes this process started, with their CPU time so far (ms, all threads) and their busiest thread. */
function workerdCpu() {
  const out = [];
  for (const pid of readdirSync("/proc").filter((p) => /^\d+$/.test(p))) {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      const ppid = Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1]);
      const comm = stat.slice(stat.indexOf("(") + 1, stat.lastIndexOf(")"));
      if (ppid !== process.pid || !comm.startsWith("workerd")) continue;
      let ns = 0;
      let busiest = 0;
      for (const tid of readdirSync(`/proc/${pid}/task`)) {
        const t = Number(readFileSync(`/proc/${pid}/task/${tid}/schedstat`, "utf8").split(" ")[0]);
        ns += t;
        busiest = Math.max(busiest, t);
      }
      out.push({ cpuMs: ns / 1e6, busiestThreadMs: busiest / 1e6 });
    } catch {
      // a process that ended while being read
    }
  }
  return out;
}

async function coldStart(file) {
  const t0 = performance.now();
  const mf = new Miniflare(options(file));
  await mf.ready;
  const wallMs = performance.now() - t0;
  const procs = workerdCpu();
  if (procs.length !== 1) throw new Error(`expected one workerd process, found ${procs.length}`);
  // The Worker that started is the one measured: it answers (the authority refuses an unauthenticated request).
  const status = (await mf.dispatchFetch("http://authority.local/admin/v1/whoami")).status;
  await mf.dispose();
  if (status !== 401 && status !== 200) throw new Error(`unexpected status ${status}`);
  return { wallMs, ...procs[0] };
}

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const r = (x) => Math.round(x * 10) / 10;
  return { n: s.length, min: r(s[0]), median: r(q(0.5)), p90: r(q(0.9)), max: r(s[s.length - 1]) };
};

function summarize(xs, c) {
  return {
    cpuMs: { entry: stats(xs.map((x) => x.cpuMs)), minusControl: stats(xs.map((x, i) => x.cpuMs - c[i].cpuMs)) },
    busiestThreadCpuMs: { entry: stats(xs.map((x) => x.busiestThreadMs)), minusControl: stats(xs.map((x, i) => x.busiestThreadMs - c[i].busiestThreadMs)) },
    wallClockMs: { entry: stats(xs.map((x) => x.wallMs)), minusControl: stats(xs.map((x, i) => x.wallMs - c[i].wallMs)) },
    samplesRaw: { cpuMs: xs.map((x) => Math.round(x.cpuMs)), busiestThreadCpuMs: xs.map((x) => Math.round(x.busiestThreadMs)), wallClockMs: xs.map((x) => Math.round(x.wallMs)) },
    samplesMinusControl: { cpuMs: xs.map((x, i) => Math.round(x.cpuMs - c[i].cpuMs)), busiestThreadCpuMs: xs.map((x, i) => Math.round(x.busiestThreadMs - c[i].busiestThreadMs)), wallClockMs: xs.map((x, i) => Math.round(x.wallMs - c[i].wallMs)) },
  };
}

/**
 * The S1b bundle with a code-generation counter installed before its first module evaluates, driven through a full
 * lifecycle: sign-in, a project, roles, a packaged sample, validations, approvals, a withdrawal, a restoration,
 * every read, and a disablement with its fan-out. Each request's local wall-clock is recorded too.
 */
async function lifecycle() {
  const wrapper = join(dir, "count-entry.mjs");
  writeFileSync(
    wrapper,
    `import { countCodeGeneration } from ${JSON.stringify(join(ROOT, "../../packages/worker-runtime/src/codegen-counter.ts"))};
const counter = countCodeGeneration();
const authority = await import(${JSON.stringify(join(ROOT, "src/index.ts"))});
const atStartup = counter.count;
export const ProjectAuthority = authority.ProjectAuthority;
export const SyntheticAdapter = authority.SyntheticAdapter;
export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === "/__count") return Response.json({ atStartup, whileServing: counter.count - atStartup });
    return authority.default.fetch(request, env, ctx);
  },
};
`,
  );
  const counted = await bundle(wrapper, join(dir, "counted.mjs"));
  const mf = new Miniflare(options(counted.outfile, join(dir, "state")));
  const timings = {};
  try {
    const db = await mf.getD1Database("DIRECTORY");
    for (const file of readdirSync(join(ROOT, "migrations/d1")).filter((f) => f.endsWith(".sql")).sort()) {
      for (const line of readFileSync(join(ROOT, "migrations/d1", file), "utf8").split("\n")) if (line.trim() && !line.startsWith("--")) await db.prepare(line).run();
    }
    // The account owner's first toolchain epoch, naming this build.
    const helper = join(dir, "build-identity.mjs");
    await esbuild({ entryPoints: [join(ROOT, "src/build.ts")], outfile: helper, bundle: true, format: "esm", platform: "node", logLevel: "silent" });
    const { buildIdentity } = await import(pathToFileURL(helper).href);
    const build = await buildIdentity(JSON.parse(readFileSync(join(ROOT, "prepared-gates.lock.json"), "utf8")), counted.sourceSha256);
    await db.prepare(`INSERT INTO toolchain_epochs (epoch, build_sha256, state, recorded_at_ms, not_before_ms, activated_at_ms, lifetime_ms, tolerance_ms) VALUES (1, ?1, 'active', 0, 0, 0, 10000, 1000)`).bind(build).run();
    const tenant = "1".repeat(32);
    const admin = "2".repeat(32);
    await db.batch([
      db.prepare(`INSERT INTO tenants VALUES (?1, 'bench', 'active', '2026-11-30')`).bind(tenant),
      db.prepare(`INSERT INTO people (person_id, tenant_id, email_lower, status, created_at) VALUES (?1, ?2, 'admin@example.test', 'invited', '2026-11-30')`).bind(admin, tenant),
      db.prepare(`INSERT INTO tenant_admins VALUES (?1, ?2, '2026-11-30', NULL)`).bind(tenant, admin),
    ]);
    const now = Math.floor(Date.now() / 1000);
    const tok = await new SignJWT({ email: "admin@example.test", type: "app" }).setProtectedHeader({ alg: "RS256", kid: "k" }).setIssuer(ISSUER).setAudience(AUD).setSubject("bench-admin").setIssuedAt(now).setExpirationTime(now + 3600).sign(privateKey);
    const call = async (name, method, path, body) => {
      const t0 = performance.now();
      const r = await mf.dispatchFetch(`http://authority.local${path}`, { method, headers: { "Cf-Access-Jwt-Assertion": tok, "X-Composer-Request": "1", "content-type": "application/json" }, body: body ? JSON.stringify({ schema: "composer.authority/1", ...body }) : undefined });
      const json = await r.json();
      (timings[name] ??= []).push(Math.round(performance.now() - t0));
      if (!json.ok) throw new Error(`${name}: ${JSON.stringify(json)}`);
      return json.result;
    };
    await call("whoami", "GET", "/admin/v1/whoami");
    for (let i = 0; i < 3; i++) {
      const { projectId } = await call("project.create", "POST", `/admin/v1/t/${tenant}/projects`, { slug: `bench-${i}` });
      const P = (rest) => `/admin/v1/t/${tenant}/p/${projectId}/${rest}`;
      for (const role of ["viewer", "author", "approver"]) await call(i === 0 && role === "viewer" ? "first request to a new project object" : "role.grant", "PUT", P(`members/${admin}`), { role });
      const { definitionSha256: sha } = await call("candidate.packaged", "POST", P("candidates/packaged"), { composition: "hotel-results", version: 1 });
      for (const v of ["0.9.1", "1.0"]) {
        const { validationId } = await call("definition.validate", "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: v });
        const { generation } = await call("read.authority", "GET", P("authority"));
        await call("definition.approve", "POST", P("definitions/hotel-results/1/approvals"), { definitionSha256: sha, protocolVersion: v, validationId, expectedGeneration: generation });
      }
      const { withdrawalId } = await call("definition.withdraw", "POST", P("definitions/hotel-results/1/withdrawals"), { definitionSha256: sha, reasonCode: "other" });
      const { validationId } = await call("definition.validate", "POST", P("definitions/hotel-results/1/validations"), { definitionSha256: sha, protocolVersion: "1.0" });
      await call("definition.restore", "POST", P("definitions/hotel-results/1/restorations"), { definitionSha256: sha, protocolVersion: "1.0", validationId, withdrawalIds: [withdrawalId] });
      await call("read.definitions", "GET", P("definitions"));
      await call("read.audit", "GET", P("audit"));
    }
    await execution(call, mf, tenant, admin, timings);
    const { personId } = await call("person.invite", "POST", `/admin/v1/t/${tenant}/people`, { email: "leaver@example.test" });
    const fanout = await call("person.disable (fan-out to 4 projects)", "POST", `/admin/v1/t/${tenant}/people/${personId}/disable`);
    if (!fanout.complete) throw new Error("fan-out incomplete");
    const counts = await (await mf.dispatchFetch("http://authority.local/__count")).json();
    return { codeGeneration: counts, requestWallClockMs: Object.fromEntries(Object.entries(timings).map(([k, v]) => [k, stats(v)])) };
  } finally {
    await mf.dispose();
  }
}

/**
 * S2b: an agent's whole execution lifecycle, served by the same counted bundle: a publisher's audience, two uploaded
 * candidates approved and published (the tests' own: a non-private search, and results that can confirm a
 * reservation), a credential, and then the agent's session, surfaces, tools, actions (the person's choice among the
 * results included), a confirmation issued from the server's own snapshot, a consequential acceptance, its dispatch
 * by the alarm to the synthetic adapter, the commitment's reconciliation read and completeness.
 *
 * S3: before the session, the agent discovers over HTTP (compositions, the references, the tasks, the task check) and
 * over MCP (server/discover, tools/list, and each read-only tool), and opens the session the task check names; after
 * it, completeness over MCP too. So the counter covers every discovery and MCP path while serving.
 */
async function execution(call, mf, tenant, admin, timings) {
  const sidecar = JSON.parse(readFileSync(join(ROOT, "../../packages/contracts/astryx.compositions.json"), "utf8"));
  const { projectId } = await call("project.create", "POST", `/admin/v1/t/${tenant}/projects`, { slug: "bench-exec" });
  const P = (rest) => `/admin/v1/t/${tenant}/p/${projectId}/${rest}`;
  for (const role of ["viewer", "author", "approver", "publisher"]) await call("role.grant", "PUT", P(`members/${admin}`), { role });
  // The candidates the S2b tests publish (test/candidates.ts). Since the review's B2, hotel-results v1 cannot confirm
  // a reservation: v3 shows every detail the reservation binds.
  const built = join(dir, "candidates.mjs");
  await esbuild({ entryPoints: [join(ROOT, "test/candidates.ts")], outfile: built, bundle: true, format: "esm", platform: "node", logLevel: "silent" });
  const { hotelSearchV2, hotelResultsV3 } = await import(pathToFileURL(built).href);
  const upload = (definition) => call("candidate.submit", "POST", P("candidates"), { sidecarVersion: sidecar.compositionsSidecar, reference: sidecar.reference, baseSha256: sidecar.baseSha256, definition });
  const search = await upload(hotelSearchV2());
  const results = await upload(hotelResultsV3());
  const { audienceId } = await call("audience.create", "POST", P("audiences"), { slug: "agents" });
  const refs = {};
  for (const [composition, version, sha] of [["hotel-search", 2, search.definitionSha256], ["hotel-results", 3, results.definitionSha256]]) {
    const { validationId } = await call("definition.validate", "POST", P(`definitions/${composition}/${version}/validations`), { definitionSha256: sha, protocolVersion: "0.9.1" });
    const { generation } = await call("read.authority", "GET", P("authority"));
    const a = await call("definition.approve", "POST", P(`definitions/${composition}/${version}/approvals`), { definitionSha256: sha, protocolVersion: "0.9.1", validationId, expectedGeneration: generation });
    await call("publication.create", "POST", P("publications"), { composition, version, definitionSha256: sha, protocolVersion: "0.9.1", approvalId: a.approvalId, approvalGeneration: a.generation, audienceId });
    refs[composition] = { composition, version, definitionSha256: sha };
  }
  const { credential } = await call("credential.issue", "POST", P("credentials"), { label: "bench", audienceId, scopes: ["discover", "session", "act"], expiresAt: Date.now() + 86_400_000 });
  const agent = async (name, method, path, body, raw) => {
    const t0 = performance.now();
    const r = await mf.dispatchFetch(`http://authority.local/agent/v1/${path}`, { method, headers: { Authorization: `Bearer ${credential}`, "content-type": "application/json" }, body: raw !== undefined ? JSON.stringify(raw) : body ? JSON.stringify({ schema: "composer.authority/1", ...body }) : undefined });
    const json = await r.json();
    (timings[name] ??= []).push(Math.round(performance.now() - t0));
    if (!json.ok) throw new Error(`${name}: ${JSON.stringify(json)}`);
    return json.result;
  };
  // The renderer's message for an issued surface, its context read from the emitted batch.
  const press = (surface, name, typed = {}, k = 0) => {
    const expected = surface.actions.filter((a) => a.name === name)[k];
    const component = surface.messages.flatMap((m) => m.updateComponents?.components ?? []).find((c) => c.id === expected.componentId);
    const context = Object.fromEntries(Object.entries(component.action.event.context).map(([key, v]) => [key, v && typeof v === "object" ? (typed[(v.path ?? v["@path"]).slice(7)] ?? "") : v]));
    return { version: surface.messages[0].version, action: { name, surfaceId: surface.surfaceId, sourceComponentId: expected.componentId, timestamp: new Date().toISOString(), context } };
  };
  // S3: MCP, as the independent agent speaks it (2026-07-28, stateless HTTP).
  let rpc = 0;
  const mcp = async (name, method, params = {}) => {
    const t0 = performance.now();
    const headers = { Authorization: `Bearer ${credential}`, "content-type": "application/json", accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": method, ...(method === "tools/call" ? { "Mcp-Name": params.name } : {}) };
    const message = { jsonrpc: "2.0", id: ++rpc, method, params: { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} } } };
    const r = await mf.dispatchFetch("http://authority.local/agent/v1/mcp", { method: "POST", headers, body: JSON.stringify(message) });
    const json = await r.json();
    (timings[name] ??= []).push(Math.round(performance.now() - t0));
    if (!json.result || json.result.isError) throw new Error(`${name}: ${JSON.stringify(json)}`);
    return json.result.structuredContent ?? json.result;
  };
  const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const query = { destination: "Lisbon", checkIn: day(50), checkOut: day(53), guests: "2" };
  // S3: discovery over HTTP and MCP; the session is the one the task check names.
  const listed = await agent("discovery.compositions", "GET", "compositions");
  if (listed.compositions.length !== 2) throw new Error("discovery did not list the two published versions");
  for (const ref of Object.values(refs)) await agent("discovery.reference", "POST", "references/check", { protocolVersion: "0.9.1", reference: ref });
  await agent("discovery.tasks", "GET", "tasks");
  const check = await agent("discovery.task", "POST", "tasks/reserve-hotel/check", { protocolVersion: "0.9.1", version: 1 });
  if (!check.executable) throw new Error("the task is not executable");
  await mcp("mcp server/discover", "server/discover");
  await mcp("mcp tools/list", "tools/list");
  await mcp("mcp list_compositions", "tools/call", { name: "list_compositions", arguments: { protocolVersion: "0.9.1" } });
  for (const ref of Object.values(refs)) await mcp("mcp get_composition", "tools/call", { name: "get_composition", arguments: { protocolVersion: "0.9.1", reference: ref } });
  await mcp("mcp list_tasks", "tools/call", { name: "list_tasks", arguments: {} });
  await mcp("mcp check_task", "tools/call", { name: "check_task", arguments: { protocolVersion: "0.9.1", task: "reserve-hotel", version: 1 } });
  const { sessionId: s } = await agent("session.open", "POST", "sessions", check.session);
  const s1 = await agent("surface.issue", "POST", `sessions/${s}/surfaces`, { reference: refs["hotel-search"], data: {} });
  await agent("action.submit", "POST", `sessions/${s}/actions`, undefined, press(s1, "search", query));
  const found = await agent("tool.call", "POST", `sessions/${s}/tools/search_hotels`, { ...query, guests: 2 });
  const s2 = await agent("surface.issue", "POST", `sessions/${s}/surfaces`, { reference: refs["hotel-results"], data: found.result });
  await agent("action.submit", "POST", `sessions/${s}/actions`, undefined, press(s2, "choose", {}, 1));
  const held = await agent("tool.call", "POST", `sessions/${s}/tools/hold_choice`, { hotelId: found.result.hotels[1].id });
  // The confirmation shows the snapshot the hold derived; the acceptance derives it again and compares.
  const s3 = await agent("surface.issue", "POST", `sessions/${s}/surfaces`, { reference: refs["hotel-results"], data: { ...found.result, confirmation: held.result.confirmation }, state: "confirm" });
  const accepted = await agent("action.submit (consequential)", "POST", `sessions/${s}/actions`, undefined, press(s3, "reserve"));
  const key = encodeURIComponent(accepted.commitment.key);
  for (let i = 0; ; i++) {
    const c = await agent("commitment.read", "GET", `sessions/${s}/commitments/${key}`);
    if (c.status === "succeeded") break;
    if (i > 200) throw new Error("the commitment was not dispatched");
    await new Promise((r) => setTimeout(r, 20));
  }
  const done = await agent("completeness.read", "GET", `sessions/${s}/completeness`);
  if (done.completeness.status !== "completed") throw new Error("the journey did not complete");
  const viaMcp = await mcp("mcp get_task_completeness", "tools/call", { name: "get_task_completeness", arguments: { session: s } });
  if (viaMcp.completeness.status !== "completed") throw new Error("completeness over MCP differs");
  await agent("session.end", "DELETE", `sessions/${s}`);
}

try {
  // S1a's entry reads its own build-time artifact: make sure it is built and matches its lock.
  execFileSync(process.execPath, [join(ROOT, "../../packages/worker-runtime/scripts/prepare-gates.mjs")], { stdio: "ignore" });
  const s1b = await bundle("src/index.ts", join(dir, "s1b.mjs"));
  // S1a's B1 representative startup, in the same runtime configuration: an empty Durable Object class is added so
  // that the same bindings resolve.
  const s1aEntry = join(dir, "s1a-entry.mjs");
  writeFileSync(s1aEntry, `export { default } from ${JSON.stringify(join(ROOT, "../../packages/worker-runtime/src/authority-startup.ts"))};\nexport class ProjectAuthority { fetch() { return new Response("ready"); } }\nexport class SyntheticAdapter { fetch() { return new Response("ready"); } }\n`);
  const s1a = await bundle(s1aEntry, join(dir, "s1a.mjs"), { define: { __COUNT_STARTUP__: false } });
  const controlEntry = join(dir, "control-entry.mjs");
  writeFileSync(controlEntry, `export class ProjectAuthority { fetch() { return new Response("ready"); } }\nexport class SyntheticAdapter { fetch() { return new Response("ready"); } }\nexport default { fetch() { return new Response("ready", { status: 401 }); } };\n`);
  const control = await bundle(controlEntry, join(dir, "control.mjs"));
  const entries = [
    { name: "s1b", bundle: s1b, runs: [] },
    { name: "s1aB1", bundle: s1a, runs: [] },
  ];
  for (const e of entries) e.gzipBytes = Number(execFileSync("sh", ["-c", `gzip -9 -c ${JSON.stringify(e.bundle.outfile)} | wc -c`]).toString().trim());
  // One warm-up of each, not recorded.
  await coldStart(control.outfile);
  for (const e of entries) await coldStart(e.bundle.outfile);
  const c = [];
  for (let i = 0; i < runs; i++) {
    c.push(await coldStart(control.outfile));
    for (const e of entries) e.runs.push(await coldStart(e.bundle.outfile));
  }
  const served = await lifecycle();
  const result = {
    recorded: new Date().toISOString(),
    host: { cpu: cpus()[0]?.model, cores: cpus().length, loadavg1m: loadavg()[0], node: process.version },
    runtime: { miniflare: JSON.parse(readFileSync(join(ROOT, "node_modules/miniflare/package.json"), "utf8")).version, ...RUNTIME, bindings: ["PROJECTS (SQLite Durable Object)", "ADAPTERS (SQLite Durable Object, S2b)", "DIRECTORY (D1)", "ACCESS_ISSUER", "ACCESS_AUD"], keys: "the issuer's published keys, answered locally" },
    runs,
    control: { cpuMs: stats(c.map((x) => x.cpuMs)), busiestThreadCpuMs: stats(c.map((x) => x.busiestThreadMs)), wallClockMs: stats(c.map((x) => x.wallMs)), samplesRaw: { cpuMs: c.map((x) => Math.round(x.cpuMs)), busiestThreadCpuMs: c.map((x) => Math.round(x.busiestThreadMs)), wallClockMs: c.map((x) => Math.round(x.wallMs)) } },
    ...Object.fromEntries(entries.map((e) => [e.name, { bundle: { bytes: e.bundle.bytes, gzipBytes: e.gzipBytes, externalImports: e.bundle.externalImports }, workerd: summarize(e.runs, c) }])),
    s1bServing: served,
    targetMs: 700,
    platformLimitMs: 1000,
  };
  writeFileSync(outFile, `${JSON.stringify(result, null, 1)}\n`);
  console.log(JSON.stringify({ s1b: result.s1b.workerd.cpuMs, s1bThread: result.s1b.workerd.busiestThreadCpuMs, s1bWall: result.s1b.workerd.wallClockMs, s1a: result.s1aB1.workerd.cpuMs, bundle: result.s1b.bundle, served: result.s1bServing.codeGeneration }, null, 1));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
