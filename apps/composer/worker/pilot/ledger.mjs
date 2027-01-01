/**
 * The pilot's ledger: whose session is open, and what every provider call may cost and did cost (H-4).
 *
 * One Durable Object, outside every Worker version, so a deploy, a preview upload or a rollback changes none of it.
 * Each decision is one synchronous transaction: concurrent requests are taken one after another, and a call is made
 * only after its whole worst case has been written down.
 *
 *   a session   open -> closed | expired        and never back (a trigger in the database refuses it)
 *   a shutdown  recorded by close(), or when the switch is seen off with a session open: no version uploaded up to then
 *               can be on again, and the time recorded never moves back (the same)
 *   a call      reserved -> settled             the provider's report proves its cost
 *                        -> held                it does not: the reservation stands and all generation stops
 *               held, or reserved past its time -> resolved, only by reconcile()
 *   a request   asked -> answered               counted to its session, which the stop rule then judges (count)
 *                     -> uncounted              its count was lost, or its time has passed: all generation stops
 *
 * What the stop rule or a lost count finds is a finding like any other: only reconcile() clears it, by its name.
 * It stores no address, no request and no answer. A person is a salted digest and the code the operator gave them.
 */
import { DurableObject } from "cloudflare:workers";
import { CALLS_PER_MINUTE, DAY_MS, MAX_WINDOW_MS, MODELS, PURPOSES, STOP_RULE, hostedTarget, hostedWindow, modelFor, purposeFor, uploadedAt } from "./config.mjs";
import { billed, boundNanos, loggedNanos, priceNanos } from "./cost.mjs";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS facts (name TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS people (person TEXT PRIMARY KEY, code TEXT UNIQUE, operator INTEGER NOT NULL, revoked_at INTEGER);
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, person TEXT NOT NULL, purpose TEXT NOT NULL, model TEXT NOT NULL, limit_nanos INTEGER NOT NULL,
  opened_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, state TEXT NOT NULL, ended_at INTEGER, ended_by TEXT);
CREATE TABLE IF NOT EXISTS calls (
  id TEXT PRIMARY KEY, session INTEGER, person TEXT, purpose TEXT NOT NULL, model TEXT, day TEXT NOT NULL, state TEXT NOT NULL, why TEXT,
  input_bound INTEGER, reserved_nanos INTEGER NOT NULL, nanos INTEGER NOT NULL, input_tokens INTEGER, output_tokens INTEGER, served TEXT,
  reserved_at INTEGER NOT NULL, lapses_at INTEGER, done_at INTEGER, checked_at INTEGER, log TEXT);
