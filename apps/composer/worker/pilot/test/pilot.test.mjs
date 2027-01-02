/**
 * The hosted pilot's controls, each through the whole Worker (H-1, H-2, H-4). A refusal is only a refusal if the
 * provider was not called, so every test that expects one counts the calls. controls.mjs removes each enforcing line in
 * turn and shows the test named for it failing.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ANSWER_USD, HOST, HOUR, ONE, OPERATOR, REQUEST, TWO, answer, otherKeys, pilot, pure } from "./harness.mjs";

let p;
const start = async (options) => (p = await pilot(options));
afterEach(() => p?.stop());

const refusedWith = (res, code, status) => {
  expect([res.json?.error, res.status, res.json?.calls]).toEqual([code, status, []]);
  expect(res.json.message.length).toBeGreaterThan(20);
};
const small = [["config.mjs", "participant: usd(8)", "participant: usd(0.2)"], ["config.mjs", "day: usd(8)", "day: usd(0.3)"], ["config.mjs", "total: usd(30)", "total: usd(0.5)"]];
/** The ledger's own tables, read from the disk. */
const tables = () => {
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
  const file = join(p.dir, readdirSync(p.dir, { recursive: true }).find((f) => /PilotLedger.[0-9a-f]{64}\.sqlite$/.test(f)));
  const db = new DatabaseSync(file, { readOnly: true });
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf%' ESCAPE '\\'").all();
  return Object.fromEntries(names.map(({ name }) => [name, db.prepare(`SELECT * FROM "${name}"`).all().map((row) => ({ ...row }))]));
};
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
      await p.restart(ON, [["ledger.mjs", "  tend(now, worker) {", `  tend(now, worker) {\n    this.sql.exec("${change}");`]]);
      expect((await p.propose()).status).toBeGreaterThanOrEqual(500);
    }
    await p.restart(ON);
    refusedWith(await p.propose(), "session-closed", 403);
    await p.act("revoke", { code: "P1" });
    await p.restart(ON, [["ledger.mjs", "  tend(now, worker) {", `  tend(now, worker) {\n    this.sql.exec("INSERT OR REPLACE INTO people SELECT person, code, operator, NULL FROM people");`]]);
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

/**
 * The rollback correction (A7-CORRECTIONS.md, section 3). Every rollback here is to a version exactly as it was: "on",
 * inside the window it was given, with its own upload time.
 */
