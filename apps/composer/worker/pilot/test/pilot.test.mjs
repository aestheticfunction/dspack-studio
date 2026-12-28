/**
 * The hosted pilot's controls, each through the whole Worker (H-1, H-2, H-4). A refusal is only a refusal if the
 * provider was not called, so every test that expects one counts the calls. controls.mjs removes each enforcing line in
 * turn and shows the test named for it failing.
 */
import { afterEach, describe, expect, it } from "vitest";
import { ANSWER_USD, HOST, HOUR, ONE, OPERATOR, REQUEST, TWO, answer, otherKeys, pilot } from "./harness.mjs";

let p;
const start = async (options) => (p = await pilot(options));
afterEach(() => p?.stop());

const refusedWith = (res, code, status) => {
  expect([res.json?.error, res.status, res.json?.calls]).toEqual([code, status, []]);
  expect(res.json.message.length).toBeGreaterThan(20);
};
const small = [["config.mjs", "participant: usd(8)", "participant: usd(0.2)"], ["config.mjs", "day: usd(8)", "day: usd(0.3)"], ["config.mjs", "total: usd(30)", "total: usd(0.5)"]];
/** What the one unclear call still counts for. One of these requests reserves about 0.044 USD. */
const reservedStill = async () => {
  const { unclear } = await p.status();
  expect(unclear).toHaveLength(1);
  expect(unclear[0].usd).toBeGreaterThan(0.04);
  return unclear[0].usd;
};

