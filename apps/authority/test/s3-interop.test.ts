/**
 * S3: end-to-end interop with the independent agent (e2e/authority-agent). This file is the operator only: it starts
 * the authority in the local Worker runtime, sets up two synthetic projects through the authority's own lifecycle
 * (candidates uploaded, validated, approved and published by a person with those roles, one audience each), issues
 * one scoped credential per project, and runs the agent as a separate process with nothing but the authority's URL
 * and the credential files. The agent uses only the public HTTP and MCP contracts and the upstream A2UI renderer.
 *
 * Two projects because each holds two approved estimates: each A2UI version converts both (JSON and AG-UI delivery).
 *
 * Run with S3_INTEROP=1 (CI runs it after the browser is installed): it needs Chromium. AGENT_CHROMIUM, if set, is the
 * browser the agent launches instead of the one Playwright installed.
 */
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adapterControl, Agent, ESTIMATE_REFS, execWorld, HOTEL_REFS, pilot, type Pilot } from "./s2b";
import type { World } from "./world";

type Json = Record<string, any>;

const AGENT = resolve(__dirname, "../../../e2e/authority-agent/agent.mjs");
const BOUNDARY = resolve(__dirname, "../../../e2e/authority-agent/check-imports.mjs");
const RUNS = [
  { protocol: "0.9.1", project: 0 },
  { protocol: "1.0", project: 1 },
] as const;

let w: World;
let pilots: Pilot[];
let out: string;
let result: Json;
let exit: number | null;
let stderr = "";

describe("the independent agent's boundary (every run; no browser needed)", () => {
  it("its sources name only Node, Playwright, esbuild, React and upstream A2UI; its renderer bundle reads nothing of Composer", () => {
    const r = spawnSync(process.execPath, [BOUNDARY], { encoding: "utf8" });
    const report = JSON.parse(r.stdout);
    expect(report.controls.every((c: Json) => c.caught), JSON.stringify(report.controls)).toBe(true);
    expect(report.unaccounted).toEqual([]);
    for (const [file, s] of Object.entries(report.sources) as Array<[string, Json]>) expect(s.forbidden, file).toEqual([]);
    expect(report.bundle.forbidden).toEqual([]);
    expect(report.bundle.own).toEqual(["e2e/authority-agent/renderer/page.js"]);
    expect(report.bundle.packages.filter((p: string) => p.startsWith("@dspack-studio") || p.startsWith("@aestheticfunction"))).toEqual([]);
    expect(r.status).toBe(0);
  }, 60_000);
});