describe("shutdown: what was shut down stays so, whatever version comes back", () => {
  const OFF = { HOSTED_AI: "off", HOSTED_AI_UNTIL: "" };
  const ms = (iso) => Date.parse(iso);
  const metadata = (timestamp) => ({ CF_VERSION_METADATA: { id: "v", tag: "", timestamp } });
  const shut = async () => (await p.status()).shutdown;

  it("shutdown: closing the ledger holds when the version that was on is restored inside its window", async () => {
    await start();
    const on = p.version;
    await p.open();
    expect((await p.propose()).status).toBe(200);
    const closed = (await p.act("close")).json;
    expect(closed).toEqual({ closed: ["P1"], shutdown: expect.any(String) });
    expect(ms(closed.shutdown)).toBeGreaterThan(ms(p.uploaded));
    await p.restart(OFF);
    refusedWith(await p.propose(), "unavailable", 503);
    await p.rollback(on);
    expect(p.until(0) < p.version.vars.HOSTED_AI_UNTIL).toBe(true);
    expect(await p.status()).toMatchObject({ on: false, window: { open: true }, shutdown: closed.shutdown, uploaded: on.vars.CF_VERSION_METADATA.timestamp });
    refusedWith(await p.propose(), "session-closed", 403);
    refusedWith(await p.propose(TWO), "no-session", 403);
    for (const who of [ONE, TWO, OPERATOR]) expect((await p.open(who)).json).toEqual({ refused: "shut-down" });
    expect((await p.models()).json).toMatchObject({ models: ["scripted"], hosted: { available: false } });
    expect(p.provider.calls).toHaveLength(1);
    // Turning it on again is a new version, and a session opened again by the operator; the closed one stays closed.
    await p.restart();
    expect(await p.status()).toMatchObject({ on: true, shutdown: closed.shutdown });
    refusedWith(await p.propose(), "session-closed", 403);
    await p.act("reconcile", { entries: p.log() });
    expect((await p.open()).status).toBe(200);
    expect((await p.propose()).status).toBe(200);
  });

  it("shutdown: it needs no other version: the one that is on is off from then", async () => {
    await start();
    await p.act("close");
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    refusedWith(await p.propose(), "no-session", 403);
    expect(await p.status()).toMatchObject({ on: false, window: { open: true } });
    expect(p.provider.calls).toHaveLength(0);
  });

  it("shutdown: it covers the version it is asked on, also where Cloudflare's clock runs ahead of the ledger's", async () => {
    await start();
    await p.restart(metadata(new Date(p.now() + 30_000).toISOString()));
    expect((await p.open()).status).toBe(200);
    await p.act("close");
    expect(await p.status()).toMatchObject({ on: false, shutdown: p.version.vars.CF_VERSION_METADATA.timestamp });
    expect((await p.open(TWO)).json).toEqual({ refused: "shut-down" });
    expect(p.provider.calls).toHaveLength(0);
  });

  it("shutdown: closing one session by its code shuts nothing else down", async () => {
    await start();
    await p.open();
    await p.open(TWO);
    expect((await p.act("close", { code: "P1" })).json).toEqual({ closed: ["P1"] });
    expect(await p.status()).toMatchObject({ on: true, shutdown: null });
    refusedWith(await p.propose(), "session-closed", 403);
    expect((await p.propose(TWO)).status).toBe(200);
  });

  it("shutdown: only a version uploaded after it counts; one uploaded at that very moment does not", async () => {
    await start();
    await p.act("close");
    const at = ms(await shut());
    await p.restart(metadata(new Date(at).toISOString()));
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    // The same moment to the microsecond is the same moment; a later one in the same form counts.
    await p.restart(metadata(new Date(at).toISOString().replace("Z", "999Z")));
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    await p.restart(metadata(new Date(at + 1).toISOString().replace("Z", "001Z")));
    expect((await p.open()).status).toBe(200);
    expect((await p.propose()).status).toBe(200);
  });

  it("shutdown: a version that cannot show when it was uploaded is off, before any shutdown too, and ends what is open", async () => {
    await start();
    const soon = (after) => new Date(p.now() + after).toISOString();
    const unreadable = {
      "no binding": { CF_VERSION_METADATA: undefined },
      "nothing in it": { CF_VERSION_METADATA: {} },
      text: { CF_VERSION_METADATA: soon(0) },
      "no time": metadata(null),
      empty: metadata(""),
      words: metadata("just now"),
      "a number": metadata(Date.now()),
      "a date alone": metadata(soon(0).slice(0, 10)),
      "no zone": metadata(soon(0).slice(0, -1)),
      "another zone": metadata(soon(0).replace("Z", "+00:00")),
      "no such day": metadata("2026-02-31T10:00:00.000Z"),
      "a time to come": metadata(soon(10 * 60_000)),
    };
    for (const [name, vars] of Object.entries(unreadable)) {
      await p.restart();
      expect((await p.open()).status, name).toBe(200);
      await p.restart(vars);
      expect([name, (await p.propose()).json.error]).toEqual([name, "unavailable"]);
      expect((await p.open(TWO)).json, name).toEqual({ refused: "unavailable" });
      expect(await p.status(), name).toMatchObject({ on: false, uploaded: null, sessions: expect.not.arrayContaining([expect.objectContaining({ state: "open" })]) });
    }
    expect(p.provider.calls).toHaveLength(0);
  }, 60_000);

  it("shutdown: the switch seen off while a session is open is one too, dated by when that version was uploaded", async () => {
    await start();
    const on = p.version;
    await p.open();
    await p.restart(OFF);
    const off = p.uploaded;
    refusedWith(await p.propose(), "unavailable", 503);
    expect(await shut()).toBe(off);
    await p.rollback(on);
    refusedWith(await p.propose(), "session-closed", 403);
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    // On again after it was turned off, though before the ledger had seen it off: that version counts.
    await p.restart(metadata(new Date(ms(off) + 1).toISOString()));
    refusedWith(await p.propose(), "session-closed", 403);
    expect((await p.open()).status).toBe(200);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("shutdown: with nobody asking, the ledger sees the switch off by itself, and the restored version stays off", async () => {
    const fast = [["ledger.mjs", "const LOOK_EVERY_MS = MINUTE;", "const LOOK_EVERY_MS = 300;"]];
    await start({ edits: fast });
    const on = p.version;
    await p.open();
    await p.restart(OFF, fast);
    const off = p.uploaded;
    await p.request("/", { as: ONE });
    await new Promise((r) => setTimeout(r, 2500));
    await p.rollback({ ...on, edits: [] });
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    expect(await shut()).toBe(off);
  });

  it("shutdown: an older version that was off ends what is open, and is not a shutdown of what was uploaded after it", async () => {
    await start({ vars: OFF });
    const older = p.version;
    await p.restart({});
    const on = p.version;
    await p.open();
    await p.rollback(older);
    refusedWith(await p.propose(), "unavailable", 503);
    await p.rollback(on);
    refusedWith(await p.propose(), "session-closed", 403);
    expect(await p.status()).toMatchObject({ on: true, shutdown: older.vars.CF_VERSION_METADATA.timestamp });
  });

  it("shutdown: the Worker and the ledger can run different versions for a while; either one's is enough to refuse", async () => {
    const worker = (says) => [["worker.mjs", "return { on: hostedWindow(env, now).open, uploaded: uploadedAt(env, now) };", `return ${says};`]];
    const early = (await start(), p.uploaded);
    await p.act("close");
    // The Worker is back at a version from before the shutdown; the ledger still runs one from after it.
    await p.restart();
    expect((await p.open()).status).toBe(200);
    await p.restart({}, worker(`{ on: true, uploaded: ${ms(early)} }`));
    refusedWith(await p.propose(), "session-closed", 403);
    // The Worker already runs a version that is off; the ledger does not yet.
    await p.restart();
    expect((await p.open()).status).toBe(200);
    const later = p.now() + 60;
    await p.restart({}, worker(`{ on: false, uploaded: ${later} }`));
    refusedWith(await p.propose(), "unavailable", 503);
    expect(ms(await shut())).toBe(later);
    // The Worker cannot say: off, and dated now.
    await p.restart(metadata(new Date(later + 1).toISOString()));
    expect((await p.open()).status).toBe(200);
    const before = p.now();
    await p.restart({}, worker("{ on: true, uploaded: undefined }"));
    refusedWith(await p.propose(), "unavailable", 503);
    expect(ms(await shut())).toBeGreaterThanOrEqual(before);
    expect(p.provider.calls).toHaveLength(0);
  });

  it("shutdown: a request still running on a version from before it reserves nothing, though it was let in", async () => {
    const early = (await start(), p.uploaded);
    await p.act("close");
    await p.restart();
    expect((await p.open()).status).toBe(200);
    // The version is asked for twice: when the request is let in, and when its call is to be reserved. Only the second is old.
    await p.restart({}, [["worker.mjs", "return { on: hostedWindow(env, now).open, uploaded: uploadedAt(env, now) };", `return { on: true, uploaded: (globalThis.asked = (globalThis.asked ?? 0) + 1) === 2 ? ${ms(early)} : uploadedAt(env, now) };`]]);
    refusedWith(await p.propose(), "session-closed", 403);
    expect(p.provider.calls).toHaveLength(0);
    expect((await p.status()).spent.pilot.totalUsd).toBe(0);
  });

  it("shutdown: no new call is reserved, and one already sent is still settled at its cost", async () => {
    await start();
    await p.open();
    let release;
    const gate = new Promise((r) => (release = r));
    // Only the call already sent waits; one that should never be made would be answered, and seen.
    p.provider.reply = async () => (p.provider.calls.length === 1 && (await gate), { result: answer() });
    const sent = p.propose();
    await expect.poll(() => p.provider.calls.length).toBe(1);
    await p.act("close");
    refusedWith(await p.propose(), "session-closed", 403);
    const { sessions } = await p.status();
    expect(sessions[0]).toMatchObject({ state: "closed", calls: 1 });
    expect(sessions[0].usd).toBeGreaterThan(0.04);
    release();
    expect((await sent).status).toBe(200);
    expect(p.provider.calls).toHaveLength(1);
    expect(await p.status()).toMatchObject({ on: false, paused: false, unclear: [], unchecked: 1 });
    expect((await p.status()).spent.pilot.totalUsd).toBeCloseTo(ANSWER_USD, 9);
    expect((await p.act("reconcile", { entries: p.log() })).json).toEqual({ matched: 1, resolved: 0, waiting: 0, findings: [], paused: false });
  });

  it("shutdown: the parse retry of a call already sent is a new one, and is refused; a failure keeps its reservation", async () => {
    for (const [reply, error, unclear] of [[{ result: answer({ content: [{ type: "text", text: "Here you are:" }] }) }, "session-closed", 0], [{ reject: { message: "connection reset" } }, "provider-unavailable", 1]]) {
      await start();
      await p.open();
      let release;
      const gate = new Promise((r) => (release = r));
      p.provider.reply = async () => (await gate, reply);
      const sent = p.propose();
      await expect.poll(() => p.provider.calls.length).toBe(1);
      await p.act("close");
      release();
      const res = await sent;
      expect([res.json.error, res.json.calls.length]).toEqual([error, 1]);
      expect(p.provider.calls).toHaveLength(1);
      const now = await p.status();
      expect(now.unclear).toHaveLength(unclear);
      if (unclear) expect(now.spent.pilot.totalUsd).toBeGreaterThan(0.04);
      else expect(now.spent.pilot.totalUsd).toBeCloseTo(ANSWER_USD, 9);
      await p.stop();
    }
    p = undefined;
  });

  it("shutdown: a version whose code would forget it, or move it back, is refused by the stored state itself", async () => {
    await start();
    await p.act("close");
    const at = await shut();
    for (const change of ["DELETE FROM facts WHERE name = 'shutdown'", "UPDATE facts SET value = '0' WHERE name = 'shutdown'", "UPDATE facts SET name = 'other' WHERE name = 'shutdown'", "INSERT OR REPLACE INTO facts VALUES ('shutdown', '0')"]) {
      await p.restart({}, [["ledger.mjs", "  tend(now, worker) {", `  tend(now, worker) {\n    this.sql.exec("${change}");`]]);
      expect((await p.open()).status, change).toBeGreaterThanOrEqual(500);
    }
    await p.restart();
    expect(await shut()).toBe(at);
  });

  it("shutdown: Cloudflare's own kind of version-metadata binding is read by the Worker and by the ledger", async () => {
    await start({ versionMetadata: "runtime" });
    const { on, uploaded, worker } = await p.status();
    expect([on, uploaded]).toEqual([true, expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)]);
    expect(worker).toEqual({ on: true, uploaded });
    expect((await p.open()).status).toBe(200);
    expect((await p.propose()).status).toBe(200);
    await p.act("close");
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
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
    await p.act("close", { code: "P1" });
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
    // Two people, so that neither reaches the stop rule's twenty requests.
    await p.open(TWO);
    const results = await Promise.all(Array.from({ length: 22 }, (_, i) => p.propose(i % 2 ? ONE : TWO)));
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

/**
 * The stop rule (REQUEST-COUNT.md; A6-DECISIONS.md, P-7 and P-8): when busy or refused answers reach 10% over at least
 * 20 requests in a session, generation pauses until the operator names the finding. The gateway's own busy answer
 * pauses everyone by itself, so these reach the threshold with the minute's limit, and the test's clock.
 */
describe("the stop rule: each session's requests are counted, and the pilot pauses itself", () => {
  const all = (n, send) => Promise.all(Array.from({ length: n }, send));
  /** So many requests, each answered with a proposal. */
  const made = async (n, who = ONE) => expect((await all(n, () => p.propose(who))).map((r) => r.status)).toEqual(Array(n).fill(200));
  /** So many refused, the minute's eighteen calls having been made. */
  const limited = async (n, who = ONE) => {
    for (const r of await all(n, () => p.propose(who))) refusedWith(r, "rate-limited", 429);
  };
  const nextMinute = () => p.advance(61_000);
  /** What `status` says of a session, the person's latest unless another is asked for: requests, busy or refused, whether the rule applies. */
  const count = async (code = "P1", nth = -1) => {
    const s = (await p.status()).sessions.filter((x) => x.code === code).at(nth);
    return [s.requests, s.refused, s.stopRule];
  };
  const both = async () => {
    await start();
    await p.open();
    await p.open(TWO);
  };
  /** Nineteen requests of the first person, `refused` of them by the minute's limit; then the next minute. */
  const nineteen = async (refused) => {
    await both();
    await made(refused - 1, TWO);
    await made(19 - refused);
    await limited(refused);
    expect(await count()).toEqual([19, refused, false]);
    await nextMinute();
  };
  const STOP = { paused: true, findings: ["stop-rule:P1"] };
  const GOES_ON = { paused: false, findings: [] };
  const accept = async (...names) => (await p.act("reconcile", { entries: p.log(), accept: names })).json;
  const PROSE = { result: answer({ content: [{ type: "text", text: "Here you are:" }] }) };
  /** The provider's next answers wait for this. */
  const gate = (reply = () => ({ result: answer() })) => {
    let release;
    const open = new Promise((r) => (release = r));
    p.provider.reply = async (...given) => (await open, reply(...given));
    return release;
  };

  it("stop rule: nineteen requests, five of them refused, do not pause", async () => {
    await both();
    await made(4, TWO);
    await made(14);
    await limited(5);
    expect(await count()).toEqual([19, 5, false]);
    expect(await p.status()).toMatchObject(GOES_ON);
    await nextMinute();
    expect((await p.propose(TWO)).status).toBe(200);
  });

  it("stop rule: the twentieth request, two refused in all, is answered, and then generation is paused for everyone", async () => {
    await nineteen(2);
    expect((await p.propose()).status).toBe(200);
    expect(await count()).toEqual([20, 2, true]);
    expect(await count("P2")).toEqual([1, 0, false]);
    expect(await p.status()).toMatchObject(STOP);
    const calls = p.provider.calls.length;
    for (const who of [ONE, TWO]) refusedWith(await p.propose(who), "paused", 503);
    expect((await p.models()).json.hosted).toMatchObject({ available: false, error: "paused" });
    expect(p.provider.calls).toHaveLength(calls);
  });

  it("stop rule: a refused request can be the one that pauses it", async () => {
    await both();
    await made(18);
    await limited(2);
    expect(await count()).toEqual([20, 2, true]);
    expect(await p.status()).toMatchObject(STOP);
  });

  it("stop rule: two refused in twenty-one are less than one in ten", async () => {
    await both();
    await made(18);
    await limited(1);
    await nextMinute();
    await made(1);
    expect(await count()).toEqual([20, 1, false]);
    await made(17, TWO);
    await limited(1);
    expect(await count()).toEqual([21, 2, false]);
    expect(await p.status()).toMatchObject(GOES_ON);
  });

  it("stop rule, at once: ten requests sent together are ten", async () => {
    await start();
    await p.open();
    const release = gate();
    const sent = all(10, () => p.propose());
    await expect.poll(() => p.provider.calls.length).toBe(10);
    release();
    expect((await sent).map((r) => r.status)).toEqual(Array(10).fill(200));
    expect(await count()).toEqual([10, 0, false]);
  });

  it("stop rule, at once: two requests, either of which would cross the threshold, make one finding", async () => {
    await nineteen(3);
    const before = p.provider.calls.length;
    const release = gate();
    const sent = all(2, () => p.propose());
    await expect.poll(() => p.provider.calls.length).toBe(before + 2);
    release();
    expect((await sent).map((r) => r.status)).toEqual([200, 200]);
    expect(await count()).toEqual([21, 3, true]);
    expect(await p.status()).toMatchObject(STOP);
  });

  it("stop rule, not counted: whoever has no open session, and a request that is malformed", async () => {
    await start();
    refusedWith(await p.propose(), "no-session", 403);
    await p.open();
    expect((await p.request("/api/propose", { method: "POST", body: REQUEST })).status).toBe(401);
    refusedWith(await p.propose(TWO), "no-session", 403);
    expect((await p.propose(ONE, REQUEST, { method: "PUT" })).status).toBe(405);
    const image = [{ role: "user", content: [{ type: "image", source: {} }] }];
    for (const [body, options] of [["not json"], [{}], [{ ...REQUEST, maxCalls: 3 }], [REQUEST, { headers: { "content-type": "text/plain" } }], [{ ...REQUEST, messages: [] }], [{ ...REQUEST, messages: image }]]) {
      expect((await p.propose(ONE, body, options)).status).toBeGreaterThanOrEqual(400);
    }
    // Loading the page asks what is there. It is no request.
    await p.models();
    expect(await count()).toEqual([0, 0, false]);
    await made(1);
    for (const [end, code] of [[() => p.act("close", { code: "P1" }), "session-closed"], [() => p.act("revoke", { code: "P1" }), "revoked"], [() => p.restart({ HOSTED_AI: "off" }), "unavailable"]]) {
      await end();
      expect((await p.propose()).json.error).toBe(code);
    }
    expect(await count()).toEqual([1, 0, false]);
    expect(await p.status()).toMatchObject(GOES_ON);
  });

  it.each([
    ["session-budget", { limitUsd: 0.046 }, []],
    ["participant-budget", {}, [["config.mjs", "participant: usd(8)", "participant: usd(0.046)"]]],
    ["day-budget", {}, [["config.mjs", "day: usd(8)", "day: usd(0.046)"]]],
    ["pilot-budget", {}, [["config.mjs", "total: usd(30)", "total: usd(0.046)"]]],
  ])("stop rule, not counted: a %s used up, which is a limit working", async (code, over, edits) => {
    await start({ edits });
    await p.open(ONE, over);
    await made(1);
    for (let i = 0; i < 3; i++) refusedWith(await p.propose(), code, 403);
    expect(await count()).toEqual([1, 0, false]);
    await p.stop();
    // Also where only the second call of a request no longer fits.
    await start({ edits: edits.map(([file, from, to]) => [file, from, to.replace("0.046", "0.0455")]) });
    await p.open(ONE, over.limitUsd ? { limitUsd: 0.0455 } : {});
    p.provider.reply = () => PROSE;
    const res = await p.propose();
    expect([res.json.error, res.json.calls.length]).toEqual([code, 1]);
    expect(await count()).toEqual([0, 0, false]);
  });

  it("stop rule: five presses while it is paused are one, and the next pause is another one", async () => {
    await both();
    for (const pause of [1, 2]) {
      p.provider.reply = () => ({ reject: { message: "connection reset" } });
      expect((await p.propose()).json.error).toBe("provider-unavailable");
      p.provider.reply = () => ({ result: answer() });
      for (let i = 0; i < 5; i++) refusedWith(await p.propose(), "paused", 503);
      // One that failed, and one refused, for each pause. The other person's first press is theirs; loading the page is none.
      expect(await count()).toEqual([2 * pause, pause, false]);
      await p.models(TWO);
      expect(await count("P2")).toEqual([pause - 1, pause - 1, false]);
      refusedWith(await p.propose(TWO), "paused", 503);
      expect(await count("P2")).toEqual([pause, pause, false]);
      expect((await accept()).paused).toBe(false);
    }
  });

  it("stop rule: a parse retry is inside its one request; a repair, and pressing again, are others", async () => {
    await start();
    await p.open();
    p.provider.reply = () => PROSE;
    const res = await p.propose();
    expect([res.status, res.json.calls.length]).toEqual([502, 2]);
    expect(await count()).toEqual([1, 0, false]);
    p.provider.reply = () => ({ result: answer() });
    const user = REQUEST.messages[0];
    expect((await p.propose(ONE, { ...REQUEST, messages: [user, { role: "assistant", content: "{}" }, user] })).status).toBe(200);
    await made(1);
    p.provider.reply = () => ({ result: answer({ stop_reason: "refusal", content: [] }) });
    expect((await p.propose()).json.error).toBe("declined");
    expect(await count()).toEqual([4, 0, false]);
  });

  it("stop rule: the gateway's busy answer counts as busy", async () => {
    await start();
    await p.open();
    p.provider.reply = () => ({ reject: { message: "Too Many Requests", status: 429 } });
    expect((await p.propose()).json.error).toBe("busy");
    expect(await count()).toEqual([1, 1, false]);
  });

  it("stop rule: only the operator resumes it, by its name; then the count starts again from zero", async () => {
    await nineteen(2);
    await made(1);
    expect((await p.act("reconcile", { entries: p.log(), accept: ["stop-rule:P1"] }, { as: ONE })).status).toBe(404);
    for (const names of [[], ["all"], ["stop-rule"], ["stop-rule:P2"], ["uncounted:P1"]]) {
      expect(await accept(...names)).toMatchObject(STOP);
      refusedWith(await p.propose(), "paused", 503);
    }
    expect(await accept("stop-rule:P1")).toMatchObject(GOES_ON);
    expect(await count()).toEqual([0, 0, false]);
    await nextMinute();
    await made(1);
    expect(await count()).toEqual([1, 0, false]);
    expect(await p.status()).toMatchObject(GOES_ON);
  });

  it("stop rule: closing does not clear it: no session opens until the operator has named it", async () => {
    await nineteen(2);
    await made(1);
    expect((await p.act("close", { code: "P1" })).json).toEqual({ closed: ["P1"] });
    expect((await p.open()).json).toEqual({ refused: "paused" });
    await p.act("close");
    await p.restart();
    await accept();
    for (const who of [ONE, TWO]) expect((await p.open(who)).json).toEqual({ refused: "paused" });
    expect(await accept("stop-rule:P1")).toMatchObject(GOES_ON);
    expect((await p.open()).status).toBe(200);
    expect(await count()).toEqual([0, 0, false]);
  });

  it("stop rule, kept: the counts and the finding survive a restart, a deployment and a rollback", async () => {
    await nineteen(2);
    const on = p.version;
    await p.restart({});
    expect(await count()).toEqual([19, 2, false]);
    await made(1);
    for (const next of [() => p.restart({}), () => p.restart({ HOSTED_AI: "off" }), () => p.rollback(on)]) {
      await next();
      expect(await count()).toEqual([20, 2, true]);
      expect(await p.status()).toMatchObject(STOP);
    }
  });

  it("stop rule, kept: a version without the count stays paused by the finding, and cannot clear it", async () => {
    await nineteen(2);
    await made(1);
    // As it was before the count: it counts nothing, and knows no such finding. (The very files of that version: REQUEST-COUNT.md.)
    const without = [
      ["ledger.mjs", "  count(now, session, answer, { atDoor = false } = {}) {", "  count(now, session, answer, { atDoor = false } = {}) {\n    return;"],
      ["ledger.mjs", "  acceptCounts(now, accept) {", "  acceptCounts(now, accept) {\n    return;"],
    ];
    await p.restart({}, without);
    refusedWith(await p.propose(), "paused", 503);
    expect(await accept("stop-rule:P1")).toMatchObject(STOP);
    refusedWith(await p.propose(), "paused", 503);
    await p.restart({}, []);
    expect(await accept("stop-rule:P1")).toMatchObject(GOES_ON);
    await nextMinute();
    await made(1);
  });

  it("stop rule: a request belongs to the session it arrived in, also when that one ends first and another is open", async () => {
    await start();
    await p.open();
    const release = gate();
    const sent = p.propose();
    await expect.poll(() => p.provider.calls.length).toBe(1);
    await p.act("close", { code: "P1" });
    release();
    expect((await sent).status).toBe(200);
    expect(await count()).toEqual([1, 0, false]);
    // The ledger hears of the answer only after the person's next session has opened.
    await accept();
    await p.restart({}, [["worker.mjs", "async function tell(env, counted) {", "async function tell(env, counted) {\n  await new Promise((r) => setTimeout(r, 1500));"]]);
    expect((await p.open()).status).toBe(200);
    const late = p.propose();
    await expect.poll(async () => (await p.status()).sessions.at(-1).calls).toBe(1);
    await expect.poll(async () => (await p.act("close", { code: "P1" }), await accept(), (await p.open()).status)).toBe(200);
    expect((await late).status).toBe(200);
    expect([await count("P1", 0), await count("P1", 1), await count("P1", 2)]).toEqual([[1, 0, false], [1, 0, false], [0, 0, false]]);
  });

  it("stop rule: requests under way at the pause finish, at their cost, and are counted; their second call is refused", async () => {
    await nineteen(2);
    const before = p.provider.calls.length;
    const releases = [];
    const replies = [{ result: answer() }, PROSE, PROSE, { result: answer() }];
    // A call that should never be made would be answered, and seen.
    p.provider.reply = (_call, n) => (n > before + 4 ? { result: answer() } : new Promise((r) => (releases[n - before - 1] = () => r(replies[n - before - 1]))));
    const sent = [];
    for (let i = 0; i < 4; i++) {
      sent.push(p.propose());
      await expect.poll(() => releases.length).toBe(i + 1);
    }
    releases[0]();
    expect((await sent[0]).status).toBe(200);
    expect(await p.status()).toMatchObject(STOP);
    for (const i of [1, 2]) {
      releases[i]();
      const res = await sent[i];
      expect([res.status, res.json.error, res.json.calls.length]).toEqual([503, "paused", 1]);
    }
    releases[3]();
    expect((await sent[3]).status).toBe(200);
    // Each is a request. The first answered "paused" is this pause, counted: the next one and a press now add no refusal.
    expect(await count()).toEqual([23, 3, true]);
    refusedWith(await p.propose(), "paused", 503);
    expect(await count()).toEqual([23, 3, true]);
    const { unclear, spent } = await p.status();
    expect([unclear, p.provider.calls.length]).toEqual([[], before + 4]);
    expect(spent.pilot.totalUsd).toBeCloseTo((before + 4) * ANSWER_USD, 9);
  });

  it("stop rule: a benchmark session is counted and shown, and never paused by it", async () => {
    await start();
    await p.open(OPERATOR, { purpose: "benchmark-a" });
    await made(18, OPERATOR);
    await limited(5, OPERATOR);
    expect(await count("A1")).toEqual([23, 5, true]);
    expect(await p.status()).toMatchObject(GOES_ON);
    await nextMinute();
    await made(1, OPERATOR);
    expect(await count("A1")).toEqual([24, 5, true]);
  });

  it("stop rule: what the person reads is true of every pause", async () => {
    const { refusal } = await pure();
    expect(refusal("paused").message).toBe("Hosted AI is paused while earlier requests are checked. Tell your facilitator. Examples and local models still work.");
  });

  // --- A count that is lost changes no answer, and lets nothing more through unseen ---
  const same = ({ status, json, text }) => [status, json ? { ...json, calls: json.calls.map(({ durationMs: _d, ...call }) => call) } : text];
  const LOST = { paused: true, findings: ["uncounted:P1"] };
  /** A request's own time: two calls and the grace. */
  const ITS_TIME = 121_000;

  it("count lost: a count that cannot be written changes no answer, and the next request is refused", async () => {
    await start();
    await p.open();
    const expected = same(await p.propose());
    await p.restart({}, [["ledger.mjs", "INSERT OR REPLACE INTO counts ", "INSERT OR REPLACE INTO no_such_table "]]);
    expect(same(await p.propose())).toEqual(expected);
    const calls = p.provider.calls.length;
    // Generation asked for after the failed write: refused, for everyone, and the operator is shown why.
    refusedWith(await p.propose(), "paused", 503);
    expect(await p.status()).toMatchObject(LOST);
    expect((await p.open(TWO)).json).toEqual({ refused: "paused" });
    expect(p.provider.calls).toHaveLength(calls);
    // A version that cannot write the count cannot be resumed, even by name.
    expect((await p.act("reconcile", { entries: p.log(), accept: ["uncounted:P1"] })).status).toBeGreaterThanOrEqual(500);
    refusedWith(await p.propose(), "paused", 503);
    // It outlasts the version that failed, and only its name clears it. What is not known counts as busy or refused.
    await p.restart({}, []);
    refusedWith(await p.propose(), "paused", 503);
    expect(await accept("stop-rule:P1")).toMatchObject(LOST);
    expect(await count()).toEqual([2, 1, false]);
    expect(await accept("uncounted:P1")).toMatchObject(GOES_ON);
    expect(await count()).toEqual([3, 2, false]);
    await made(1);
    await p.advance(ITS_TIME);
    expect(await p.status()).toMatchObject(GOES_ON);
  });

  it("count lost: a refusal whose count cannot be written is the same refusal", async () => {
    await both();
    await made(18, TWO);
    await p.restart({}, [["ledger.mjs", "INSERT OR REPLACE INTO counts ", "INSERT OR REPLACE INTO no_such_table "]]);
    refusedWith(await p.propose(), "rate-limited", 429);
    refusedWith(await p.propose(TWO), "paused", 503);
    expect(await p.status()).toMatchObject({ paused: true, findings: ["uncounted:P1", "uncounted:P2"] });
  });

  it("count lost: one that does not reach the ledger changes no answer, and that Worker lets nothing more through", async () => {
    await start();
    await p.open();
    const expected = same(await p.propose());
    await p.restart({}, [["worker.mjs", "await ledgerOf(env).answered(counted);", 'throw new Error("the ledger was not reached");']]);
    expect(same(await p.propose())).toEqual(expected);
    const calls = p.provider.calls.length;
    for (let i = 0; i < 2; i++) refusedWith(await p.propose(), "paused", 503);
    expect(p.provider.calls).toHaveLength(calls);
    // Another instance cannot know before the request's own time has passed. Then the ledger says so by itself.
    await p.restart({}, []);
    await made(1);
    expect(await p.status()).toMatchObject(GOES_ON);
    await p.advance(ITS_TIME);
    refusedWith(await p.propose(), "paused", 503);
    expect(await p.status()).toMatchObject(LOST);
    expect(await accept("uncounted:P1")).toMatchObject(GOES_ON);
    // Two made, this refusal, and the one that was lost.
    expect(await count()).toEqual([4, 2, false]);
  });

  it("count lost: with nobody asking, the ledger finds it by itself", async () => {
    const fast = [["ledger.mjs", "const LOOK_EVERY_MS = MINUTE;", "const LOOK_EVERY_MS = 300;"]];
    await start({ edits: [...fast, ["worker.mjs", "await ledgerOf(env).answered(counted);", 'throw new Error("the ledger was not reached");']] });
    await p.open();
    await made(1);
    await p.restart({}, fast);
    await p.advance(ITS_TIME);
    await p.request("/", { as: ONE });
    await new Promise((r) => setTimeout(r, 2500));
    // Cleared by nobody, and found before the clock went back: only the ledger's own look can have written it.
    await p.advance(-ITS_TIME);
    expect(await p.status()).toMatchObject(LOST);
  });

  it("count lost: a Worker that died with its request leaves its call unclear and the request uncounted; one reconciliation settles both", async () => {
    await start();
    await p.open();
    p.provider.reply = () => new Promise(() => {});
    p.propose().catch(() => {});
    await expect.poll(() => p.provider.calls.length).toBe(1);
    await p.restart({});
    p.provider.reply = () => ({ result: answer() });
    await p.advance(ITS_TIME);
    expect(await p.status()).toMatchObject({ ...LOST, unclear: [{ state: "reserved" }] });
    expect(await accept("uncounted:P1")).toEqual({ matched: 0, resolved: 1, waiting: 0, ...GOES_ON });
    expect(await count()).toEqual([1, 1, false]);
    await made(1);
  });

  it("count lost: one that the ledger wrote, though the Worker never heard so, is counted once", async () => {
    await start({ edits: [["worker.mjs", "await ledgerOf(env).answered(counted);", 'await ledgerOf(env).answered(counted);\n    if ((globalThis.told = (globalThis.told ?? 0) + 1) === 1) throw new Error("the reply was lost");']] });
    await p.open();
    await made(1);
    await made(1);
    expect(await count()).toEqual([2, 0, false]);
    await p.advance(ITS_TIME);
    expect(await p.status()).toMatchObject(GOES_ON);
  });

  it("count lost: a request that cannot be written down first is not sent at all", async () => {
    await start({ edits: [["ledger.mjs", "INSERT INTO unanswered ", "INSERT INTO no_such_table "]] });
    await p.open();
    refusedWith(await p.propose(), "paused", 503);
    expect(p.provider.calls).toHaveLength(0);
    expect(await p.status()).toMatchObject({ ...LOST, unclear: [], unchecked: 0 });
    await p.restart({}, []);
    expect(await accept("uncounted:P1")).toMatchObject(GOES_ON);
    await made(1);
    expect(await count()).toEqual([1, 0, false]);
  });

  it("count lost: what was lost can reach the threshold, and that is another finding", async () => {
    await nineteen(2);
    await p.restart({}, [["ledger.mjs", "INSERT OR REPLACE INTO counts ", "INSERT OR REPLACE INTO no_such_table "]]);
    await made(1);
    await p.restart({}, []);
    // Named in advance, a finding that does not stand yet is not cleared by that.
    expect(await accept("uncounted:P1", "stop-rule:P1")).toMatchObject(STOP);
    expect(await count()).toEqual([20, 3, true]);
    expect(await accept("stop-rule:P1")).toMatchObject(GOES_ON);
  });

  it("count lost: a ledger that cannot keep its counts lets nothing through, and still records a shutdown", async () => {
    const broken = [["ledger.mjs", '"UPDATE counts SET paused = 0 ', '"UPDATE no_such_table SET paused = 0 ']];
    await start();
    const on = p.version;
    await p.open();
    await made(1);
    await p.restart({}, broken);
    refusedWith(await p.propose(), "paused", 503);
    expect(await p.status()).toMatchObject({ paused: true });
    // What is settled about money is kept: the count comes after it, and undoes none of it.
    expect((await p.act("reconcile", { entries: p.log() })).json).toMatchObject({ matched: 1, paused: true });
    // The switch seen off with a session open is a shutdown, whatever becomes of the counts.
    await p.restart({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" }, broken);
    refusedWith(await p.propose(), "unavailable", 503);
    await p.rollback(on);
    refusedWith(await p.propose(), "session-closed", 403);
    expect((await p.open()).json).toEqual({ refused: "shut-down" });
    expect(p.provider.calls).toHaveLength(1);
  });

  it("count lost: in a benchmark session it is shown, and pauses nothing", async () => {
    await start({ edits: [["ledger.mjs", "INSERT OR REPLACE INTO counts ", "INSERT OR REPLACE INTO no_such_table "]] });
    await p.open(OPERATOR, { purpose: "benchmark-a" });
    await made(1, OPERATOR);
    await p.restart({}, []);
    await made(1, OPERATOR);
    const { sessions, ...now } = await p.status();
    expect(now).toMatchObject(GOES_ON);
    expect(sessions[0]).toMatchObject({ requests: 1, refused: 0, uncounted: 1 });
  });
});

describe("reconciliation: the ledger against the gateway's own accounting", () => {
  const LATER = 6 * 60_000;
  it("reconciliation: calls that agree are matched, and until then no new session opens", async () => {
    await start();
    await p.open();
    await p.propose();
    await p.act("close", { code: "P1" });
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
    // Of the requests themselves: one row for each session, of its counts. What was written down while they were answered is gone.
    for (const who of [ONE, TWO]) await p.propose(who, { ...REQUEST, system: "MARK-SYSTEM", messages: [{ role: "user", content: "MARK-PROMPT" }] });
    const rows = tables();
    expect(rows.counts).toEqual([{ session: 1, requests: 2, refused: 0, paused: 0, met: 0 }]);
    expect(rows.unanswered).toEqual([]);
    for (const mark of [ONE, TWO, "example.test", "MARK-"]) expect(JSON.stringify(rows), mark).not.toContain(mark);
  });

  it("H-5: the page is told what this person can use, and why not", async () => {
    await start();
    expect((await p.models()).json).toMatchObject({ models: ["scripted"], hosted: { available: false, error: "no-session" } });
    await p.open();
    expect((await p.models()).json).toMatchObject({ models: ["scripted", "hosted-ai"], hosted: { available: true, model: "anthropic/claude-haiku-4.5", label: "Claude Haiku 4.5", until: expect.any(Number) } });
    expect(p.provider.calls).toHaveLength(0);
  });
});