describe("H-1: only a person Access vouches for", () => {
  it("authorization: no token, a wrong signature, audience, issuer, kind or age: refused, and no model is called", async () => {
    await start();
    expect((await p.open()).status).toBe(200);
    const cases = {
      none: {},
      garbage: { token: "a.b.c" },
      signature: { token: await p.token(ONE, { key: otherKeys.privateKey }) },
      audience: { token: await p.token(ONE, { aud: "b".repeat(64) }) },
      issuer: { token: await p.token(ONE, { iss: "https://other-team.cloudflareaccess.com" }) },
      expired: { token: await p.token(ONE, { lasts: -60_000 }) },
      "a service token": { token: await p.token(undefined, { claims: { common_name: "ci.access" } }) },
      "a service token with an address": { token: await p.token(ONE, { claims: { common_name: "ci.access" } }) },
      "not an application token": { token: await p.token(ONE, { type: "org" }) },
      "no address": { token: await p.token(undefined) },
    };
    for (const [name, given] of Object.entries(cases)) {
      const res = await p.request("/api/propose", { method: "POST", body: REQUEST, ...given });
      expect([name, res.status, res.json?.error, res.json?.calls]).toEqual([name, 401, "sign-in-required", []]);
      expect((await p.request("/api/models", given)).status, name).toBe(401);
      expect((await p.request("/", given)).status, `${name}, the page`).toBe(401);
    }
    expect(p.provider.calls).toHaveLength(0);
    expect((await p.propose()).status).toBe(200);
    expect((await p.request("/", { as: ONE })).text).toBe("asset");
  });

  it("authorization: a verified person with no session is refused", async () => {
    await start();
    await p.open();
    refusedWith(await p.propose(TWO), "no-session", 403);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("authorization: without the Access application configured, nobody is admitted", async () => {
    for (const vars of [{ ACCESS_AUD: "" }, { ACCESS_ISSUER: "http://synthetic-team.cloudflareaccess.com" }]) {
      await start({ vars });
      refusedWith(await p.propose(), "unavailable", 503);
      expect((await p.request("/", { as: ONE })).status).toBe(503);
      await p.stop();
    }
    p = undefined;
  });

  it("isolation: another hostname, whatever routes to this Worker, reaches nothing", async () => {
    await start();
    await p.open();
    for (const base of ["https://dspack-studio-composer-pilot.example.workers.dev", "https://composer.aesthetic-function.com", HOST.replace("https", "http")]) {
      expect((await p.propose(ONE, REQUEST, { base })).status).toBe(404);
    }
    expect(p.provider.calls).toHaveLength(0);
  });

  it("authorization: only the operator, with the script's header, can act", async () => {
    await start();
    for (const options of [{ as: ONE }, { as: undefined }, { headers: {} }]) {
      expect((await p.act("open", { email: ONE, code: "P1", purpose: "pilot", minutes: 10 }, options)).status).toBeGreaterThanOrEqual(400);
    }
    refusedWith(await p.propose(), "no-session", 403);
    expect((await p.act("propose", REQUEST)).status).toBe(404);
  });
});

describe("H-2: on only until a time", () => {
  it("expiry: the switch without an exact, near, future end time is off", async () => {
    await start();
    await p.open();
    const off = { "no end time": { HOSTED_AI_UNTIL: "" }, malformed: { HOSTED_AI_UNTIL: "tonight" }, "no zone": { HOSTED_AI_UNTIL: p.until(HOUR).slice(0, -1) }, past: { HOSTED_AI_UNTIL: p.until(-1000) }, "too far": { HOSTED_AI_UNTIL: p.until(4 * HOUR) }, "not exactly on": { HOSTED_AI: "ON" } };
    for (const [name, vars] of Object.entries(off)) {
      await p.restart(vars);
      expect([name, (await p.propose()).json.error]).toEqual([name, "unavailable"]);
      expect((await p.open(TWO)).json, name).toEqual({ refused: "unavailable" });
    }
    expect(p.provider.calls).toHaveLength(0);
  });

  it("expiry: a session ends at its time, and at the switch's if that is sooner", async () => {
    await start({ vars: {} });
    await p.open(ONE, { minutes: 30 });
    await p.open(TWO, { minutes: 180 });
    expect((await p.propose()).status).toBe(200);
    await p.advance(31 * 60_000);
    refusedWith(await p.propose(), "session-expired", 403);
    expect((await p.propose(TWO)).status).toBe(200);
    await p.advance(91 * 60_000);
    refusedWith(await p.propose(TWO), "unavailable", 503);
    expect(p.provider.calls).toHaveLength(2);
    expect((await p.status()).sessions.map((s) => s.state)).toEqual(["expired", "expired"]);
  });
});

describe("revocation and rollback: what ended stays ended", () => {
  const ON = {};
  it("revocation: a closed session is refused, and no deployment or rollback reopens it", async () => {
    await start();
    await p.open();
    expect((await p.propose()).status).toBe(200);
    expect((await p.act("close", { code: "P1" })).json).toEqual({ closed: ["P1"] });
    refusedWith(await p.propose(), "session-closed", 403);
    await p.restart(ON); // the same version again
    refusedWith(await p.propose(), "session-closed", 403);
    await p.restart({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" }); // an ordinary deployment
    refusedWith(await p.propose(), "unavailable", 503);
    await p.restart(ON); // a rollback to the version that was on, before its end time
    refusedWith(await p.propose(), "session-closed", 403);
    expect(p.provider.calls).toHaveLength(1);
  });

  it("revocation: a revoked person is refused at once, on a token still valid, and cannot be given a session again", async () => {
    await start();
    await p.open();
    const token = await p.token(ONE);
    expect((await p.request("/api/propose", { token, method: "POST", body: REQUEST })).status).toBe(200);
    expect((await p.act("revoke", { code: "P1" })).status).toBe(200);
    refusedWith(await p.request("/api/propose", { token, method: "POST", body: REQUEST }), "revoked", 403);
    await p.restart(ON);
    refusedWith(await p.propose(), "revoked", 403);
    await p.act("reconcile", { entries: p.log() });
    expect((await p.open()).json).toEqual({ refused: "revoked" });
    // Also before a first session, by address.
    expect((await p.act("revoke", { email: TWO })).status).toBe(200);
    expect((await p.open(TWO)).json).toEqual({ refused: "revoked" });
    expect(p.provider.calls).toHaveLength(1);
  });

  it("rollback: once seen with the switch off, a session stays closed when an earlier version brings \"on\" back", async () => {
    await start();
    await p.open();
    await p.restart({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
    refusedWith(await p.propose(), "unavailable", 503);
    await p.restart(ON);
    refusedWith(await p.propose(), "session-closed", 403);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("rollback: with nobody asking, the ledger sees the switch off by itself", async () => {
    const fast = [["ledger.mjs", "const LOOK_EVERY_MS = MINUTE;", "const LOOK_EVERY_MS = 300;"]];
    await start({ edits: fast });
    await p.open();
    await p.restart({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" }, fast);
    // Only a page load, which asks the ledger nothing: the alarm set while the session was open does the rest.
    await p.request("/", { as: ONE });
    await new Promise((r) => setTimeout(r, 2500));
    await p.restart(ON, []);
    refusedWith(await p.propose(), "session-closed", 403);
  });

  it("rollback: a version whose code would reopen or lengthen a session is refused by the stored state itself", async () => {
    await start();
    await p.open();
    await p.act("close");
    const again = "INSERT OR REPLACE INTO sessions SELECT id, person, purpose, model, limit_nanos, opened_at, expires_at, 'open', NULL, NULL FROM sessions";
    for (const change of ["UPDATE sessions SET state = 'open'", "DELETE FROM sessions", again]) {
      await p.restart(ON, [["ledger.mjs", "  tend(now, workerOn = true) {", `  tend(now, workerOn = true) {\n    this.sql.exec("${change}");`]]);
      expect((await p.propose()).status).toBeGreaterThanOrEqual(500);
    }
    await p.restart(ON);
    refusedWith(await p.propose(), "session-closed", 403);
    await p.act("revoke", { code: "P1" });
    await p.restart(ON, [["ledger.mjs", "  tend(now, workerOn = true) {", `  tend(now, workerOn = true) {\n    this.sql.exec("INSERT OR REPLACE INTO people SELECT person, code, operator, NULL FROM people");`]]);
    expect((await p.propose()).status).toBeGreaterThanOrEqual(500);
    await p.restart(ON);
    refusedWith(await p.propose(), "revoked", 403);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("rollback: what was spent survives a deployment and a rollback", async () => {
    await start();
    await p.open(ONE, { limitUsd: 0.05 });
    expect((await p.propose()).status).toBe(200);
    const spent = (await p.status()).sessions[0].usd;
    expect(spent).toBeCloseTo(ANSWER_USD, 9);
    expect((await p.propose()).status).toBe(200);
    refusedWith(await p.propose(), "session-budget", 403);
    await p.restart(ON);
    refusedWith(await p.propose(), "session-budget", 403);
    expect((await p.status()).sessions[0].usd).toBeCloseTo(2 * ANSWER_USD, 9);
  });

  it("revocation: ending the pilot is final", async () => {
    await start();
    await p.open();
    expect((await p.act("end", {})).status).toBe(409);
    expect((await p.act("end", { confirm: "end the pilot" })).status).toBe(200);
    await p.restart(ON);
    refusedWith(await p.propose(), "pilot-ended", 403);
    expect((await p.open(TWO)).json).toEqual({ refused: "pilot-ended" });
  });

  it("expiry: the pilot ends 21 days after its first participant's session", async () => {
    await start();
    await p.open();
    await p.act("close");
    await p.advance(21 * 24 * HOUR + 1000);
    await p.restart({ HOSTED_AI_UNTIL: p.until(HOUR) });
    expect((await p.open(TWO)).json).toEqual({ refused: "pilot-ended" });
    expect((await p.open(OPERATOR, { purpose: "benchmark-a" })).status).toBe(200);
  });
});

describe("H-4: every limit, before the call", () => {
  it("session budget: the call that could pass it is refused, and a smaller one is not", async () => {
    await start();
    await p.open(ONE, { limitUsd: 0.046 });
    expect((await p.propose()).status).toBe(200);
    refusedWith(await p.propose(), "session-budget", 403);
    expect(p.provider.calls).toHaveLength(1);
  });

  it("session budget: also bounds one person's day, across sessions", async () => {
    await start({ edits: [["config.mjs", "session: usd(4)", "session: usd(0.046)"]] });
    await p.open();
    expect((await p.propose()).status).toBe(200);
    await p.act("close");
    await p.act("reconcile", { entries: p.log() });
    expect((await p.open()).status).toBe(200);
    refusedWith(await p.propose(), "session-budget", 403);
    expect(p.provider.calls).toHaveLength(1);
  });

  it("participant budget: over all their sessions", async () => {
    await start({ edits: [["config.mjs", "participant: usd(8)", "participant: usd(0.046)"]] });
    await p.open();
    expect((await p.propose()).status).toBe(200);
    refusedWith(await p.propose(), "participant-budget", 403);
    await p.open(TWO);
    expect((await p.propose(TWO)).status).toBe(200);
    expect(p.provider.calls).toHaveLength(2);
  });

  it("day budget: everyone's, and it starts again the next day", async () => {
    await start({ edits: [["config.mjs", "day: usd(8)", "day: usd(0.046)"]] });
    await p.open();
    await p.open(TWO);
    expect((await p.propose()).status).toBe(200);
    refusedWith(await p.propose(TWO), "day-budget", 403);
    await p.act("close");
    await p.act("reconcile", { entries: p.log() });
    await p.advance(24 * HOUR);
    await p.restart({ HOSTED_AI_UNTIL: p.until(HOUR) });
    await p.open(TWO);
    expect((await p.propose(TWO)).status).toBe(200);
    expect(p.provider.calls).toHaveLength(2);
  });

  it("total budget: everyone's, for the whole pilot", async () => {
    await start({ edits: [["config.mjs", "total: usd(30)", "total: usd(0.046)"]] });
    await p.open();
    await p.open(TWO);
    expect((await p.propose()).status).toBe(200);
    refusedWith(await p.propose(TWO), "pilot-budget", 403);
    expect(p.provider.calls).toHaveLength(1);
  });

  it("concurrency: requests sent together never reserve past a limit", async () => {
    await start({ edits: small });
    let release;
    const gate = new Promise((r) => (release = r));
    p.provider.reply = async () => (await gate, { result: answer() });
    await p.open();
    await p.open(TWO);
    const sent = Array.from({ length: 14 }, (_, i) => p.propose(i % 2 ? ONE : TWO));
    // Each reserves about 0.044 USD: at most four fit a person's 0.20, and six the day's 0.30.
    await expect.poll(() => p.provider.calls.length).toBeGreaterThanOrEqual(6);
    await new Promise((r) => setTimeout(r, 300));
    expect(p.provider.calls).toHaveLength(6);
    const { spent, sessions } = await p.status();
    expect(spent.pilot.todayUsd).toBeLessThanOrEqual(0.3);
    for (const s of sessions) expect(s.usd).toBeLessThanOrEqual(0.2);
    release();
    const results = await Promise.all(sent);
    expect(p.provider.calls).toHaveLength(6);
    expect(results.filter((r) => r.status === 200)).toHaveLength(6);
    for (const r of results.filter((x) => x.status !== 200)) expect(["participant-budget", "day-budget"]).toContain(r.json.error);
  });

  it("concurrency: at most eighteen calls start in a minute, and the refused one cost nothing", async () => {
    await start();
    await p.open();
    const results = await Promise.all(Array.from({ length: 22 }, () => p.propose()));
    expect(results.filter((r) => r.status === 200)).toHaveLength(18);
    for (const r of results.filter((x) => x.status !== 200)) refusedWith(r, "rate-limited", 429);
    expect(p.provider.calls).toHaveLength(18);
    await p.advance(61_000);
    expect((await p.propose()).status).toBe(200);
  });

  it("the parse retry is a second reservation, and one the budget refuses is not sent", async () => {
    await start();
    p.provider.reply = () => ({ result: answer({ content: [{ type: "text", text: "Here you are:" }] }) });
    await p.open(ONE, { limitUsd: 0.0455 });
    const res = await p.propose();
    expect([res.status, res.json.error, res.json.calls.length, res.json.calls[0].outcome]).toEqual([403, "session-budget", 1, "unusable-output"]);
    expect(res.json.usage).toEqual({ inputTokens: 1000, outputTokens: 500 });
    expect(p.provider.calls).toHaveLength(1);
  });

  it("a request that is not text alone has no bound, and is refused", async () => {
    await start();
    await p.open();
    const image = { ...REQUEST, messages: [{ role: "user", content: [{ type: "image", source: { type: "url", url: "https://x.test/a.png" } }] }] };
    refusedWith(await p.propose(ONE, image), "invalid-request", 400);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("a conversation the provider would refuse for its form is refused here, so that it cannot pause everyone", async () => {
    await start();
    await p.open();
    const user = { role: "user", content: "a form" };
    const assistant = { role: "assistant", content: "{}" };
    for (const messages of [[], [{ role: "user", content: "" }], [user, { role: "user", content: " \n" }], [assistant, user], [user, assistant]]) refusedWith(await p.propose(ONE, { ...REQUEST, messages }), "invalid-request", 400);
    expect(p.provider.calls).toHaveLength(0);
    // The shape of a refinement, and of a repair.
    expect((await p.propose(ONE, { ...REQUEST, messages: [user, assistant, user] })).status).toBe(200);
  });

  it("a session is bounded when it is opened: purpose, people, time, model and limit", async () => {
    await start();
    for (const over of [{ purpose: "other" }, { minutes: 181 }, { minutes: 0 }, { limitUsd: 4.01 }, { limitUsd: 0 }, { code: "one@example.test" }]) expect((await p.open(ONE, over)).json, JSON.stringify(over)).toEqual({ refused: "invalid-request" });
    expect((await p.open(ONE, { purpose: "benchmark-a" })).json).toEqual({ refused: "operator-only" });
    for (let i = 1; i <= 5; i++) expect((await p.open(`p${i}@example.test`, { code: `P${i}` })).status).toBe(200);
    expect((await p.open("p6@example.test", { code: "P6" })).json).toEqual({ refused: "too-many-people" });
    expect((await p.open("p7@example.test", { code: "P1" })).json).toEqual({ refused: "code-in-use" });
    expect((await p.open(OPERATOR)).status).toBe(200);
    await p.restart({ HOSTED_MODEL: "anthropic/claude-sonnet-5.6" });
    expect((await p.open("p1@example.test", { code: "P1" })).json).toEqual({ refused: "model-not-for-purpose" });
    refusedWith(await p.propose("p1@example.test"), "unavailable", 503);
  });
});

describe("provider failure: nothing is assumed to be free", () => {
  const failures = {
    "a transport error": { reject: { message: "connection reset" } },
    "a 429 from the gateway": { reject: { message: "Too Many Requests", status: 429 } },
    "no usage": { result: answer({ usage: undefined }) },
    "half a usage": { result: answer({ usage: { input_tokens: 1000 } }) },
    "usage of nothing": { result: answer({ usage: { input_tokens: 0, output_tokens: 0 } }) },
    "another model": { result: answer({ model: "claude-sonnet-5-6" }) },
    "no model": { result: answer({ model: undefined }) },
    "more input than was reserved": { result: answer({ usage: { input_tokens: 90_000, output_tokens: 5 } }) },
    "more output than was allowed": { result: answer({ usage: { input_tokens: 10, output_tokens: 8193 } }) },
    "a cache write": { result: answer({ usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 900 } }) },
  };
  it.each(Object.entries(failures))("provider failure: %s keeps its whole reservation and pauses everyone, across a restart", async (_name, reply) => {
    await start();
    await p.open();
    await p.open(TWO);
    p.provider.reply = () => reply;
    await p.propose();
    const reserved = await reservedStill();
    expect((await p.status()).spent.pilot.totalUsd).toBeCloseTo(reserved, 9);
    p.provider.reply = () => ({ result: answer() });
    refusedWith(await p.propose(TWO), "paused", 503);
    await p.restart({});
    refusedWith(await p.propose(TWO), "paused", 503);
    expect(p.provider.calls).toHaveLength(1);
  });

  it("provider failure: a call that ran out of time is held; its late answer changes nothing", async () => {
    await start({ edits: [["config.mjs", "timeoutMs: 45_000", "timeoutMs: 300"]] });
    await p.open();
    p.provider.reply = () => new Promise((r) => setTimeout(() => r({ result: answer() }), 900));
    // The Worker lives on long enough to receive the late answer.
    const res = await p.propose(ONE, REQUEST, { headers: { "x-test-linger": "2000" } });
    expect([res.status, res.json.error]).toEqual([502, "provider-unavailable"]);
    expect((await p.status()).unclear).toMatchObject([{ why: "timeout" }]);
    await new Promise((r) => setTimeout(r, 1200));
    expect((await p.status()).unclear).toMatchObject([{ why: "timeout" }]);
    refusedWith(await p.propose(), "paused", 503);
  });

  it("provider failure: a call whose turn comes after its request has ended is not made, and is held", async () => {
    const late = ["worker.mjs", "      const { id, refused: code } = await ledger.reserve({", "      await new Promise((r) => setTimeout(r, 700));\n      const { id, refused: code } = await ledger.reserve({"];
    await start({ edits: [["config.mjs", "timeoutMs: 45_000", "timeoutMs: 300"], late] });
    await p.open();
    const res = await p.propose(ONE, REQUEST, { headers: { "x-test-linger": "2000" } });
    expect([res.status, res.json.error]).toEqual([502, "provider-unavailable"]);
    await new Promise((r) => setTimeout(r, 1000));
    expect(p.provider.calls).toHaveLength(0);
    expect((await p.status()).unclear).toMatchObject([{ why: "timeout" }]);
  });

  it("provider failure: a call whose Worker died with it pauses the pilot once its time has passed", async () => {
    await start();
    await p.open();
    p.provider.reply = () => new Promise(() => {});
    p.propose().catch(() => {});
    await expect.poll(() => p.provider.calls.length).toBe(1);
    await p.restart({});
    p.provider.reply = () => ({ result: answer() });
    expect((await p.propose()).status).toBe(200);
    await p.advance(76_000);
    refusedWith(await p.propose(), "paused", 503);
  });

  it("a request the model declines is reported as declined, settled at its cost, and not asked again", async () => {
    await start();
    await p.open();
    p.provider.reply = () => ({ result: answer({ stop_reason: "refusal", content: [] }) });
    const res = await p.propose();
    expect([res.status, res.json.error, res.json.cause, res.json.calls.length]).toEqual([502, "declined", "unusable-output", 1]);
    expect(p.provider.calls).toHaveLength(1);
    expect((await p.status()).spent.pilot.totalUsd).toBeCloseTo(ANSWER_USD, 9);
  });
});

describe("reconciliation: the ledger against the gateway's own accounting", () => {
  const LATER = 6 * 60_000;
  it("reconciliation: calls that agree are matched, and until then no new session opens", async () => {
    await start();
    await p.open();
    await p.propose();
    await p.act("close");
    expect((await p.open()).json).toEqual({ refused: "unreconciled" });
    expect((await p.act("reconcile", { entries: p.log() })).json).toEqual({ matched: 1, resolved: 0, waiting: 0, findings: [], paused: false });
    expect((await p.open()).status).toBe(200);
  });

  it("reconciliation: a cost that differs, a missing call and a call nobody reserved each stop generation until named", async () => {
    const wrong = {
      "cost-differs": () => p.log(undefined, () => ({ cost: 0.004 })),
      "cost-not-logged": () => p.log(undefined, () => ({ cost: undefined })),
      "other-model": () => p.log(undefined, () => ({ model: "claude-sonnet-5.6" })),
      "logged-twice": () => [...p.log(), ...p.log(undefined, () => ({ id: "again" }))],
      "not-logged": () => [],
      unrecorded: () => [...p.log(), { id: "stranger", at: new Date(p.now()).toISOString(), model: "claude-haiku-4.5", status: 200, cost: 0.01 }],
    };
    for (const [finding, entries] of Object.entries(wrong)) {
      await start();
      await p.open();
      await p.propose();
      const before = (await p.status()).spent.pilot.totalUsd;
      await p.advance(LATER);
      const found = (await p.act("reconcile", { entries: entries() })).json;
      expect(found.findings.map((k) => k.split(":")[0]), finding).toEqual([finding]);
      refusedWith(await p.propose(), "paused", 503);
      await p.restart({});
      refusedWith(await p.propose(), "paused", 503);
      // An unrelated or a blanket acceptance clears nothing.
      expect((await p.act("reconcile", { entries: entries(), accept: ["all", `${finding}:other`] })).json.paused).toBe(true);
      expect((await p.act("reconcile", { entries: entries(), accept: found.findings })).json).toMatchObject({ findings: [], paused: false });
      const counted = (await p.status()).spent.pilot.totalUsd;
      expect(counted, finding).toBeGreaterThan(before);
      // The gateway still lists the same rows the next time. What was explained once is not asked again, or counted twice.
      expect((await p.act("reconcile", { entries: entries() })).json, finding).toEqual({ matched: 0, resolved: 0, waiting: 0, findings: [], paused: false });
      expect((await p.status()).spent.pilot.totalUsd, finding).toBe(counted);
      expect((await p.propose()).status, finding).toBe(200);
      expect(p.provider.calls).toHaveLength(2);
      await p.stop();
    }
    p = undefined;
  });

  it("reconciliation: a held call takes the gateway's cost, and keeps its whole reservation when the log gives none", async () => {
    for (const [entry, usd] of [[{ cost: 0.0035 }, ANSWER_USD], [{ status: 429, cost: undefined }, undefined], [{ status: 500, cost: 0 }, undefined]]) {
      await start();
      await p.open();
      p.provider.reply = () => ({ reject: { message: "socket closed" } });
      await p.propose();
      const reserved = await reservedStill();
      expect((await p.act("reconcile", { entries: p.log(undefined, () => entry) })).json).toEqual({ matched: 0, resolved: 1, waiting: 0, findings: [], paused: false });
      expect((await p.status()).spent.pilot.totalUsd).toBeCloseTo(usd ?? reserved, 9);
      p.provider.reply = () => ({ result: answer() });
      expect((await p.propose()).status).toBe(200);
      await p.stop();
    }
    p = undefined;
  });

  it("reconciliation: another model having served is not cleared by a matching cost", async () => {
    await start();
    await p.open();
    p.provider.reply = () => ({ result: answer({ model: "claude-sonnet-5-6" }) });
    await p.propose();
    const { findings } = (await p.act("reconcile", { entries: p.log() })).json;
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatch(/^other-model:/);
    refusedWith(await p.propose(), "paused", 503);
  });

  it("reconciliation: a call the gateway has not listed yet waits, and is not a finding", async () => {
    await start();
    await p.open();
    await p.propose();
    expect((await p.act("reconcile", { entries: [] })).json).toEqual({ matched: 0, resolved: 0, waiting: 1, findings: [], paused: false });
    expect((await p.propose()).status).toBe(200);
  });
});

describe("reconciliation: a finding is cleared by its name alone", () => {
  const LATER = 6 * 60_000;
  const kinds = (found) => found.findings.map((k) => k.split(":")[0]).sort();
  const run = async (entries, accept) => (await p.act("reconcile", { entries, ...(accept ? { accept } : {}) })).json;
  const called = async (reply) => {
    await start();
    await p.open();
    if (reply) p.provider.reply = () => reply;
    await p.propose();
    p.provider.reply = () => ({ result: answer() });
  };

  it("reconciliation: a finding stands when a later log leaves the row out, or shows a better one", async () => {
    const wrong = {
      "cost-differs": () => p.log(undefined, () => ({ cost: 0.004 })),
      "other-model": () => p.log(undefined, () => ({ model: "claude-sonnet-5.6" })),
      "logged-twice": () => [...p.log(), ...p.log(undefined, () => ({ id: "again" }))],
    };
    for (const [finding, entries] of Object.entries(wrong)) {
      await called();
      expect(kinds(await run(entries())), finding).toEqual([finding]);
      for (const next of [[], p.log()]) {
        const found = await run(next);
        expect([finding, kinds(found), found.paused, found.matched]).toEqual([finding, [finding], true, 0]);
        refusedWith(await p.propose(), "paused", 503);
      }
      await p.stop();
    }
    p = undefined;
  });

  it("reconciliation: only what was missing from the log is answered by the log, once it is there and agrees", async () => {
    await called();
    await p.advance(LATER);
    expect(kinds(await run([]))).toEqual(["not-logged"]);
    expect(kinds(await run(p.log(undefined, () => ({ cost: undefined }))))).toEqual(["cost-not-logged"]);
    expect(kinds(await run([]))).toContain("cost-not-logged");
    expect(await run(p.log())).toEqual({ matched: 1, resolved: 0, waiting: 0, findings: [], paused: false });
  });

  it("reconciliation: every reason is listed, and one accepted does not clear another", async () => {
    await called({ result: answer({ model: "claude-sonnet-5-6" }) });
    await p.advance(LATER);
    const found = await run([]);
    expect(kinds(found)).toEqual(["not-logged", "other-model"]);
    for (const one of found.findings) {
      const still = await run([], [one]);
      expect([kinds(still), still.paused]).toEqual([["not-logged", "other-model"], true]);
    }
    expect(await run([], found.findings)).toEqual({ matched: 0, resolved: 1, waiting: 0, findings: [], paused: false });
  });

  it("reconciliation: what is accepted counts at the most it can have cost, row by row", async () => {
    const spent = async () => (await p.status()).spent.pilot.totalUsd;
    const accepted = async (rows) => {
      await p.advance(LATER);
      const { findings } = await run(rows());
      expect((await run(rows(), findings)).paused).toBe(false);
      return spent();
    };
    const free = () => ({ cost: undefined });
    // Two calls behind one reservation, neither with a cost: two reservations.
    await called({ reject: { message: "socket closed" } });
    const reserved = await reservedStill();
    expect(await accepted(() => [...p.log(undefined, free), ...p.log(undefined, () => ({ id: "again", cost: undefined }))])).toBeCloseTo(2 * reserved, 9);
    await p.stop();
    // More than was reserved, by the provider's own report: that report's price, from the moment it is known.
    await called({ result: answer({ usage: { input_tokens: 90_000, output_tokens: 8192 } }) });
    const reported = (90_000 * 1050 + 8192 * 5250) / 1e9;
    expect(await spent()).toBeCloseTo(reported, 9);
    expect(await accepted(() => p.log(undefined, free))).toBeCloseTo(reported, 9);
    await p.stop();
    // Another model, or another rate, without a cost: the dearest call there is.
    for (const over of [{ model: "claude-sonnet-5-6" }, { usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 900 } }]) {
      await called({ result: answer(over) });
      expect(await accepted(() => p.log(undefined, free))).toBeCloseTo((1_048_576 * 2100 + 16_384 * 10_500) / 1e9, 9);
      await p.stop();
    }
    p = undefined;
  });
});

describe("what is sent, and what is kept", () => {
  it("the request is the public Worker's own, on the pilot's gateway, with nothing cached, retried or logged", async () => {
    await start();
    await p.open();
    await p.propose();
    const [call] = p.provider.calls;
    const { handlePropose } = await import("../../propose.mjs");
    let there;
    await handlePropose(new Request("https://composer.test/api/propose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(REQUEST) }), { HOSTED_AI: "on", AI: { run: async (model, input) => ((there = { model, input }), answer()) } });
    expect(JSON.stringify({ model: call.model, input: call.input })).toBe(JSON.stringify(there));
    expect(call.options).toEqual({ gateway: { id: "composer-pilot-a", collectLog: false, skipCache: true, retries: { maxAttempts: 1 }, metadata: { call: expect.stringMatching(/^[0-9a-f-]{36}$/) } } });
  });

  it("no address, request or answer is stored, and nothing is written to a log", async () => {
    await start();
    await p.open();
    p.provider.reply = () => ({ result: answer({ content: [{ type: "text", text: '{"root":"MARK-ANSWER"}' }] }) });
    await p.propose(ONE, { ...REQUEST, system: "MARK-SYSTEM", messages: [{ role: "user", content: "MARK-PROMPT" }] });
    await p.act("reconcile", { entries: p.log() });
    await p.act("revoke", { email: TWO });
    const kept = p.stored();
    expect(kept).toContain("claude-haiku-4-5-20251001");
    for (const mark of [ONE, TWO, OPERATOR, "example.test", "MARK-", (await p.token(ONE)).slice(0, 40)]) expect(kept, mark).not.toContain(mark);
    expect(p.logs).toEqual([]);
  });

  it("H-5: the page is told what this person can use, and why not", async () => {
    await start();
    expect((await p.models()).json).toMatchObject({ models: ["scripted"], hosted: { available: false, error: "no-session" } });
    await p.open();
    expect((await p.models()).json).toMatchObject({ models: ["scripted", "hosted-ai"], hosted: { available: true, model: "anthropic/claude-haiku-4.5", label: "Claude Haiku 4.5", until: expect.any(Number) } });
    expect(p.provider.calls).toHaveLength(0);
  });
});
