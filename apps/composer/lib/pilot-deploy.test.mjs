/**
 * Pilot A's deployment, prepared and not deployed (A7, H-6): its configuration, its guards, its workflow and the
 * operator's commands; and that none of it reaches the public Composer. The public Worker's own checks are in
 * hosted-ai-safety.test.mjs and experimental-deploy.test.mjs, which this increment does not change.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { afterEach, describe, expect, it } from "vitest";
import { checkConfigs, readConfig } from "../scripts/check-experimental-deploy.mjs";
import { FILE, SCRIPT, checkPilotAccess, checkPilotConfig, checkPilotHostname } from "../scripts/check-pilot-deploy.mjs";
import { gatewayLog, notShutDown, rowOf, run } from "../scripts/pilot-operator.mjs";
import * as verify from "../scripts/verify-hosted-ai-off.mjs";
import { cloudflare, connected, HOSTNAME, PILOT } from "../worker/pilot/test/cloudflare.mjs";
import { ANSWER_USD, HOST, ONE, OPERATOR, pilot as startPilot } from "../worker/pilot/test/harness.mjs";

const repo = (rel) => fileURLToPath(new URL(`../../../${rel}`, import.meta.url));
const text = (rel) => readFileSync(repo(rel), "utf8");
const pilot = () => readConfig(repo(FILE));
const publics = () => ({ "wrangler.jsonc": readConfig(repo("wrangler.jsonc")), "wrangler.composer-experimental.jsonc": readConfig(repo("wrangler.composer-experimental.jsonc")) });
/** The hostname as the configuration named it until H1. */
const OWN = { pattern: HOSTNAME, custom_domain: true, previews_enabled: false };
const found = (change = (c) => c, others = publics()) => checkPilotConfig({ pilot: change(pilot()), publics: others });