describe.runIf(process.env.S3_INTEROP === "1")("the independent agent, against the authority, over HTTP and MCP", () => {
  beforeAll(async () => {
    w = await execWorld();
    pilots = [await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS]), await pilot(w, [...ESTIMATE_REFS, ...HOTEL_REFS])];
    out = process.env.S3_INTEROP_OUT ? resolve(process.env.S3_INTEROP_OUT) : join(w.dir, "agent");
    mkdirSync(join(w.dir, "credentials"), { recursive: true, mode: 0o700 });
    const args = ["--authority", String(await w.a.mf.ready), "--out", out];
    for (const run of RUNS) {
      const c = await Agent.issue(pilots[run.project]!, ["discover", "session", "act"]);
      const file = join(w.dir, "credentials", `${run.protocol}.txt`);
      writeFileSync(file, c.text, { mode: 0o600 });
      chmodSync(file, 0o600);
      args.push("--run", `${run.protocol}=${file}`);
    }
    // The agent's environment: nothing of the operator's but the path, and the browser override if any.
    const env: Record<string, string> = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "" };
    if (process.env.AGENT_CHROMIUM) env.AGENT_CHROMIUM = process.env.AGENT_CHROMIUM;
    exit = await new Promise<number | null>((done) => {
      const child = spawn(process.execPath, [AGENT, ...args], { env, stdio: ["ignore", "inherit", "pipe"] });
      child.stderr.on("data", (d) => (stderr += String(d)));
      child.on("exit", (code) => done(code));
    });
    result = existsSync(join(out, "result.json")) ? JSON.parse(readFileSync(join(out, "result.json"), "utf8")) : {};
  }, 600_000);
  afterAll(() => w?.dispose({ remove: !process.env.S3_INTEROP_OUT }));

  it("the agent ran both tasks in both A2UI versions, as JSON and as AG-UI, and every check it made passed", () => {
    expect(exit, stderr).toBe(0);
    expect(result.runs.map((r: Json) => r.protocolVersion)).toEqual(["0.9.1", "1.0"]);
    for (const run of result.runs) {
      expect(run.journeys.map((j: Json) => `${j.task}/${j.delivery}`)).toEqual(["reserve-hotel/json", "reserve-hotel/agui", "convert-estimate/json", "convert-estimate/agui"]);
      for (const j of run.journeys) expect(j, JSON.stringify(j)).toMatchObject({ error: null, commitment: "succeeded", completeness: "completed" });
      expect(run.checks.filter((c: Json) => !c.ok)).toEqual([]);
      expect(run.pageErrors).toEqual([]);
    }
  });

  it("each effect the authority's adapter applied is exactly what the agent saw confirmed", async () => {
    for (const run of RUNS) {
      const pl = pilots[run.project]!;
      const hotel = await adapterControl(w, pl.t.tenantId, pl.p, "hotel", { op: "inspect" });
      const estimate = await adapterControl(w, pl.t.tenantId, pl.p, "estimate", { op: "inspect" });
      for (const delivery of ["json", "agui"]) {
        const t = (task: string) => JSON.parse(readFileSync(join(out, "transcripts", `${run.protocol}-${task}-${delivery}.json`), "utf8")).entries as Json[];
        const accepted = (entries: Json[]) => {
          const last = entries.filter((e) => e.request.path.endsWith("/actions")).at(-1)!;
          return delivery === "json" ? last.response.body.result.commitment.key : last.response.body.events.find((e: Json) => e.name === "studio.action.accepted").value.actionId;
        };
        const h = t("reserve-hotel");
        const held = h.find((e) => e.request.path.endsWith("/tools/hold_choice"))!.response.body.result.result.confirmation;
        const booked = hotel.bookings.filter((b: Json) => b.key === accepted(h));
        expect(booked).toHaveLength(1);
        expect(booked[0]).toMatchObject({ hotel_id: held.hotelId, check_in: held.checkIn, check_out: held.checkOut, guests: held.guests, nights: held.nights, total: held.total, currency: held.currency });
        const e = t("convert-estimate");
        const typed = e.find((x) => x.request.path.endsWith("/tools/check_project"))!.request.body;
        const estimateId = e.find((x) => x.request.path.endsWith("/tools/get_estimate"))!.request.body.estimateId;
        const converted = estimate.estimates.filter((x: Json) => x.converted_key === accepted(e));
        expect(converted).toHaveLength(1);
        expect(converted[0]).toMatchObject({ estimate_id: estimateId, project_name: typed.projectName, project_owner: typed.owner, project_start: typed.startDate });
      }
    }
  });

  it("the transcripts hold no credential, credential hash or secret, and no request named an internal id the agent was not given", () => {
    const files = readdirSync(join(out, "transcripts"));
    expect(files.sort()).toEqual(RUNS.flatMap((r) => [`${r.protocol}-convert-estimate-agui.json`, `${r.protocol}-convert-estimate-json.json`, `${r.protocol}-discovery.json`, `${r.protocol}-reserve-hotel-agui.json`, `${r.protocol}-reserve-hotel-json.json`]).sort());
    const all = files.map((f) => readFileSync(join(out, "transcripts", f), "utf8")).join("\n");
    for (const run of RUNS) {
      const text = readFileSync(join(w.dir, "credentials", `${run.protocol}.txt`), "utf8");
      expect(all).not.toContain(text.split(".").pop());
      expect(all).not.toContain(text);
      const pl = pilots[run.project]!;
      for (const hidden of [pl.audienceId, ...[...pl.refs.values()].flatMap((r) => [r.publicationId, r.approvalId])]) expect(all).not.toContain(hidden);
    }
    expect(all).not.toMatch(/afc_[0-9a-f]{32}\./);
  });
});
