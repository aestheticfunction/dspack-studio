/**
 * The harness against the pilot Worker itself, in the local Worker runtime with its real ledger (the Worker's own test
 * harness, apps/composer/worker/pilot/test). The model is the stub's and nothing leaves this machine. What it holds:
 * the two sides agree on every bound and every cost, and each side's stop is one the other understands.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { loadReference, type LoadedReference } from "../references";
import { ARMS } from "./plan";
import { readEvidence, runArm, stageDir } from "./run";
import { stubModel } from "./stub";

type Json = Record<string, any>;
const HARNESS = new URL("../../../../apps/composer/worker/pilot/test/harness.mjs", import.meta.url).href;
const MODEL = ARMS.H1.model;
let astryx: LoadedReference;
let pilot: Json | undefined;
let root: string;
beforeAll(async () => {
  astryx = await loadReference("astryx");
}, 60_000);
afterEach(async () => {
  await pilot?.stop();
  rmSync(root, { recursive: true, force: true });
});

/** The pilot with the operator's benchmark session open for H1, and one arm's run on it. */
async function start(reply?: (n: number) => Json | undefined) {
  const { pilot: boot, OPERATOR, HOST } = (await import(HARNESS)) as Json;
  const p = (pilot = (await boot({ vars: { HOSTED_MODEL: MODEL } })) as Json);
  root = mkdtempSync(join(tmpdir(), "h7-worker-"));
  const ai = stubModel({ reference: astryx, model: MODEL });
  let n = 0;
  p.provider.reply = async (call: Json) => {
    const answer = { result: await ai.run(MODEL, call.input) };
    return reply?.(n++) ?? answer;
  };
  const opened = await p.act("open", { email: OPERATOR, code: "A1", purpose: "benchmark-a", minutes: 170 });
  expect(opened.json, opened.text).not.toHaveProperty("refused");
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const { status, text } = await p.request(url.replace(HOST, ""), { as: OPERATOR, method: "POST", body: init.body });
    return new Response(text, { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  // The Worker paces itself by its own clock, so a wait here moves that clock.
  const sleep = (ms: number) => p.advance(ms) as Promise<void>;
  const run = () => runArm({ stage: "a", arm: "H1", root, repetitions: 1, baseUrl: HOST, fetchImpl, synthetic: true, spacingMs: 0, sleep, log: () => undefined, reference: astryx });
  const requests = () => readFileSync(join(stageDir(root, "a"), "requests.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as Json);
  return { p, run, requests };
}
/** What the Worker's own ledger says the stage has committed. */
const committed = async (p: Json): Promise<number> => ((await p.status()) as Json).spent["benchmark-a"].totalUsd;

describe("one repetition on the pilot Worker", () => {
  it("runs whole, and the harness's total is the Worker's ledger's", async () => {
    const { p, run, requests } = await start();
    const result = await run();
    expect(result.stopped).toBeUndefined();
    expect(readEvidence(stageDir(root, "a")).filter((l) => l.kind === "build")).toHaveLength(13);
    expect(result.usd).toBeGreaterThan(0);
    expect(result.usd).toBeCloseTo(await committed(p), 9);
    // Sent faster than the Worker allows, some requests were refused before any call and waited out at no cost; every
    // other made one call, and one made two (its first answer was not JSON).
    const lines = requests();
    const released = lines.filter((l) => l.reason === "refused before any provider call").length;
    expect(released).toBeGreaterThan(0);
    expect(p.provider.calls).toHaveLength(lines.filter((l) => l.adjust === undefined).length - released + 1);
  }, 120_000);

  it("a call the gateway refused is held by both: the run stops, and going on is refused until the operator has reconciled it", async () => {
    const { p, run } = await start((n) => (n === 2 ? { reject: { status: 429, message: "rate limited" } } : undefined));
    const first = await run();
    expect(first.stopped).toMatchObject({ reason: "usage-missing" });
    // The harness counts the retry the Worker might have made as well, so it never says less.
    expect(first.usd).toBeGreaterThanOrEqual(await committed(p));
    const sent = p.provider.calls.length;
    const second = await run();
    expect(second.stopped).toMatchObject({ reason: "paused" });
    expect([second.usd, p.provider.calls.length]).toEqual([first.usd, sent]);
  }, 120_000);

  it("a session the operator closes stops the run before its next call", async () => {
    let close: Promise<unknown> | undefined;
    const { p, run } = await start((n) => {
      if (n === 3) close = pilot!.act("close", { code: "A1" });
      return undefined;
    });
    const result = await run();
    await close;
    expect(result.stopped).toMatchObject({ reason: "session-closed" });
    expect(result.usd).toBeCloseTo(await committed(p), 9);
  }, 120_000);
});
