/**
 * What the pinned deploy tool does with the pilot's own configuration, by running its real `deploy` (H1;
 * docs/repositioning/d1-publication/functional/H1-DEPLOYMENT-RELIABILITY.md). It talks to a stand-in on this machine,
 * with no credential, and any other address is a closed port: nothing can be deployed from here.
 *
 * Run 52855770672 deployed its version and then failed, because the configuration named the pilot's hostname. The tool
 * then sets that hostname again in every deployment, which the pilot's token has no right to.
 *
 * It needs the npm registry once, to fetch the tool, so it runs only when asked:
 *   PILOT_DEPLOY_RUN=1 pnpm --filter composer exec vitest run lib/pilot-deploy-run.test.mjs
 */
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readConfig, WRANGLER } from "../scripts/check-experimental-deploy.mjs";
import { checkPilotHostname, FILE } from "../scripts/check-pilot-deploy.mjs";
import { cloudflare, HOSTNAME, uploaded } from "../worker/pilot/test/cloudflare.mjs";

const repo = (rel) => fileURLToPath(new URL(`../../../${rel}`, import.meta.url));
const ROUTES = [{ pattern: HOSTNAME, custom_domain: true, previews_enabled: false }];

describe.runIf(process.env.PILOT_DEPLOY_RUN === "1")(`${WRANGLER}, deploying ${FILE}`, () => {
  let dir;
  let tool;
  const exec = (file, args, options) => new Promise((resolve) => execFile(file, args, { timeout: 150_000, ...options }, (error, stdout, stderr) => resolve({ code: error ? (error.code ?? 1) : 0, text: `${stdout}\n${stderr}` })));

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), "pilot-deploy-"));
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "assets", "index.html"), "<!doctype html><title>stand-in</title>");
    // Fetched as the workflow fetches it, before any run and with nothing of Cloudflare's in reach.
    const found = await exec("npx", ["--yes", "--package", WRANGLER, "--call", "command -v wrangler"], { cwd: dir });
    tool = found.text.split("\n").find((line) => line.endsWith("/wrangler"))?.trim();
    expect(tool, found.text).toBeTruthy();
  }, 180_000);
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  /** The committed configuration, with only its two paths made absolute and a page of its own in place of the artifact. */
  const deploy = async (world, change = {}) => {
    const file = join(dir, "wrangler.json");
    const config = readConfig(repo(FILE));
    writeFileSync(file, JSON.stringify({ ...config, main: repo(config.main), assets: { ...config.assets, directory: join(dir, "assets") }, ...change }));
    const { port, stop } = await world.listen();
    const env = { PATH: process.env.PATH, HOME: dir, CI: "1", NO_COLOR: "1", WRANGLER_SEND_METRICS: "false", CLOUDFLARE_API_TOKEN: "not-a-token", CLOUDFLARE_ACCOUNT_ID: "acct", CLOUDFLARE_API_BASE_URL: `http://127.0.0.1:${port}/client/v4`, HTTPS_PROXY: "http://127.0.0.1:9", HTTP_PROXY: "http://127.0.0.1:9", NO_PROXY: "127.0.0.1" };
    const result = await exec(tool, ["deploy", "--config", file], { cwd: dir, env });
    await stop();
    return { ...result, asked: world.log.filter((r) => r.method !== "GET" && r.path.includes("/domains")).map((r) => [r.method, r.path.split("/domains/")[1], r.status]) };
  };
  const hostname = (world) => checkPilotHostname("after", { fetchImpl: world.fetchImpl, token: "t", accountId: "acct" });

  it("succeeds with the pilot's narrow credential, asks for no hostname, and leaves the hostname as it was", async () => {
    const world = cloudflare();
    const { code, text, asked } = await deploy(world);
    expect(asked, text).toEqual([]);
    expect(code, text).toBe(0);
    expect(world.deployed).toBe(true);
    expect((await hostname(world)).problems).toEqual([]);
    // Nothing else is written than the version, its deployment, and what says that it has no other address and no log.
    expect([...new Set(world.log.filter((r) => r.method !== "GET").map((r) => `${r.method} ${r.path.split("/").at(-1)}`))]).toEqual(["POST assets-upload-session", "POST versions", "POST deployments", "PATCH script-settings", "POST subdomain"]);
    expect(JSON.parse(world.log.find((r) => r.path.endsWith("/subdomain") && r.method === "POST").body)).toMatchObject({ enabled: false, previews_enabled: false });
  }, 180_000);

  it("uploads hosted AI off with no end time, keeps the settings made by hand, and sends the ledger nothing", async () => {
    const world = cloudflare();
    await deploy(world);
    const sent = uploaded(world);
    const values = Object.fromEntries(sent.bindings.map((b) => [b.name, b.text]));
    expect(values).toMatchObject({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
    // The three it does not name are kept because of this, whatever they hold: two are plain, one is a secret.
    for (const name of ["ACCESS_ISSUER", "ACCESS_AUD", "PILOT_OPERATOR"]) expect(Object.keys(values)).not.toContain(name);
    expect(sent.keep_bindings).toEqual(expect.arrayContaining(["plain_text", "secret_text"]));
    // The same class, and no migration: v1 is applied, so its storage is not made, renamed or deleted.
    expect(sent.bindings.find((b) => b.name === "LEDGER")).toMatchObject({ type: "durable_object_namespace", class_name: "PilotLedger" });
    expect(sent.migrations).toBeUndefined();
  }, 180_000);

  it("CONTROL with the hostname named again it fails as run 52855770672 did: the version is live, and then the refusal", async () => {
    const world = cloudflare();
    const { code, text, asked } = await deploy(world, { routes: ROUTES });
    expect(asked).toEqual([["POST", "changeset", 403], ["PUT", "records", 403]]);
    expect(code).not.toBe(0);
    expect(text).toMatch(/only partially updated[^]*domains\/records\) failed[^]*No access to the specified resource/);
    expect(world.deployed).toBe(true);
  }, 180_000);

  it("CONTROL with a right to hostnames the same configuration passes, so the missing right is what fails it", async () => {
    const world = cloudflare({ hostnames: true });
    const { code, text, asked } = await deploy(world, { routes: ROUTES });
    expect(asked).toEqual([["POST", "changeset", 200], ["PUT", "records", 200]]);
    expect(code, text).toBe(0);
  }, 180_000);
});