describe("the pilot's configuration", () => {
  it("as committed: off, with no end time, and naming no hostname", () => {
    expect(found()).toEqual([]);
    // Its hostname is connected by hand and checked at Cloudflare (below). Named here, every deployment would set it again.
    expect(JSON.stringify(pilot())).not.toMatch(/aesthetic-function\.com|"routes?"/);
    expect(pilot().vars).toMatchObject({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
  });

  it.each([
    ["turns hosted AI on", (c) => ({ ...c, vars: { ...c.vars, HOSTED_AI: "on" } }), "vars"],
    ["declares an end time", (c) => ({ ...c, vars: { ...c.vars, HOSTED_AI_UNTIL: "2027-01-10T12:00:00Z" } }), "vars"],
    ["leaves the switch to what the last upload had", ({ vars: _v, ...c }) => c, "vars"],
    ["names another model", (c) => ({ ...c, vars: { ...c.vars, HOSTED_MODEL: "anthropic/claude-sonnet-5.6" } }), "vars"],
    ["names the shared gateway", (c) => ({ ...c, vars: { ...c.vars, HOSTED_GATEWAY: "ds-ai-gateway" } }), "vars"],
    ["carries a person's address", (c) => ({ ...c, vars: { ...c.vars, PILOT_OPERATOR: "someone@example.test" } }), "vars"],
    ["has a workers.dev address", (c) => ({ ...c, workers_dev: true }), "workers_dev"],
    ["leaves workers.dev to the default", ({ workers_dev: _w, ...c }) => c, "workers_dev"],
    ["has preview addresses", (c) => ({ ...c, preview_urls: true }), "preview_urls"],
    ["names its own hostname, so that every deployment sets it again", (c) => ({ ...c, routes: [OWN] }), "routes"],
    ["has previews on its domain", (c) => ({ ...c, routes: [{ ...OWN, previews_enabled: true }] }), "routes"],
    ["answers the public hostname too", (c) => ({ ...c, routes: [OWN, { pattern: "composer.aesthetic-function.com", custom_domain: true, previews_enabled: false }] }), "routes"],
    ["names a hostname in the older way", (c) => ({ ...c, route: `${HOSTNAME}/*` }), "route"],
    ["is the public Worker", (c) => ({ ...c, name: "dspack-studio-composer" }), "name"],
    ["runs the public Worker's code, which has no ledger", (c) => ({ ...c, main: "apps/composer/worker/index.mjs" }), "main"],
    ["serves assets before the Worker has seen who asks", (c) => ({ ...c, assets: { ...c.assets, run_worker_first: ["/api/*"] } }), "assets"],
    ["keeps a request log, which holds addresses", (c) => ({ ...c, observability: { enabled: true } }), "observability"],
    ["forgets the dashboard's variables", (c) => ({ ...c, keep_vars: false }), "keep_vars"],
    ["cannot tell when it was uploaded", ({ version_metadata: _m, ...c }) => c, "version_metadata"],
    ["gives its upload time another name", (c) => ({ ...c, version_metadata: { binding: "VERSION" } }), "version_metadata"],
    ["drops the ledger", ({ durable_objects: _d, ...c }) => c, "durable_objects"],
    ["deletes the ledger", (c) => ({ ...c, migrations: [...c.migrations, { tag: "v2", deleted_classes: ["PilotLedger"] }] }), "migrations"],
    ["adds an environment", (c) => ({ ...c, env: { preview: {} } }), "env"],
    ["adds a queue, or any other binding", (c) => ({ ...c, queues: {} }), "queues"],
  ])("a configuration that %s is refused", (_name, change, key) => {
    expect(found(change).some((p) => p.startsWith(`${FILE}: ${key} is `)), found(change).join("\n")).toBe(true);
  });

  it("a public configuration that names any part of the pilot is refused", () => {
    const base = publics();
    for (const change of [{ main: "apps/composer/worker/pilot/index.mjs" }, { name: SCRIPT }, { durable_objects: { bindings: [{ name: "X", class_name: "PilotLedger" }] } }]) {
      expect(found(undefined, { ...base, "wrangler.jsonc": { ...base["wrangler.jsonc"], ...change } }).join("\n")).toMatch(/^wrangler\.jsonc: names /m);
    }
  });
});

describe("isolation from the public Composer", () => {
  const inputs = async (entry) => {
    const { metafile } = await build({ entryPoints: [repo(entry)], bundle: true, write: false, metafile: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], conditions: ["workerd", "worker", "browser", "import"], external: ["node:*", "cloudflare:*"], absWorkingDir: repo("."), logLevel: "silent" });
    return Object.keys(metafile.inputs);
  };

  it("the public Worker contains nothing of the pilot's: no ledger, no sign-in, no operator's endpoint", async () => {
    expect(await inputs("apps/composer/worker/index.mjs")).toEqual(expect.not.arrayContaining([expect.stringMatching(/pilot|jose/)]));
  });

  it("the pilot's Worker is the public Worker's modules, its own, and jose: no authority, publication, runner or agent", async () => {
    const all = await inputs("apps/composer/worker/pilot/index.mjs");
    expect(all.filter((f) => !/^apps\/composer\/worker\/(pilot\/)?[a-z-]+\.mjs$/.test(f) && !/\/jose\/dist\//.test(f))).toEqual([]);
    expect(all).toContain("apps/composer/worker/propose.mjs");
  });

  it("no page's code imports the Worker's, so no build can carry it", () => {
    const pages = ["apps/composer/app", "apps/composer/experimental"].flatMap((dir) => readdirSync(repo(dir), { recursive: true }).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f)).map((f) => `${dir}/${f}`));
    expect(pages.length).toBeGreaterThan(100);
    expect(pages.filter((f) => /from\s+["'][^"']*worker\/pilot/.test(text(f)))).toEqual([]);
  });

  it("the public checks are as they were: the same Worker, the same address, and both public configurations pass", () => {
    expect([verify.SCRIPT, verify.BASE]).toEqual(["dspack-studio-composer", "https://composer.aesthetic-function.com"]);
    const p = publics();
    expect(checkConfigs({ production: p["wrangler.jsonc"], experimental: p["wrangler.composer-experimental.jsonc"] })).toEqual([]);
  });

  it("the check that hosted AI is off reads the pilot's own Worker, its active version and its latest upload", async () => {
    const check = (active, latest) => {
      const asked = [];
      const fetchImpl = async (url) => {
        const path = String(url).split("/client/v4")[1];
        asked.push(path);
        const result = path.endsWith("/deployments") ? { deployments: [{ versions: [{ version_id: "active", percentage: 100 }] }] } : path.includes("/versions?") ? { items: [{ id: "latest" }] } : { bindings: [{ name: "HOSTED_AI", type: "plain_text", text: path.endsWith("/active") ? active : latest }] };
        return new Response(JSON.stringify({ success: true, result }));
      };
      return verify.checkEffectiveConfig({ fetchImpl, token: "t", accountId: "a", script: SCRIPT }).then((r) => ({ ...r, asked }));
    };
    const off = await check("off", "off");
    expect(off.problems).toEqual([]);
    expect(off.asked.every((path) => path.includes(`/${SCRIPT}/`))).toBe(true);
    expect((await check("on", "off")).problems).toHaveLength(1);
    expect((await check("off", "on")).problems).toHaveLength(1);
  });
});

describe("Access in front of the pilot", () => {
  const login = () => new Response(null, { status: 302, headers: { location: "https://synthetic-team.cloudflareaccess.com/cdn-cgi/access/login/x" } });
  const failing = (code) => () => Promise.reject(Object.assign(new TypeError("fetch failed"), { cause: { code } }));
  const access = (phase, answer) => checkPilotAccess(phase, { fetchImpl: async (url, init) => answer(url, init), wait: async () => {}, attempts: 2 });

  it.each(["before", "after"])("%s a deploy only the login passes, on the pilot's own hostname", async (phase) => {
    const asked = [];
    expect(await access(phase, (url) => (asked.push(new URL(url).hostname), login()))).toEqual([]);
    expect(new Set(asked)).toEqual(new Set(["pilot.aesthetic-function.com"]));
    // What the hostname answers today, with nothing there: the zone's wildcard record, and no origin.
    expect(await access(phase, () => new Response(null, { status: 522 }))).not.toEqual([]);
    expect(await access(phase, failing("ENOTFOUND"))).not.toEqual([]);
    expect(await access(phase, () => new Response("page"))).not.toEqual([]);
    // The Worker's own refusal is not Access: without the application, whoever asks meets the Worker.
    expect(await access(phase, () => new Response("{}", { status: 401 }))).not.toEqual([]);
  });
});

describe("the pilot's hostname at Cloudflare, read before a deployment and after it", () => {
  const look = (world, options = {}, phase = "after") => checkPilotHostname(phase, { fetchImpl: world.fetchImpl, token: "t", accountId: "acct", ...options });

  it.each(["before", "after"])("%s: as it was connected, it passes, by GET alone, and says so without an identifier", async (phase) => {
    expect([PILOT, HOSTNAME]).toEqual([SCRIPT, new URL(HOST).hostname]);
    const world = cloudflare({ domains: [connected(), connected({ id: "d2", hostname: "composer.aesthetic-function.com", service: "dspack-studio-composer" })] });
    const { problems, facts } = await checkPilotHostname(phase, { fetchImpl: world.fetchImpl, token: "t", accountId: "acct" });
    expect(problems).toEqual([]);
    expect(facts.join("\n")).toContain(HOSTNAME);
    expect(facts.join("\n")).not.toMatch(/acct|d1|z1|c1/);
    expect(world.log.length).toBeGreaterThan(0);
    expect(world.log.every((r) => r.method === "GET")).toBe(true);
  });

  const other = (over) => connected({ id: "d2", hostname: "another.aesthetic-function.com", ...over });
  it.each([
    ["is connected to nothing", { domains: [] }, /is not connected/],
    ["belongs to another Worker", { domains: [connected({ service: "dspack-studio-composer" })] }, /belongs to dspack-studio-composer, not/],
    ["is on another environment of this Worker", { domains: [connected({ environment: "staging" })] }, /environment is "staging"/],
    ["has preview addresses", { domains: [connected({ previews_enabled: true })] }, /previews_enabled is true/],
    ["does not say whether it has preview addresses", { domains: [connected({ previews_enabled: undefined })] }, /previews_enabled is undefined/],
    ["is switched off", { domains: [connected({ enabled: false })] }, /enabled is false/],
    ["is not the only one of this Worker", { domains: [connected(), other()] }, /also answers another\.aesthetic-function\.com/],
    ["is gone, and the Worker answers another", { domains: [other()] }, /also answers another\.aesthetic-function\.com/],
    ["is not the only way in: there is a route", { routes: [{ id: "r1", pattern: "aesthetic-function.com/pilot/*" }] }, /has a route, aesthetic-function\.com\/pilot/],
    ["is not the only way in: workers.dev is on", { subdomain: { enabled: true, previews_enabled: false } }, /workers\.dev address/],
    ["is not the only way in: previews are on", { subdomain: { enabled: false, previews_enabled: true } }, /preview addresses/],
    ["is not the only way in, for all the answer says", { subdomain: {} }, /workers\.dev address/],
  ])("refused when it %s", async (_name, world, says) => {
    for (const phase of ["before", "after"]) expect((await look(cloudflare(world), {}, phase)).problems.join("\n")).toMatch(says);
  });

  const refusal = JSON.stringify({ success: false, errors: [{ code: 10000, message: "Authentication error" }], result: null });
  const ONE_OF_ONE = { page: 1, per_page: 1, count: 1, total_count: 1 };
  const listed = (result, info) => JSON.stringify({ success: true, errors: null, messages: null, result, result_info: info });
  it.each([
    ["the hostnames", "/workers/domains/records", 403, refusal],
    ["the hostnames, for a moment", "/workers/domains/records", 429, refusal],
    ["the routes", "/routes", 403, refusal],
    ["the other addresses", "/subdomain", 500, "<html>error</html>"],
    ["an answer that is no list", "/workers/domains/records", 200, listed(null)],
    ["an answer that says it failed", "/workers/domains/records", 200, refusal],
    ["an answer that says it failed, and lists the right hostname all the same", "/workers/domains/records", 200, listed([connected()], ONE_OF_ONE).replace('"success":true', '"success":false')],
    ["an error that lists the right hostname all the same", "/workers/domains/records", 500, listed([connected()], ONE_OF_ONE)],
    ["a list longer than what is shown", "/workers/domains/records", 200, listed([connected()], { page: 1, per_page: 1, count: 1, total_count: 2 })],
    ["a list that does not say how long it is", "/workers/domains/records", 200, listed([connected()])],
    ["a list of other hostnames than were asked for", "/workers/domains/records", 200, listed([connected(), other({ service: "dspack-studio" })], { page: 1, per_page: 2, count: 2, total_count: 2 })],
  ])("refused when it cannot read %s", async (_name, part, status, body) => {
    const { problems } = await look(cloudflare({ answers: [[part, status, body]] }));
    expect(problems.join("\n")).toMatch(/could not be read/);
    expect(problems.join("\n")).not.toMatch(/acct/);
  });

  it("refused when nothing answers, or with nothing to ask with", async () => {
    const silent = await checkPilotHostname("before", { fetchImpl: () => Promise.reject(new TypeError("fetch failed")), token: "t", accountId: "acct" });
    expect(silent.problems.join("\n")).toMatch(/could not be read \(fetch failed\)/);
    for (const options of [{ token: undefined }, { accountId: undefined }, { token: "" }]) await expect(look(cloudflare(), options)).rejects.toThrow(/CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID/);
    await expect(checkPilotHostname("later", { token: "t", accountId: "acct" })).rejects.toThrow(/"before" or "after"/);
  });
});

describe("the deploy workflow", () => {
  const workflow = text(".github/workflows/deploy-composer-pilot.yml");
  const code = workflow.split("\n").filter((line) => !/^\s*#/.test(line)).join("\n");
  const at = (what) => {
    expect(code.split(what).length - 1, what).toBeGreaterThan(0);
    return code.indexOf(what);
  };

  it("runs only when dispatched, from main, confirmed, in the protected environment, with a credential of its own", () => {
    expect(code.slice(code.indexOf("on:"), code.indexOf("concurrency:"))).not.toMatch(/push|schedule|pull_request|workflow_run|workflow_call/);
    expect(code).toContain("if: ${{ inputs.confirm == 'deploy-composer-pilot' && github.ref == 'refs/heads/main' }}");
    expect(code).toMatch(/environment: composer-pilot\n/);
    expect([...new Set(code.match(/secrets\.\w+/g))]).toEqual(["secrets.CLOUDFLARE_API_TOKEN_PILOT"]);
    expect(code).toMatch(/permissions:\n\s+contents: read\n/);
  });

  it("deploys only the pilot's configuration, after its tests, its guards and Access, and then checks that hosted AI is off", () => {
    expect([...new Set(code.match(/wrangler[\w.-]*\.jsonc/g))]).toEqual([FILE]);
    const order = ["vitest run worker lib/pilot-deploy.test.mjs", "build:experimental", "check-pilot-deploy.mjs\n", "--access=before", "--hostname=before", "deployments status", "wrangler@4.146.0 deploy --config", "check-pilot-deploy.mjs --off", "--hostname=after", "--access=after", "verify-hosted-ai-off.mjs --public-only"].map(at);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // It never turns hosted AI on, and no check's failure is hidden behind a pipe.
    expect(code).not.toMatch(/HOSTED_AI|--var|continue-on-error|\|\| true/);
    expect(code).not.toMatch(/check-pilot-deploy\.mjs[^\n]*\|/);
  });

  it("checks the hostname once before the deployment and once after it, and the second even when the deployment failed", () => {
    const steps = code.split(/\n {6}- /).slice(1);
    const [before, after, ...rest] = steps.filter((step) => step.includes("--hostname="));
    expect(rest).toEqual([]);
    for (const [step, phase] of [[before, "before"], [after, "after"]]) {
      expect(step).toMatch(new RegExp(`run: node apps/composer/scripts/check-pilot-deploy\\.mjs --hostname=${phase}\\s*$`));
      expect(step).toContain("secrets.CLOUDFLARE_API_TOKEN_PILOT");
      expect(step).toContain("vars.CLOUDFLARE_ACCOUNT_ID");
    }
    expect(before).not.toMatch(/\bif:/);
    expect(after).toContain("if: ${{ !cancelled() && steps.deploy.outcome != 'skipped' }}");
  });

  it("always has a version to go back to: it takes nothing but the confirmation, and stops where it can read none", () => {
    expect(code.slice(code.indexOf("inputs:"), code.indexOf("concurrency:")).match(/^ {6}\w+:/gm)).toEqual(["      confirm:"]);
    const record = code.split(/\n {6}- /).find((step) => step.includes("deployments status"));
    const script = record.slice(record.indexOf("run: |") + 6);
    const recorded = (tool) => {
      const dir = mkdtempSync(join(tmpdir(), "anchor-"));
      writeFileSync(join(dir, "npx"), `#!/bin/sh\n${tool}\n`, { mode: 0o755 });
      // As GitHub runs it: bash, stopping at the first failure.
      const { status, stdout } = spawnSync("bash", ["-e", "-c", script], { cwd: repo("."), encoding: "utf8", env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, GITHUB_STEP_SUMMARY: join(dir, "summary"), GITHUB_SHA: "s" } });
      rmSync(dir, { recursive: true, force: true });
      return [status, stdout.trim()];
    };
    const id = "11111111-1111-4111-8111-111111111111";
    const served = (versions) => `echo '${JSON.stringify({ versions })}'`;
    expect(recorded(served([{ version_id: id, percentage: 100 }]))).toEqual([0, `before: ${id}`]);
    expect(recorded("exit 1")).toEqual([1, expect.stringContaining("nothing is deployed")]);
    expect(recorded("echo '{}'")[0]).not.toBe(0);
    expect(recorded(served([{ version_id: id, percentage: 50 }, { version_id: id, percentage: 50 }]))[0]).not.toBe(0);
  });

  it("the credential reaches only the steps that call Cloudflare", () => {
    for (const step of code.split(/\n {6}- /).slice(1)) if (/pnpm install|build:experimental|vitest|--version|actions\//.test(step)) expect(step).not.toMatch(/secrets\./);
  });

  it("nothing else deploys the pilot, or names its configuration: not CI, and not another deploy", () => {
    for (const file of readdirSync(repo(".github/workflows")).filter((f) => f !== "deploy-composer-pilot.yml")) expect([file, /pilot\.jsonc|TOKEN_PILOT|composer-pilot/.test(text(`.github/workflows/${file}`))]).toEqual([file, false]);
    expect(text("package.json") + text("apps/composer/package.json")).not.toMatch(/composer-pilot/);
  });
});

describe("the operator's commands, against the pilot's Worker itself", () => {
  let p;
  afterEach(() => p?.stop().then(() => (p = undefined)));

  /** The pilot's hostname is the Worker in this runtime; Access turns the operator's token into its assertion. */
  const desk = (rows, { as = OPERATOR } = {}) => {
    const out = [];
    const asked = [];
    const fetchImpl = async (url, init) => {
      const u = new URL(url);
      if (u.origin === HOST) {
        asked.push(init.body);
        const { "cf-access-token": token, ...headers } = init.headers;
        const res = await p.request(u.pathname, { method: init.method, headers, body: init.body, token });
        return new Response(res.text, { status: res.status });
      }
      expect(u.pathname).toMatch(/^\/client\/v4\/accounts\/acct\/ai-gateway\/gateways\/composer-pilot-a\/logs$/);
      expect(init.method ?? "GET").toBe("GET");
      const page = Number(u.searchParams.get("page"));
      return new Response(JSON.stringify({ success: true, result: rows().slice((page - 1) * 50, page * 50) }));
    };
    return { out, asked, run: async (...argv) => {
      const token = await p.token(as);
      return run(argv, { env: { CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "acct" }, fetchImpl, accessToken: () => token, log: (line) => out.push(line) });
    } };
  };
  /** A row as the gateway's API returns it, with fields that must go no further. */
  const raw = (call, over = {}) => ({ id: `log-${call.options.gateway.metadata.call}`, created_at: new Date(p.now()).toISOString(), model: "anthropic/claude-haiku-4.5", provider: "anthropic", status_code: 200, cost: 0.0035, tokens_in: 1000, tokens_out: 500, metadata: JSON.stringify(call.options.gateway.metadata), request: "MARK-REQUEST", response: "MARK-RESPONSE", location: { city: "MARK-CITY" }, ...over });

  it("open, a call, a reconciliation from the gateway's own rows, and close", async () => {
    p = await startPilot();
    const at = desk(() => p.provider.calls.map((call) => raw(call)));
    expect(await at.run("open", "--email", ONE, "--code", "P1", "--minutes", "60")).toBe(0);
    expect((await p.propose()).status).toBe(200);
    expect(await at.run("reconcile")).toBe(0);
    expect(JSON.parse(at.out.at(-1))).toEqual({ matched: 1, resolved: 0, waiting: 0, findings: [], paused: false });
    expect(await at.run("close")).toBe(0);
    expect((await p.propose()).json.error).toBe("session-closed");
    expect((await p.status()).spent.pilot.totalUsd).toBeCloseTo(ANSWER_USD, 9);
    expect(at.out.join("")).not.toMatch(/@|MARK/);
    expect(at.asked.join("")).not.toContain("MARK");
  });

  it("close shuts hosted AI down and reads it back; close with a code does not; and what was on is not on again", async () => {
    p = await startPilot();
    const on = p.version;
    const at = desk(() => []);
    for (const [who, code] of [[ONE, "P1"], [OPERATOR, "A1"]]) await at.run("open", "--email", who, "--code", code, "--minutes", "60");
    expect(await at.run("close", "--code", "P1")).toBe(0);
    expect(JSON.parse(at.out.at(-1))).toEqual({ closed: ["P1"] });
    expect(await p.status()).toMatchObject({ on: true, shutdown: null });
    expect(await at.run("close")).toBe(0);
    const { shutdown } = await p.status();
    expect(at.out.at(-1)).toBe(`Hosted AI has been shut down since ${shutdown}, and no session is open. Now turn the switch off in the dashboard too.`);
    await p.restart({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
    await p.rollback(on);
    await expect(at.run("open", "--email", ONE, "--code", "P1", "--minutes", "60")).rejects.toThrow(/open was refused: shut-down: .*save the switch again with a new end time/);
    // Once more over what is already shut down: still so.
    expect(await at.run("close")).toBe(0);
  });

  it("a close that did not shut everything down says so, and exits 1", async () => {
    const down = { shutdown: "2027-01-10T12:00:00.000Z", on: false, worker: { on: true, uploaded: "2027-01-10T10:00:00.000Z" }, sessions: [{ state: "closed" }, { state: "expired" }] };
    expect(notShutDown(down)).toEqual([]);
    expect(notShutDown({ ...down, worker: { on: false, uploaded: null } })).toEqual([]);
    const wrong = [
      [{}, 4],
      [{ ...down, shutdown: null }, 2],
      [{ ...down, on: true }, 1],
      [{ ...down, worker: { on: true, uploaded: "2027-01-10T12:00:00.001Z" } }, 1],
      [{ ...down, worker: { on: true, uploaded: null } }, 1],
      [{ ...down, sessions: [{ state: "closed" }, { state: "open" }] }, 1],
    ];
    for (const [status, problems] of wrong) {
      expect(notShutDown(status), JSON.stringify(status)).toHaveLength(problems);
      const out = [];
      const fetchImpl = async (url) => new Response(JSON.stringify(String(url).endsWith("/close") ? { closed: [] } : status));
      expect(await run(["close"], { fetchImpl, accessToken: () => "t", log: (line) => out.push(line) })).toBe(1);
      expect(out.at(-1)).toMatch(/^NOT SHUT DOWN: /);
    }
  });

  it("an unexplained row pauses the pilot, exits 1, and is cleared only by name", async () => {
    p = await startPilot();
    const at = desk(() => [raw({ options: { gateway: { metadata: { call: "nobody" } } } }), ...p.provider.calls.map((call) => raw(call))]);
    await at.run("open", "--email", ONE, "--code", "P1", "--minutes", "60");
    expect(await at.run("reconcile")).toBe(1);
    expect(at.out.join("\n")).toContain("unrecorded:log-nobody");
    expect((await p.propose()).json.error).toBe("paused");
    expect(await at.run("reconcile", "--accept", "unrecorded:log-nobody")).toBe(0);
    expect((await p.propose()).status).toBe(200);
  });

  /** One request of twenty refused by the minute's limit, and one more would pause it: eighteen made, one refused. */
  const nearly = async (at) => {
    await at.run("open", "--email", ONE, "--code", "P1", "--minutes", "60");
    const sent = await Promise.all(Array.from({ length: 19 }, () => p.propose()));
    expect(sent.map((r) => r.status).sort()).toEqual([...Array(18).fill(200), 429]);
  };

  it("the stop rule: status shows each session's count, and only its finding's name resumes it", async () => {
    p = await startPilot();
    const at = desk(() => p.provider.calls.map((call) => raw(call)));
    const shown = async () => (expect(await at.run("status")).toBe(0), JSON.parse(at.out.at(-1)));
    await nearly(at);
    expect((await shown()).sessions).toMatchObject([{ code: "P1", requests: 19, refused: 1, stopRule: false, uncounted: 0 }]);
    expect((await p.propose()).status).toBe(429);
    expect(await shown()).toMatchObject({ paused: true, findings: ["stop-rule:P1"], sessions: [{ requests: 20, refused: 2, stopRule: true }] });
    expect(await at.run("reconcile")).toBe(1);
    expect((await p.propose()).json.error).toBe("paused");
    expect(await at.run("reconcile", "--accept", "stop-rule:P1")).toBe(0);
    await p.advance(61_000);
    expect((await p.propose()).status).toBe(200);
    expect((await shown()).sessions).toMatchObject([{ requests: 1, refused: 0, stopRule: false }]);
  });

  it("watch: reads the status every 15 seconds, says when generation pauses or cannot be read, goes on, and resumes nothing", async () => {
    p = await startPilot();
    const at = desk(() => []);
    await nearly(at);
    const asked = [];
    const out = [];
    let answer = (url, init) => p.request(new URL(url).pathname, { method: init.method, headers: { "content-type": "application/json", "x-composer-pilot": "operator" }, body: init.body, as: OPERATOR }).then((r) => new Response(r.text, { status: r.status }));
    const fetchImpl = (url, init) => (asked.push(new URL(url).pathname), answer(url, init));
    let signedIn = () => "t";
    const reads = answer;
    const steps = [
      async () => expect(out.splice(0).join("\n")).toMatch(/P1: 19 requests, 1 busy or refused/),
      // Nothing has changed: nothing is said.
      async () => (expect(out.splice(0)).toEqual([]), expect((await p.propose()).status).toBe(429)),
      async () => {
        const said = out.splice(0).join("\n");
        expect(said).toMatch(/P1: 20 requests, 2 busy or refused/);
        expect(said).toMatch(/\u0007.*PAUSED.*stop-rule:P1.*reconcile --accept/);
      },
      async () => (expect(out.splice(0)).toEqual([]), (answer = () => Promise.reject(new TypeError("fetch failed")))),
      async () => (expect(out.splice(0).join("\n")).toMatch(/\u0007.*CANNOT BE READ.*fetch failed/), (answer = async () => new Response("<html>", { status: 502 }))),
      async () => {
        expect(out.splice(0).join("\n")).toMatch(/\u0007.*CANNOT BE READ.*502/);
        answer = reads;
        signedIn = () => {
          throw new Error("no sign-in");
        };
      },
      async () => (expect(out.splice(0).join("\n")).toMatch(/\u0007.*CANNOT BE READ.*no sign-in/), (signedIn = () => "t")),
      // It can be read again, and is still paused: that is said again, since nobody knew.
      async () => (expect(out.splice(0).join("\n")).toMatch(/\u0007.*PAUSED/), expect(await at.run("reconcile", "--accept", "stop-rule:P1")).toBe(0), at.out.splice(0)),
      async () => expect(out.splice(0).join("\n")).toMatch(/no longer paused/),
    ];
    const waits = [];
    const wait = async (ms) => {
      waits.push(ms);
      await steps.shift()();
      return steps.length > 0;
    };
    let first = true;
    const ended = run(["watch"], { fetchImpl, accessToken: () => (first ? ((first = false), "t") : signedIn()), log: (line) => out.push(line), wait });
    expect(await ended.catch((error) => `it ended by itself: ${error}`)).toBe(0);
    expect(steps).toEqual([]);
    expect(new Set(waits)).toEqual(new Set([15_000]));
    expect(new Set(asked)).toEqual(new Set(["/api/pilot/status"]));
  });

  it("watch: a pilot that is paused stays so, whatever watch has seen; and a status that never comes is one that cannot be read", async () => {
    p = await startPilot();
    const at = desk(() => []);
    await nearly(at);
    await p.propose();
    const out = [];
    let left = 3;
    // The second reading is never answered.
    const fetchImpl = async (url, init) => {
      if (left === 2) return new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal.reason)));
      const res = await p.request(new URL(url).pathname, { method: init.method, headers: { "content-type": "application/json", "x-composer-pilot": "operator" }, body: init.body, as: OPERATOR });
      return new Response(res.text, { status: res.status });
    };
    const watching = run(["watch"], { fetchImpl, accessToken: () => "t", log: (line) => out.push(line), wait: async () => (left -= 1) > 0, every: 200 });
    expect(await Promise.race([watching, new Promise((r) => setTimeout(() => r("still waiting"), 3000))])).toBe(0);
    expect(out.filter((line) => /PAUSED/.test(line))).toHaveLength(2);
    expect(out.filter((line) => /CANNOT BE READ/.test(line))).toHaveLength(1);
    expect(await p.status()).toMatchObject({ paused: true, findings: ["stop-rule:P1"] });
    expect((await p.propose()).json.error).toBe("paused");
  });

  it("watch: a Worker that does not count yet is said to be one, so that the tally sheet stays in use", async () => {
    const out = [];
    const fetchImpl = async () => new Response(JSON.stringify({ paused: false, findings: [], unclear: [], sessions: [{ code: "P1", state: "open", usd: 0, calls: 0 }] }));
    let left = 2;
    await run(["watch"], { fetchImpl, accessToken: () => "t", log: (line) => out.push(line), wait: async () => (left -= 1) > 0 });
    expect(out).toEqual([expect.stringMatching(/P1: this version of the Worker does not count requests\. Use the tally sheet\.$/)]);
  });

  it("someone else's sign-in, and a refusal, are errors", async () => {
    p = await startPilot();
    await expect(desk(() => [], { as: ONE }).run("status")).rejects.toThrow(/status was refused: not-found/);
    await expect(desk(() => []).run("end")).rejects.toThrow(/end was refused: invalid-request/);
    await expect(run(["deploy"])).rejects.toThrow(/one of/);
  });

  it("the whole log is read, or none: every page back to the time asked for, and an unreadable page is an error", async () => {
    const since = Date.parse("2027-01-10T10:00:00Z");
    const rows = Array.from({ length: 130 }, (_, i) => ({ id: `r${i}`, created_at: new Date(since + (119 - i) * 1000).toISOString(), status_code: 200, metadata: null }));
    const page = (url) => Number(new URL(url).searchParams.get("page"));
    const ok = async (url) => new Response(JSON.stringify({ success: true, result: rows.slice((page(url) - 1) * 50, page(url) * 50) }));
    expect(await gatewayLog({ fetchImpl: ok, token: "t", accountId: "a", since })).toHaveLength(120);
    await expect(gatewayLog({ fetchImpl: async (url) => (page(url) === 2 ? new Response("{}", { status: 500 }) : ok(url)), token: "t", accountId: "a", since })).rejects.toThrow(/nothing was reconciled/);
    await expect(gatewayLog({ fetchImpl: ok, since })).rejects.toThrow(/CLOUDFLARE_API_TOKEN/);
    for (const created_at of [undefined, "yesterday"]) {
      const odd = async () => new Response(JSON.stringify({ success: true, result: [rows[0], { ...rows[1], created_at }] }));
      await expect(gatewayLog({ fetchImpl: odd, token: "t", accountId: "a", since })).rejects.toThrow(/nothing was reconciled/);
    }
  });

  it("a row's call is read from its metadata, given as text or as an object, and never guessed", () => {
    for (const metadata of ['{"call":"c"}', { call: "c" }]) expect(rowOf({ id: "i", metadata }).call).toBe("c");
    for (const metadata of [null, undefined, "not json", "{}", { call: 5 }]) expect(rowOf({ id: "i", metadata })).not.toHaveProperty("call");
  });
});