CREATE TABLE IF NOT EXISTS findings (key TEXT PRIMARY KEY, nanos INTEGER, log TEXT, day TEXT, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS counts (session INTEGER PRIMARY KEY, requests INTEGER NOT NULL, refused INTEGER NOT NULL, paused INTEGER NOT NULL, met INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS unanswered (id INTEGER PRIMARY KEY AUTOINCREMENT, session INTEGER NOT NULL, due INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS acts (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, act TEXT NOT NULL, detail TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS session_ended_is_final BEFORE UPDATE ON sessions WHEN OLD.state <> 'open' BEGIN SELECT RAISE(ABORT, 'an ended session stays ended'); END;
CREATE TRIGGER IF NOT EXISTS session_is_kept BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'sessions are kept'); END;
CREATE TRIGGER IF NOT EXISTS session_is_not_replaced BEFORE INSERT ON sessions WHEN EXISTS (SELECT 1 FROM sessions WHERE id = NEW.id) BEGIN SELECT RAISE(ABORT, 'an ended session stays ended'); END;
CREATE TRIGGER IF NOT EXISTS session_never_grows BEFORE UPDATE ON sessions WHEN NEW.expires_at > OLD.expires_at OR NEW.limit_nanos > OLD.limit_nanos BEGIN SELECT RAISE(ABORT, 'a session never grows'); END;
CREATE TRIGGER IF NOT EXISTS revoked_is_final BEFORE UPDATE ON people WHEN OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS NULL BEGIN SELECT RAISE(ABORT, 'a revoked person stays revoked'); END;
CREATE TRIGGER IF NOT EXISTS person_is_not_replaced BEFORE INSERT ON people WHEN EXISTS (SELECT 1 FROM people WHERE person = NEW.person OR code = NEW.code) BEGIN SELECT RAISE(ABORT, 'a revoked person stays revoked'); END;
CREATE TRIGGER IF NOT EXISTS person_is_kept BEFORE DELETE ON people BEGIN SELECT RAISE(ABORT, 'people are kept'); END;
CREATE TRIGGER IF NOT EXISTS shutdown_is_not_replaced BEFORE INSERT ON facts WHEN NEW.name = 'shutdown' AND EXISTS (SELECT 1 FROM facts WHERE name = 'shutdown' AND CAST(value AS INTEGER) > CAST(NEW.value AS INTEGER)) BEGIN SELECT RAISE(ABORT, 'a shutdown never moves back'); END;
CREATE TRIGGER IF NOT EXISTS shutdown_never_moves_back BEFORE UPDATE ON facts WHEN OLD.name = 'shutdown' AND (NEW.name <> 'shutdown' OR CAST(NEW.value AS INTEGER) < CAST(OLD.value AS INTEGER)) BEGIN SELECT RAISE(ABORT, 'a shutdown never moves back'); END;
CREATE TRIGGER IF NOT EXISTS shutdown_is_kept BEFORE DELETE ON facts WHEN OLD.name = 'shutdown' BEGIN SELECT RAISE(ABORT, 'a shutdown is kept'); END;
CREATE TRIGGER IF NOT EXISTS call_is_not_replaced BEFORE INSERT ON calls WHEN EXISTS (SELECT 1 FROM calls WHERE id = NEW.id) BEGIN SELECT RAISE(ABORT, 'calls are kept'); END;
CREATE TRIGGER IF NOT EXISTS call_is_kept BEFORE DELETE ON calls BEGIN SELECT RAISE(ABORT, 'calls are kept'); END;
`;

const CODE = /^[A-Z][0-9]{1,2}$/;
const MINUTE = 60_000;
/** How often the ledger looks at its switch and its clock while a session is open. */
const LOOK_EVERY_MS = MINUTE;
/** After a call's own time limit: room for the Worker to write its outcome before the call counts as lost. */
const LAPSE_GRACE_MS = 30_000;
/** How long the gateway may take to list a call before its absence means something. */
const LOG_DELAY_MS = 5 * MINUTE;
/** Rounding between the gateway's list price and whole nanodollars with the credit fee: a thousandth of a cent. */
const TOLERANCE_NANOS = 10_000;
/** What a logged call without a readable cost counts for: the dearest call any listed model can make. */
const DEAREST_NANOS = Math.max(...Object.keys(MODELS).map((id) => boundNanos(id, MODELS[id].contextTokens)));
/** Holds that are not merely unclear: something happened that the pilot's terms exclude. Clearing one is an explicit act. */
const BREACHES = ["other-model", "over-bound", "other-billing"];
const HOLDS = ["provider-error", "timeout", "usage-missing", "model-not-named", ...BREACHES];
/** The calls one request can make: callModel's own, and its one retry. */
const CALLS_PER_REQUEST = 2;
/** The answers the stop rule counts as busy or refused. What is not known is taken for one, as an unclear call is for its whole cost. */
const REFUSED = ["busy", "rate-limited", "paused", "uncounted"];
/** The answers it does not count at all: a malformed request, and a budget used up, which is a limit working (P-8). */
const NOT_COUNTED = ["invalid-request", "session-budget", "participant-budget", "day-budget", "pilot-budget"];

const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);

export class PilotLedger extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(SCHEMA);
    if (!this.fact("salt")) this.setFact("salt", Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join(""));
  }

  // --- Small readers and writers ---
  all(query, ...values) {
    return this.sql.exec(query, ...values).toArray();
  }
  one(query, ...values) {
    return this.all(query, ...values)[0];
  }
  fact(name) {
    return this.one("SELECT value FROM facts WHERE name = ?", name)?.value;
  }
  setFact(name, value) {
    this.sql.exec("INSERT INTO facts (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", name, value);
  }
  note(now, act, detail = {}) {
    this.sql.exec("INSERT INTO acts (at, act, detail) VALUES (?, ?, ?)", now, act, JSON.stringify(detail));
  }
  atomically(decide) {
    return this.ctx.storage.transactionSync(() => decide(Date.now()));
  }

  async digest(address) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${this.fact("salt")}\n${address}`));
    return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  // --- What is true now ---
  endOpen(now, by, where = "1 = 1", ...values) {
    this.sql.exec(`UPDATE sessions SET state = 'closed', ended_at = ?, ended_by = ? WHERE state = 'open' AND ${where}`, now, by, ...values);
  }

  /** When hosted AI was last shut down; 0 before it ever was. */
  shutdown() {
    return Number(this.fact("shutdown") ?? 0);
  }

  /** Shuts hosted AI down for every version uploaded up to `at`, for good. A later shutdown on record stands. */
  shutDown(at) {
    if (at > this.shutdown()) this.setFact("shutdown", String(at));
  }

  /**
   * Brings the sessions up to date: past their time, or without a version that counts, they end, and stay ended.
   *
   * A version counts when its switch is on and it was uploaded after the last shutdown. During a deployment the Worker
   * and this ledger can run different ones (`worker` is the Worker's, where a request brought it), and both must count.
   * One that is off, or cannot show when it was uploaded, seen while a session is open, is itself a shutdown: dated by
   * its upload, because a version turned on after it, before anyone looked, was meant to be on.
   */
  tend(now, worker) {
    this.sql.exec("UPDATE sessions SET state = 'expired', ended_at = ?, ended_by = 'time' WHERE state = 'open' AND expires_at <= ?", now, now);
    const own = { on: hostedWindow(this.env, now).open && hostedTarget(this.env) !== undefined, uploaded: uploadedAt(this.env, now) };
    const versions = worker ? [own, worker] : [own];
    const off = versions.filter((v) => !v.on || v.uploaded === undefined);
    if (off.length > 0 && this.one("SELECT 1 AS yes FROM sessions WHERE state = 'open' LIMIT 1")) this.shutDown(Math.max(...off.map((v) => v.uploaded ?? now)));
    const counts = off.length === 0 && versions.every((v) => v.uploaded > this.shutdown());
    if (!counts) this.endOpen(now, "switch-off");
    this.tendCounts(now);
    return { on: off.length === 0, counts, uploaded: own.uploaded };
  }

  /** Whether the pilot is over: ended by the operator, or past its days from the first participant's session. */
  over(now, purpose) {
    if (this.fact("ended")) return true;
    const days = purpose && purposeFor(purpose).days;
    const first = days && this.one("SELECT MIN(s.opened_at) AS at FROM sessions s JOIN people p ON p.person = s.person WHERE s.purpose = ? AND p.operator = 0", purpose).at;
    return Boolean(first) && now >= first + days * DAY_MS;
  }

  /** Whether a call's cost is unknown or disagrees with the gateway's, or the stop rule or a lost count was found: nothing more is spent until it is settled. */
  stopped(now) {
    return this.uncountable || this.one("SELECT 1 AS yes FROM findings LIMIT 1") !== undefined || this.one("SELECT 1 AS yes FROM calls WHERE state = 'held' OR (state = 'reserved' AND lapses_at <= ?) LIMIT 1", now) !== undefined;
  }

  standing(person, now, version) {
    // On, but shut down: no session is open now, and what follows says why this person has none.
    if (!this.tend(now, version).on) return { refused: "unavailable" };
    if (this.over(now)) return { refused: "pilot-ended" };
    if (this.one("SELECT revoked_at FROM people WHERE person = ?", person)?.revoked_at) return { refused: "revoked" };
    const session = this.one("SELECT * FROM sessions WHERE person = ? ORDER BY id DESC LIMIT 1", person);
    if (!session) return { refused: "no-session" };
    if (this.over(now, session.purpose)) return { refused: "pilot-ended" };
    if (session.state !== "open") return { refused: session.state === "expired" ? "session-expired" : "session-closed" };
    if (session.model !== hostedTarget(this.env).model) return { refused: "unavailable" };
    if (this.stopped(now)) return { refused: "paused", session };
    return { session };
  }

  // --- The stop rule: how each session's requests were answered ---
  /** A finding about one session, by its person's code. One that stands is not found twice. */
  find(now, finding, session) {
    const { code } = this.one("SELECT p.code FROM sessions s JOIN people p ON p.person = s.person WHERE s.id = ?", session);
    this.sql.exec("INSERT INTO findings (key, at) VALUES (?, ?) ON CONFLICT (key) DO NOTHING", `${finding}:${code}`, now);
  }

  /**
   * Counts one answer, and judges the rule by it. A pause counts once for each session: whoever presses again meets the
   * same one (`atDoor`), and is no new request. One that was already under way is a request all the same.
   *
   * The rule pauses pilot sessions alone. A benchmark is counted and shown: a pause halfway would leave a paid stage incomplete.
   */
  count(now, session, answer, { atDoor = false } = {}) {
    const had = this.one("SELECT * FROM counts WHERE session = ?", session) ?? { requests: 0, refused: 0, paused: 0, met: 0 };
    const again = answer === "paused" && had.paused === 1;
    if (NOT_COUNTED.includes(answer) || (again && atDoor)) return;
    const requests = had.requests + 1;
    const refused = had.refused + (REFUSED.includes(answer) && !again ? 1 : 0);
    const met = requests >= STOP_RULE.requests && refused * STOP_RULE.oneIn >= requests;
    this.sql.exec("INSERT OR REPLACE INTO counts (session, requests, refused, paused, met) VALUES (?, ?, ?, ?, ?)", session, requests, refused, answer === "paused" ? 1 : had.paused, met ? 1 : had.met);
    if (met && this.one("SELECT purpose FROM sessions WHERE id = ?", session).purpose === "pilot") this.find(now, "stop-rule", session);
  }

  /**
   * What the counts need to know of the time. A request never counted stops generation: its count was lost, or its
   * Worker died. A benchmark's is only shown. And once generation goes on, the next pause is another one.
   *
   * It runs beside what ends sessions and records a shutdown, so a failure here undoes none of that. It stops generation.
   */
  tendCounts(now) {
    this.uncountable = false;
    try {
      for (const { session } of this.all("SELECT DISTINCT u.session FROM unanswered u JOIN sessions s ON s.id = u.session WHERE u.due <= ? AND s.purpose = 'pilot'", now)) this.find(now, "uncounted", session);
      if (!this.stopped(now)) this.sql.exec("UPDATE counts SET paused = 0 WHERE paused = 1");
    } catch {
      this.uncountable = true;
    }
  }

  /** Writes what the count needs. Where that fails, the finding says so, and nothing more is generated. */
  record(session, write) {
    try {
      return this.atomically(write);
    } catch {
      this.atomically((now) => this.find(now, "uncounted", session));
    }
  }

  /** Clears the findings of the counts that are named, of those that stand now. */
  acceptCounts(now, accept) {
    const named = this.all("SELECT key FROM findings").filter(({ key }) => accept.includes(key)).map(({ key }) => key.split(":"));
    const OF = "JOIN sessions s ON s.id = x.session JOIN people p ON p.person = s.person WHERE s.purpose = 'pilot' AND p.code = ?";
    const clear = (finding, accepted) => {
      for (const [, code] of named.filter(([name]) => name === finding)) {
        this.sql.exec("DELETE FROM findings WHERE key = ?", `${finding}:${code}`);
        this.note(now, "accept", { finding, code, ...accepted(code) });
      }
    };
    // Each that was lost is counted at the worst it can have been. That can itself reach the threshold.
    clear("uncounted", (code) => {
      const lost = this.all(`SELECT x.* FROM unanswered x ${OF} AND x.due <= ?`, code, now);
      for (const { id, session } of lost) {
        this.sql.exec("DELETE FROM unanswered WHERE id = ?", id);
        this.count(now, session, "uncounted");
      }
      return { lost: lost.length };
    });
    // The count starts again from zero. What it had come to stays in the operator's acts.
    clear("stop-rule", (code) => {
      const over = this.all(`SELECT x.session, x.requests, x.refused FROM counts x ${OF} AND x.met = 1`, code);
      for (const { session } of over) this.sql.exec("DELETE FROM counts WHERE session = ?", session);
      return { counts: over };
    });
  }

  // --- For a participant's request ---
  /** Whether this person may generate now, and until when; decides nothing about money. `asking`: for a request, which is counted. */
  async may({ who, version, asking }) {
    const person = await this.digest(who);
    const { refused, session } = this.atomically((now) => this.standing(person, now, version));
    if (refused === "paused" && asking) this.record(session.id, (now) => this.count(now, session.id, "paused", { atDoor: true }));
    return refused ? { refused } : { model: session.model, until: session.expires_at, session: session.id };
  }

  /**
   * Writes a request down before anything is sent for it, so that one whose count is lost is known. It belongs to the
   * session it arrived in. Without an id it was not written down, and must not go on.
   */
  async asked({ session }) {
    const id = this.record(session, (now) => {
      const { model } = this.one("SELECT model FROM sessions WHERE id = ?", session);
      return this.one("INSERT INTO unanswered (session, due) VALUES (?, ?) RETURNING id", session, now + CALLS_PER_REQUEST * modelFor(model).timeoutMs + LAPSE_GRACE_MS).id;
    });
    return { id };
  }

  /** Counts a request once it has its answer, and once only, however often the Worker says so. */
  async answered({ id, answer }) {
    try {
      this.atomically((now) => {
        const asked = this.one("DELETE FROM unanswered WHERE id = ? RETURNING session", id);
        if (asked) this.count(now, asked.session, answer);
      });
    } catch {
      // Nothing of it was written: it is uncounted from now on, and not only when its time has passed.
      this.atomically((now) => {
        this.sql.exec("UPDATE unanswered SET due = ? WHERE id = ?", now, id);
        this.tendCounts(now);
      });
    }
  }

  /** Reserves the most one call can cost, or says which rule refuses it. Nothing is sent before this returns an id. */
  async reserve({ who, version, model, bound }) {
    const person = await this.digest(who);
    return this.atomically((now) => {
      const { refused, session } = this.standing(person, now, version);
      if (refused) return { refused };
      if (model !== session.model || !Number.isSafeInteger(bound) || bound < 1) return { refused: "unavailable" };
      if (this.one("SELECT COUNT(*) AS n FROM calls WHERE session IS NOT NULL AND reserved_at > ?", now - MINUTE).n >= CALLS_PER_MINUTE) return { refused: "rate-limited" };
      const cost = boundNanos(model, bound);
      const day = utcDay(now);
      const limits = purposeFor(session.purpose);
      const spent = (where, ...values) => this.one(`SELECT COALESCE(SUM(nanos), 0) AS n FROM calls WHERE ${where}`, ...values).n;
      const past = [
        ["session-budget", spent("session = ?", session.id), session.limit_nanos],
        ["session-budget", spent("person = ? AND purpose = ? AND day = ?", person, session.purpose, day), limits.session],
        ["participant-budget", spent("person = ? AND purpose = ?", person, session.purpose), limits.participant],
        ["day-budget", spent("purpose IN (?, '*') AND day = ?", session.purpose, day), limits.day],
        ["pilot-budget", spent("purpose IN (?, '*')", session.purpose), limits.total],
      ].find(([, sum, limit]) => sum + cost > limit);
      if (past) return { refused: past[0] };
      const id = crypto.randomUUID();
      this.sql.exec(
        "INSERT INTO calls (id, session, person, purpose, model, day, state, input_bound, reserved_nanos, nanos, reserved_at, lapses_at) VALUES (?, ?, ?, ?, ?, ?, 'reserved', ?, ?, ?, ?, ?)",
        id, session.id, person, session.purpose, model, day, bound, cost, cost, now, now + modelFor(model).timeoutMs + LAPSE_GRACE_MS,
      );
      return { id };
    });
  }

  /** The provider answered. Its report settles the call, or holds it when it does not prove the cost. */
  async settle({ id, report }) {
    return this.atomically((now) => {
      const call = this.one("SELECT * FROM calls WHERE id = ? AND state = 'reserved'", id);
      if (!call) return { settled: false };
      const { hold, served, inputTokens, outputTokens } = billed(call.model, call.input_bound, report);
      if (hold) {
        // Past its bound, the provider's own report is the least it cost.
        const nanos = hold === "over-bound" ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(call.nanos, priceNanos(call.model, inputTokens, outputTokens))) : call.nanos;
        this.sql.exec("UPDATE calls SET state = 'held', why = ?, nanos = ?, served = ?, done_at = ? WHERE id = ?", hold, nanos, typeof served === "string" ? served.slice(0, 100) : null, now, id);
        return { settled: false };
      }
      this.sql.exec(
        "UPDATE calls SET state = 'settled', nanos = ?, input_tokens = ?, output_tokens = ?, served = ?, done_at = ? WHERE id = ?",
        priceNanos(call.model, inputTokens, outputTokens), inputTokens, outputTokens, served, now, id,
      );
      return { settled: true };
    });
  }

  /** The call failed, or was given up on. What it cost is not known, so all of it stays counted. */
  async hold({ id, why }) {
    this.atomically((now) => this.sql.exec("UPDATE calls SET state = 'held', why = ?, done_at = ? WHERE id = ? AND state = 'reserved'", HOLDS.includes(why) ? why : "provider-error", now, id));
  }

  // --- The operator's acts ---
  async open({ who, operator, code, purpose, minutes, limitUsd }) {
    const person = await this.digest(who);
    const answer = this.atomically((now) => {
      const terms = purposeFor(purpose);
      if (!terms || !CODE.test(code ?? "") || !Number.isSafeInteger(minutes) || minutes < 1 || minutes * MINUTE > MAX_WINDOW_MS) return { refused: "invalid-request" };
      const limit = limitUsd === undefined ? terms.session : Math.round(limitUsd * 1e9);
      if (!Number.isSafeInteger(limit) || limit <= 0 || limit > terms.session) return { refused: "invalid-request" };
      const { on, counts } = this.tend(now);
      if (!on) return { refused: "unavailable" };
      if (!counts) return { refused: "shut-down" };
      const { model } = hostedTarget(this.env);
      if (this.over(now, purpose)) return { refused: "pilot-ended" };
      if (this.stopped(now)) return { refused: "paused" };
      if (terms.operatorOnly && !operator) return { refused: "operator-only" };
      if (!terms.models.includes(model)) return { refused: "model-not-for-purpose" };
      if (this.one("SELECT 1 AS yes FROM calls c JOIN sessions s ON s.id = c.session WHERE s.state <> 'open' AND c.checked_at IS NULL LIMIT 1")) return { refused: "unreconciled" };
      const known = this.one("SELECT * FROM people WHERE person = ?", person);
      if (known?.revoked_at) return { refused: "revoked" };
      if (known && known.code !== code) return { refused: "code-differs" };
      if (!known && this.one("SELECT 1 AS yes FROM people WHERE code = ?", code)) return { refused: "code-in-use" };
      if (this.one("SELECT 1 AS yes FROM sessions WHERE person = ? AND state = 'open'", person)) return { refused: "already-open" };
      if (!operator && terms.people !== undefined) {
        const others = this.one("SELECT COUNT(DISTINCT s.person) AS n FROM sessions s JOIN people p ON p.person = s.person WHERE s.purpose = ? AND p.operator = 0 AND s.person <> ?", purpose, person).n;
        if (others >= terms.people) return { refused: "too-many-people" };
      }
      const expires = Math.min(now + minutes * MINUTE, hostedWindow(this.env, now).until);
      if (!known) this.sql.exec("INSERT INTO people (person, code, operator) VALUES (?, ?, ?)", person, code, operator ? 1 : 0);
      this.sql.exec("INSERT INTO sessions (person, purpose, model, limit_nanos, opened_at, expires_at, state) VALUES (?, ?, ?, ?, ?, ?, 'open')", person, purpose, model, limit, now, expires);
      this.note(now, "open", { code, purpose, model, limitNanos: limit, expires });
      return { opened: code, model, until: expires };
    });
    if (answer.opened) await this.watch();
    return answer;
  }

  /**
   * Ends one person's session by code. Without a code it shuts hosted AI down: every open session ends, and no version
   * uploaded up to now can be on again, so neither a rollback nor any setting brings back what was on.
   */
  async close({ code } = {}) {
    return this.atomically((now) => {
      if (code === undefined) this.shutDown(Math.max(now, uploadedAt(this.env, now) ?? now));
      const open = this.all("SELECT p.code, s.person FROM sessions s JOIN people p ON p.person = s.person WHERE s.state = 'open'").filter((s) => code === undefined || s.code === code);
      for (const s of open) this.endOpen(now, "operator", "person = ?", s.person);
      const closed = { closed: open.map((s) => s.code), ...(code === undefined ? { shutdown: iso(this.shutdown()) } : {}) };
      this.note(now, "close", closed);
      return closed;
    });
  }

  /** Withdraws a person, by address or by code, for the whole pilot. Holds even if they never had a session. */
  async revoke({ who, code }) {
    const person = who === undefined ? undefined : await this.digest(who);
    return this.atomically((now) => {
      const known = person === undefined ? this.one("SELECT * FROM people WHERE code = ?", code ?? "") : this.one("SELECT * FROM people WHERE person = ?", person);
      if (!known && person === undefined) return { refused: "unknown-code" };
      if (!known) this.sql.exec("INSERT INTO people (person, code, operator, revoked_at) VALUES (?, NULL, 0, ?)", person, now);
      else if (!known.revoked_at) this.sql.exec("UPDATE people SET revoked_at = ? WHERE person = ?", now, known.person);
      this.endOpen(now, "revoked", "person = ?", known?.person ?? person);
      this.note(now, "revoke", { code: known?.code ?? null });
      return { revoked: known?.code ?? "a person without a code" };
    });
  }

  /** Ends the pilot, for good. */
  async end() {
    return this.atomically((now) => {
      this.endOpen(now, "pilot-ended");
      if (!this.fact("ended")) this.setFact("ended", String(now));
      this.note(now, "end");
      return { ended: true };
    });
  }

  /**
   * Compares the ledger with the gateway's own log, call by call, and settles what was unclear by it.
   *
   * A held or lost call takes the cost the gateway logged for a successful call, and keeps its whole reservation when
   * the log gives none: no failure is taken to be free. What cannot be explained is a finding, and while one stands
   * nothing is generated. Every reason is its own finding. The operator clears a call by naming all of its findings, and
   * it is then counted at the most it can have cost. `entries` is every row of the pilot gateway's log since `status().logsSince`.
   */
  async reconcile({ entries, accept = [] }) {
    return this.atomically((now) => {
      // A call keeps every row that was compared with it, separated by spaces: a gateway may log one twice.
      const known = (log) => this.one("SELECT 1 AS yes FROM calls WHERE instr(' ' || log || ' ', ' ' || ? || ' ') > 0", log) !== undefined;
      const logged = (e) => (e.status >= 200 && e.status < 300 && typeof e.cost === "number" && Number.isFinite(e.cost) && e.cost > 0 ? loggedNanos(e.cost) : undefined);
      const tally = { matched: 0, resolved: 0, waiting: 0 };
      const byCall = new Map();
      for (const entry of entries) {
        if (known(entry.id)) continue;
        const call = typeof entry.call === "string" ? this.one("SELECT checked_at FROM calls WHERE id = ?", entry.call) : undefined;
        if (call && call.checked_at === null) byCall.set(entry.call, [...(byCall.get(entry.call) ?? []), entry]);
        // A call the ledger does not hold, or a second one for a reservation already compared: spending nobody reserved.
        else this.sql.exec("INSERT INTO findings (key, nanos, log, day, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (key) DO NOTHING", `unrecorded:${entry.id}`, logged(entry) ?? null, entry.id, utcDay(entry.at), now);
      }

      const check = (call, state, nanos, log) => this.sql.exec("UPDATE calls SET state = ?, nanos = ?, checked_at = ?, log = ? WHERE id = ?", state, nanos, now, log, call.id);
      for (const call of this.all("SELECT * FROM calls WHERE checked_at IS NULL")) {
        if (call.state === "reserved" && call.lapses_at > now) continue;
        const rows = byCall.get(call.id) ?? [];
        if (rows.length === 0 && now - (call.done_at ?? call.lapses_at) < LOG_DELAY_MS) {
          tally.waiting += 1;
          continue;
        }
        const log = rows.map((e) => e.id).join(" ") || null;
        const cost = rows.length === 1 ? logged(rows[0]) : undefined;
        const settled = call.state === "settled";

        // A finding stands until it is named, whatever a later log shows. Only what was missing from the log is answered by the log.
        const key = (finding) => `${finding}:${call.id}`;
        const found = new Set(this.all("SELECT key FROM findings WHERE key LIKE ?", `%:${call.id}`).map((f) => f.key.split(":")[0]));
        if (rows.length > 0) found.delete("not-logged");
        if (cost !== undefined) found.delete("cost-not-logged");
        if (rows.length === 0) found.add("not-logged");
        if (rows.length > 1) found.add("logged-twice");
        if (BREACHES.includes(call.why)) found.add(call.why);
        if (rows.some((e) => e.model && !modelFor(call.model).family.test(e.model))) found.add("other-model");
        if (rows.some((e) => logged(e) > call.reserved_nanos + TOLERANCE_NANOS)) found.add("over-bound");
        if (settled && rows.length === 1 && cost === undefined) found.add("cost-not-logged");
        if (settled && cost !== undefined && Math.abs(cost - call.nanos) > TOLERANCE_NANOS) found.add("cost-differs");

        this.sql.exec("DELETE FROM findings WHERE key LIKE ?", `%:${call.id}`);
        if (found.size === 0) {
          check(call, settled ? "settled" : "resolved", settled ? call.nanos : (cost ?? call.reserved_nanos), log);
          tally[settled ? "matched" : "resolved"] += 1;
        } else if ([...found].every((finding) => accept.includes(key(finding)))) {
          // The most it can have cost: each provider call at its logged cost, or without one at the reservation, or what
          // the provider reported past it; where another model or another rate was billed, at the dearest call there is.
          const most = Math.max(call.reserved_nanos, call.nanos);
          const unknown = found.has("other-model") || found.has("other-billing") ? Math.max(most, DEAREST_NANOS) : most;
          check(call, "resolved", Math.max(most, (rows.length > 0 ? rows : [{}]).reduce((sum, e) => sum + (logged(e) ?? unknown), 0)), log);
          for (const finding of found) this.note(now, "accept", { finding, call: call.id });
          tally.resolved += 1;
        } else for (const finding of found) this.sql.exec("INSERT INTO findings (key, at) VALUES (?, ?)", key(finding), now);
      }
      for (const f of this.all("SELECT * FROM findings WHERE key LIKE 'unrecorded:%'")) {
        if (!accept.includes(f.key)) continue;
        // Counted against every purpose: nothing says whose it was.
        this.sql.exec("INSERT INTO calls (id, purpose, day, state, why, reserved_nanos, nanos, reserved_at, checked_at, log) VALUES (?, '*', ?, 'resolved', 'unrecorded', ?, ?, ?, ?, ?)", f.key, f.day, f.nanos ?? DEAREST_NANOS, f.nanos ?? DEAREST_NANOS, now, now, f.log);
        this.sql.exec("DELETE FROM findings WHERE key = ?", f.key);
        this.note(now, "accept", { finding: "unrecorded", log: f.log });
        tally.resolved += 1;
      }
      this.acceptCounts(now, accept);
      this.tendCounts(now);
      this.setFact("reconciled", String(now));
      const findings = this.all("SELECT key FROM findings ORDER BY key").map((f) => f.key);
      this.note(now, "reconcile", { entries: entries.length, ...tally, findings: findings.length });
      return { ...tally, findings, paused: this.stopped(now) };
    });
  }

  /** Everything the operator needs and nothing that identifies a person beyond their code. */
  async status() {
    return this.atomically((now) => {
      const { counts: on, uploaded } = this.tend(now);
      const spend = (purpose, where = "1 = 1", ...values) => this.one(`SELECT COALESCE(SUM(nanos), 0) AS n FROM calls WHERE purpose IN (?, '*') AND ${where}`, purpose, ...values).n / 1e9;
      const unchecked = this.one("SELECT COUNT(*) AS n, MIN(reserved_at) AS since FROM calls WHERE checked_at IS NULL");
      const reconciled = Number(this.fact("reconciled") ?? 0);
      const since = Math.min(reconciled - 60 * MINUTE, (unchecked.since ?? Infinity) - LOG_DELAY_MS);
      return {
        now, on, shutdown: iso(this.shutdown()), uploaded: iso(uploaded), window: hostedWindow(this.env, now), target: hostedTarget(this.env) ?? null, ended: this.over(now), paused: this.stopped(now),
        findings: this.all("SELECT key FROM findings ORDER BY key").map((f) => f.key),
        unclear: this.all("SELECT id, why, state, nanos / 1e9 AS usd FROM calls WHERE state = 'held' OR (state = 'reserved' AND lapses_at <= ?)", now),
        unchecked: unchecked.n, logsSince: Math.max(0, since),
        sessions: this.all("SELECT p.code, s.purpose, s.model, s.state, s.ended_by AS endedBy, s.opened_at AS openedAt, s.expires_at AS expiresAt, s.limit_nanos / 1e9 AS limitUsd, COALESCE((SELECT SUM(nanos) FROM calls WHERE session = s.id), 0) / 1e9 AS usd, (SELECT COUNT(*) FROM calls WHERE session = s.id) AS calls, COALESCE(c.requests, 0) AS requests, COALESCE(c.refused, 0) AS refused, COALESCE(c.met, 0) AS stopRule, (SELECT COUNT(*) FROM unanswered WHERE session = s.id AND due <= ?) AS uncounted FROM sessions s JOIN people p ON p.person = s.person LEFT JOIN counts c ON c.session = s.id ORDER BY s.id", now).map((s) => ({ ...s, stopRule: s.stopRule === 1 })),
        spent: Object.fromEntries(Object.entries(PURPOSES).map(([id, p]) => [id, { totalUsd: spend(id), ofUsd: p.total / 1e9, todayUsd: spend(id, "day = ?", utcDay(now)), dayUsd: p.day / 1e9 }])),
        revoked: this.all("SELECT code FROM people WHERE revoked_at IS NOT NULL").map((p) => p.code),
      };
    });
  }

  // --- While a session is open, look once a minute ---
  async watch() {
    if (this.one("SELECT 1 AS yes FROM sessions WHERE state = 'open' LIMIT 1")) await this.ctx.storage.setAlarm(Date.now() + LOOK_EVERY_MS);
  }

  async alarm() {
    this.atomically((now) => this.tend(now));
    await this.watch();
  }
}
