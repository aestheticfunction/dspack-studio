#!/usr/bin/env node
/**
 * The negative controls. Each removes or inverts the one line that enforces a rule, runs the tests named for that rule,
 * and must see an assertion fail. A control that passes means the rule is not tested. Nothing is written to the tree:
 * the change is made to the bundle (harness.mjs, PILOT_CONTROL), or to the operator's script as the tests load it.
 *
 *   node apps/composer/worker/pilot/test/controls.mjs [name...]
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const COMPOSER = fileURLToPath(new URL("../../../", import.meta.url));
const R = "worker/pilot/test/pilot.test.mjs";
const C = "worker/pilot/test/cost.test.mjs";
const S = "lib/pilot-deploy.test.mjs";
/** The operator's script is not in the Worker's bundle: its edits are made as the tests load it. */
const SCRIPT = "pilot-operator.mjs";
const NEVER = "false && ";
const BUDGETS = ["session-budget", "participant-budget", "day-budget", "pilot-budget"];
const listed = (codes) => codes.map((code) => `"${code}"`).join(", ");

/** [name, test file, test name, [file, from, to]...] */
const CONTROLS = [
  // Authorization
  ["authorization: a token is not verified", R, "authorization: no token", ["access.mjs", "const { payload } = await jwtVerify(token, keysOf(env.ACCESS_ISSUER), {", "const { payload } = await ((t) => ({ payload: JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) }))(token, {"]],
  ["authorization: any audience", R, "authorization: no token", ["access.mjs", "      audience: env.ACCESS_AUD,\n", ""]],
  ["authorization: any issuer", R, "authorization: no token", ["access.mjs", "      issuer: env.ACCESS_ISSUER,\n", ""]],
  ["authorization: a service token is a person", R, "authorization: no token", ["access.mjs", " || payload.common_name !== undefined", ""]],
  ["authorization: any kind of Access token", R, "authorization: no token", ["access.mjs", 'payload.type !== "app" || ', ""]],
  ["authorization: an unidentified caller goes on", R, "authorization: no token", ["worker.mjs", 'if (who === undefined) return refused("sign-in-required");', 'if (who === undefined) return propose(request, env, "one@example.test");']],
  ["authorization: a person without a session goes on", R, "authorization: a verified person with no session", ["ledger.mjs", 'if (!session) return { refused: "no-session" };', "if (!session) return { session: this.one('SELECT * FROM sessions') };"]],
  ["authorization: anyone can act as operator", R, "authorization: only the operator", ["worker.mjs", " && isOperator(who, env)", ""]],
  ["isolation: any hostname", R, "isolation: another hostname", ["worker.mjs", 'url.hostname !== PILOT_HOST || url.protocol !== "https:"', "false"]],
  // Expiry
  ["expiry: a token never expires", R, "authorization: no token", ["access.mjs", "currentDate: new Date(now)", "currentDate: new Date(now - 6e5)"]],
  ["expiry: on without an end time", R, "expiry: the switch", ["config.mjs", 'return { open: false, reason: "no-end-time" };', "return { open: true, until: now + 3.6e6 };"]],
  ["expiry: a past end time is on", R, "expiry: the switch", ["config.mjs", "if (until <= now)", `if (${NEVER}until <= now)`]],
  ["expiry: a far end time is on", R, "expiry: the switch", ["config.mjs", "if (until - now > MAX_WINDOW_MS)", `if (${NEVER}until)`]],
  ["expiry: a session has no end", R, "expiry: a session ends", ["ledger.mjs", "WHERE state = 'open' AND expires_at <= ?", "WHERE state = 'open' AND expires_at <= ? - 1e12"]],
  ["expiry: the pilot has no last day", R, "expiry: the pilot ends", ["ledger.mjs", "return Boolean(first) && now >= first + days * DAY_MS;", "return false;"]],
  // Revocation and rollback
  ["revocation: a closed session still serves", R, "revocation: a closed session", ["ledger.mjs", 'if (session.state !== "open") return', `if (${NEVER}session.state !== "open") return`]],
  ["revocation: revoking withdraws nothing", R, "revocation: a revoked person", ["ledger.mjs", 'if (this.one("SELECT revoked_at FROM people WHERE person = ?", person)?.revoked_at) return { refused: "revoked" };', ""]],
  ["revocation: a revoked person can be given a session", R, "revocation: a revoked person", ["ledger.mjs", 'if (known?.revoked_at) return { refused: "revoked" };', ""]],
  ["revocation: an ended pilot goes on", R, "revocation: ending the pilot", ["ledger.mjs", 'if (this.fact("ended")) return true;', ""]],
  ["rollback: the switch seen off ends nothing", R, "rollback: once seen", ["ledger.mjs", 'if (!counts) this.endOpen(now, "switch-off");', ""]],
  ["rollback: the ledger never looks by itself", R, "rollback: with nobody asking", ["ledger.mjs", "this.atomically((now) => this.tend(now));\n    await this.watch();", "await this.watch();"]],
  ["rollback: stored state can be reopened", R, "rollback: a version whose code", ["ledger.mjs", "WHEN OLD.state <> 'open' BEGIN SELECT RAISE(ABORT, 'an ended session stays ended')", "WHEN OLD.state <> 'open' BEGIN SELECT ('an ended session stays ended')"]],
  ["rollback: a stored session can be replaced", R, "rollback: a version whose code", ["ledger.mjs", "WHERE id = NEW.id) BEGIN SELECT RAISE(ABORT, 'an ended session stays ended')", "WHERE id = NEW.id) BEGIN SELECT ('an ended session stays ended')"]],
  ["rollback: a stored person can be replaced", R, "rollback: a version whose code", ["ledger.mjs", "OR code = NEW.code) BEGIN SELECT RAISE(ABORT, 'a revoked person stays revoked')", "OR code = NEW.code) BEGIN SELECT ('a revoked person stays revoked')"]],
  ["rollback: spending is kept in memory", R, "rollback: what was spent survives", ["ledger.mjs", "    this.sql.exec(SCHEMA);", "    this.sql.exec(SCHEMA);\n    this.sql.exec(\"UPDATE calls SET nanos = 0\");"]],
  // Shutdown
  ["shutdown: closing the ledger records nothing", R, "shutdown: closing the ledger holds", ["ledger.mjs", "if (code === undefined) this.shutDown(Math.max(now, uploadedAt(this.env, now) ?? now));", ""]],
  ["shutdown: closing the ledger is dated by its own clock alone", R, "shutdown: it covers the version it is asked on", ["ledger.mjs", "Math.max(now, uploadedAt(this.env, now) ?? now)", "now"]],
  ["shutdown: the version is not asked for when a call is reserved", R, "shutdown: a request still running on a version from before it", ["worker.mjs", "ledger.reserve({ who, version: versionOf(env), model, bound })", "ledger.reserve({ who, model, bound })"]],
  ["shutdown: closing one session shuts everything down", R, "shutdown: closing one session", ["ledger.mjs", "if (code === undefined) this.shutDown(", "this.shutDown("]],
  ["shutdown: a version from before it counts", R, "shutdown: closing the ledger holds", ["ledger.mjs", " && versions.every((v) => v.uploaded > this.shutdown())", ""]],
  ["shutdown: the same moment counts as after", R, "shutdown: only a version uploaded after it", ["ledger.mjs", "v.uploaded > this.shutdown()", "v.uploaded >= this.shutdown()"]],
  ["shutdown: a session opens all the same", R, "shutdown: closing the ledger holds", ["ledger.mjs", 'if (!counts) return { refused: "shut-down" };', ""]],
  ["shutdown: an unknown upload time counts", R, "shutdown: a version that cannot show", ["ledger.mjs", "!v.on || v.uploaded === undefined", "!v.on"], ["ledger.mjs", "v.uploaded > this.shutdown()", "!(v.uploaded <= this.shutdown())"]],
  ["shutdown: any text is a time", R, "shutdown: a version that cannot show", ["config.mjs", "typeof text === \"string\" ? UPLOADED.exec(text)?.[1] : undefined", "String(text).slice(0, 10)"]],
  ["shutdown: a day that does not exist is a time", R, "shutdown: a version that cannot show", ["config.mjs", " || !new Date(at).toISOString().startsWith(seconds)", ""]],
  ["shutdown: a time to come is an upload time", R, "shutdown: a version that cannot show", ["config.mjs", "return at <= now + CLOCKS_DIFFER_MS ? at : undefined;", "return at;"]],
  ["shutdown: the switch seen off is not one", R, "shutdown: the switch seen off", ["ledger.mjs", "if (off.length > 0 && this.one(\"SELECT 1 AS yes FROM sessions WHERE state = 'open' LIMIT 1\")) this.shutDown(", "if (false) this.shutDown("]],
  ["shutdown: the switch seen off is dated when it was seen", R, "shutdown: the switch seen off", ["ledger.mjs", "off.map((v) => v.uploaded ?? now)", "off.map(() => now)"]],
  ["shutdown: what the Worker's own version says is not asked", R, "shutdown: the Worker and the ledger can run", ["ledger.mjs", "const versions = worker ? [own, worker] : [own];", "const versions = [own];"]],
  ["shutdown: what the ledger's own version says is not asked", R, "shutdown: with nobody asking", ["ledger.mjs", "const versions = worker ? [own, worker] : [own];", "const versions = worker ? [worker] : [];"]],
  ["shutdown: a version that cannot tell is dated long ago", R, "shutdown: the Worker and the ledger can run", ["ledger.mjs", "v.uploaded ?? now)));", "v.uploaded ?? 1)));"]],
  ["shutdown: a call is reserved all the same", R, "shutdown: no new call is reserved", ["ledger.mjs", "if (code === undefined) this.shutDown(Math.max(now, uploadedAt(this.env, now) ?? now));", "if (code === undefined) { this.shutDown(now); return { closed: [], shutdown: iso(now) }; }"], ["ledger.mjs", 'if (!counts) this.endOpen(now, "switch-off");', ""]],
  ["shutdown: what is under way is forgotten", R, "shutdown: no new call is reserved", ["ledger.mjs", "const call = this.one(\"SELECT * FROM calls WHERE id = ? AND state = 'reserved'\", id);", "const call = this.one(\"SELECT * FROM calls WHERE id = ? AND state = 'reserved' AND session IN (SELECT id FROM sessions WHERE state = 'open')\", id);"]],
  ["shutdown: the stored time can be moved back", R, "shutdown: a version whose code", ["ledger.mjs", "CAST(NEW.value AS INTEGER) < CAST(OLD.value AS INTEGER)) BEGIN SELECT RAISE(ABORT, 'a shutdown never moves back')", "CAST(NEW.value AS INTEGER) < CAST(OLD.value AS INTEGER)) BEGIN SELECT ('a shutdown never moves back')"]],
  ["shutdown: the stored time can be replaced", R, "shutdown: a version whose code", ["ledger.mjs", "> CAST(NEW.value AS INTEGER)) BEGIN SELECT RAISE(ABORT, 'a shutdown never moves back')", "> CAST(NEW.value AS INTEGER)) BEGIN SELECT ('a shutdown never moves back')"]],
  ["shutdown: the stored time can be deleted", R, "shutdown: a version whose code", ["ledger.mjs", "RAISE(ABORT, 'a shutdown is kept')", "('a shutdown is kept')"]],
  // Concurrency
  ["concurrency: checked first, reserved later", R, "concurrency: requests sent together", ["ledger.mjs", "const { refused, session } = this.standing(person, now, version);\n      if (refused) return { refused };\n      if (model", "const { refused, session } = this.standing(person, now, version);\n      const all = (this.snapshot ??= this.all('SELECT * FROM calls'));\n      if (refused) return { refused };\n      if (model"], ["ledger.mjs", "const spent = (where, ...values) => this.one(`SELECT COALESCE(SUM(nanos), 0) AS n FROM calls WHERE ${where}`, ...values).n;", "const spent = () => all.reduce((n, c) => n + c.nanos, 0);"]],
  ["concurrency: a reservation counts for nothing until settled", R, "concurrency: requests sent together", ["ledger.mjs", "day, bound, cost, cost, now,", "day, bound, cost, 0, now,"]],
  ["concurrency: no pace", R, "concurrency: at most eighteen", ["ledger.mjs", ".n >= CALLS_PER_MINUTE", ".n >= 1e9"]],
  // Each budget
  ["budget: session", R, "session budget: the call", ["ledger.mjs", '["session-budget", spent("session = ?", session.id), session.limit_nanos],', ""]],
  ["budget: a person's day", R, "session budget: also bounds", ["ledger.mjs", '["session-budget", spent("person = ? AND purpose = ? AND day = ?", person, session.purpose, day), limits.session],', ""]],
  ["budget: participant", R, "participant budget", ["ledger.mjs", '["participant-budget", spent("person = ? AND purpose = ?", person, session.purpose), limits.participant],', ""]],
  ["budget: day", R, "day budget", ["ledger.mjs", '["day-budget", spent("purpose IN (?, \'*\') AND day = ?", session.purpose, day), limits.day],', ""]],
  ["budget: total", R, "total budget", ["ledger.mjs", '["pilot-budget", spent("purpose IN (?, \'*\')", session.purpose), limits.total],', ""]],
  ["budget: the retry is not reserved", R, "the parse retry", ["worker.mjs", "      if (!id) throw", "      if (!id && open.size === 0 && !this.first) throw"], ["worker.mjs", "      open.add(id);\n", "      this.first = true;\n      if (id) open.add(id);\n"]],
  // Bounds
  ["bound: the price step is ignored", C, "Haiku 5.5 costs five times", ["config.mjs", "Object.freeze({ upTo: Infinity, input: 525, output: 2625 })", "Object.freeze({ upTo: Infinity, input: 105, output: 525 })"]],
  ["bound: the credit fee is ignored", C, "the providers' list prices", ["config.mjs", "input: 1050, output: 5250", "input: 1000, output: 5000"]],
  ["bound: characters, not bytes", C, "every byte the model reads", ["cost.mjs", "const bytes = (text) => encoder.encode(text).length;", "const bytes = (text) => text.length;"]],
  ["bound: messages are free", C, "every byte the model reads", ["cost.mjs", " + MESSAGE_FRAMING, readable(system))", ", readable(system))"]],
  ["bound: anything is text", C, "none for a model not listed", ["cost.mjs", "Object.keys(m).length === 2 && ", ""]],
  ["bound: an image is accepted", R, "a request that is not text alone", ["worker.mjs", 'if (bound === undefined || !wellFormed(input.messages)) throw new NotSent("invalid-request");', ""], ["cost.mjs", "if (!spec || typeof system !== \"string\" || !textOnly(messages)) return undefined;", "if (!textOnly(messages)) return 1000;"]],
  // Provider failure
  ["provider failure: a failed call is free", R, "provider failure: a transport error", ["worker.mjs", "for (const id of open) await ledger.hold({ id, why });", ""]],
  ["provider failure: a held call does not stop the pilot", R, "provider failure: a 429", ["ledger.mjs", "WHERE state = 'held' OR (state = 'reserved' AND lapses_at <= ?) LIMIT 1", "WHERE (state = 'reserved' AND lapses_at <= ?) LIMIT 1"]],
  ["provider failure: a lost call is forgotten", R, "provider failure: a call whose Worker died", ["ledger.mjs", "WHERE state = 'held' OR (state = 'reserved' AND lapses_at <= ?) LIMIT 1", "WHERE state = 'held' AND reserved_at <= ? LIMIT 1"]],
  ["provider failure: missing usage is zero", R, "provider failure: no usage", ["cost.mjs", 'if (!count(inputTokens) || !count(outputTokens) || inputTokens === 0 || outputTokens === 0) return { hold: "usage-missing", served };', "if (!count(inputTokens) || !count(outputTokens)) return { inputTokens: 0, outputTokens: 0, served };"]],
  ["provider failure: any model may answer", R, "provider failure: another model", ["cost.mjs", "if (!spec.family.test(served))", `if (${NEVER}served)`]],
  ["provider failure: a late answer settles a held call", R, "provider failure: a call that ran out", ["ledger.mjs", "SELECT * FROM calls WHERE id = ? AND state = 'reserved'", "SELECT * FROM calls WHERE id = ?"]],
  ["provider failure: a call is made after its request ended", R, "provider failure: a call whose turn comes after", ["worker.mjs", "      if (ended) {", "      if (false) {"]],
  ["provider failure: a request of no use is sent", R, "a conversation the provider would refuse", ["worker.mjs", " || !wellFormed(input.messages)", ""]],
  ["provider failure: a declined request is asked again", R, "a request the model declines", ["worker.mjs", 'declined = raw?.stop_reason === "refusal";', ""]],
  // Reconciliation
  ["reconciliation: any cost agrees", R, "reconciliation: a cost that differs", ["ledger.mjs", 'found.add("cost-differs");', "{}"]],
  ["reconciliation: a call nobody reserved is ignored", R, "reconciliation: a cost that differs", ["ledger.mjs", "else this.sql.exec(\"INSERT INTO findings (key, nanos, log, day, at)", "else if (false) this.sql.exec(\"INSERT INTO findings (key, nanos, log, day, at)"]],
  ["reconciliation: only a call logged once is remembered", R, "reconciliation: a cost that differs", ["ledger.mjs", "instr(' ' || log || ' ', ' ' || ? || ' ') > 0", "log = ?"]],
  ["reconciliation: an unlisted call is forgotten", R, "reconciliation: a cost that differs", ["ledger.mjs", 'if (rows.length === 0) found.add("not-logged");', "if (rows.length === 0) continue;"]],
  ["reconciliation: a finding stops nothing", R, "reconciliation: a cost that differs", ["ledger.mjs", 'this.one("SELECT 1 AS yes FROM findings LIMIT 1") !== undefined || ', ""]],
  ["reconciliation: a failure without a logged cost is free", R, "reconciliation: a held call", ["ledger.mjs", "(cost ?? call.reserved_nanos)", "(cost ?? 0)"]],
  ["reconciliation: another model is cleared by its cost", R, "reconciliation: another model having served", ["ledger.mjs", "if (BREACHES.includes(call.why)) found.add(call.why);", ""]],
  ["reconciliation: a better row clears a finding", R, "reconciliation: a finding stands", ["ledger.mjs", 'if (rows.length > 0) found.delete("not-logged");', "if (rows.length > 0) found.clear();"]],
  ["reconciliation: naming one reason clears them all", R, "reconciliation: every reason is listed", ["ledger.mjs", "[...found].every(", "[...found].some("]],
  ["reconciliation: a row without a cost is free", R, "reconciliation: what is accepted", ["ledger.mjs", "(logged(e) ?? unknown)", "(logged(e) ?? 0)"]],
  ["reconciliation: another model costs what this one would", R, "reconciliation: what is accepted", ["ledger.mjs", "Math.max(most, DEAREST_NANOS)", "most"]],
  ["reconciliation: a call past its bound counts at its bound", R, "reconciliation: what is accepted", ["ledger.mjs", 'hold === "over-bound" ?', "false ?"]],
  ["reconciliation: a session opens over unchecked ones", R, "reconciliation: calls that agree", ["ledger.mjs", 'return { refused: "unreconciled" };', "{}"]],
  // The stop rule
  ["stop rule: it applies from the first request on", R, "stop rule: nineteen requests", ["ledger.mjs", "requests >= STOP_RULE.requests && ", ""]],
  ["stop rule: more than one in ten, and not one in ten", R, "stop rule: the twentieth request", ["ledger.mjs", "refused * STOP_RULE.oneIn >= requests", "refused * STOP_RULE.oneIn > requests"]],
  ["stop rule: the share is rounded", R, "stop rule: two refused in twenty-one", ["ledger.mjs", "refused * STOP_RULE.oneIn >= requests", "Math.round((refused * 100) / requests) >= 10"]],
  ["stop rule: it is only shown", R, "stop rule: the twentieth request", ["ledger.mjs", "if (met && this.one(", "if (false && this.one("]],
  ["stop rule: the status does not say that it applies", R, "stop rule: the twentieth request", ["ledger.mjs", "stopRule: s.stopRule === 1", "stopRule: false"]],
  ["stop rule: the minute's limit is no refusal", R, "stop rule: a refused request can be", ["ledger.mjs", '"busy", "rate-limited", "paused"', '"busy", "paused"']],
  ["stop rule: a busy gateway is not busy", R, "stop rule: the gateway's busy answer", ["ledger.mjs", '"busy", "rate-limited", "paused"', '"rate-limited", "paused"']],
  ["stop rule: a pause is no refusal", R, "stop rule: five presses", ["ledger.mjs", '"busy", "rate-limited", "paused"', '"busy", "rate-limited"']],
  ["stop rule: every press while paused is a refusal", R, "stop rule: five presses", ["ledger.mjs", 'const again = answer === "paused" && had.paused === 1;', "const again = false;"]],
  ["stop rule: every press while paused is a request", R, "stop rule: five presses", ["ledger.mjs", " || (again && atDoor)", ""]],
  ["stop rule: every pause is the first one", R, "stop rule: five presses", ["ledger.mjs", 'if (!this.stopped(now)) this.sql.exec("UPDATE counts SET paused = 0 WHERE paused = 1");', ""]],
  ["stop rule: loading the page is a request", R, "stop rule: five presses", ["ledger.mjs", 'if (refused === "paused" && asking)', 'if (refused === "paused")']],
  ...BUDGETS.map((code) => [`stop rule: a ${code} used up is counted`, R, `stop rule, not counted: a ${code}`, ["ledger.mjs", `"invalid-request", ${listed(BUDGETS)}];`, `"invalid-request", ${listed(BUDGETS.filter((c) => c !== code))}];`]]),
  ["stop rule: a malformed request is counted", R, "stop rule, not counted: whoever", ["ledger.mjs", 'const NOT_COUNTED = ["invalid-request", ', "const NOT_COUNTED = ["]],
  ["stop rule: whoever's session has ended is counted", R, "stop rule, not counted: whoever", ["ledger.mjs", 'if (refused === "paused" && asking) this.record(session.id, (now) => this.count(now, session.id, "paused", { atDoor: true }));', 'const of = this.one("SELECT id FROM sessions WHERE person = ? ORDER BY id DESC LIMIT 1", person);\n    if (refused && asking && of) this.record(of.id, (now) => this.count(now, of.id, refused, { atDoor: true }));']],
  ["stop rule: every call is a request", R, "stop rule: a parse retry", ["ledger.mjs", "      return { settled: true };", '      this.count(now, call.session, "made");\n      return { settled: true };']],
  ["stop rule: counted from what was read before", R, "stop rule, at once: ten", ["ledger.mjs", 'const had = this.one("SELECT * FROM counts', 'const had = (this.before ??= {})[session] ??= this.one("SELECT * FROM counts']],
  ["stop rule: each crossing is another finding", R, "stop rule, at once: two", ["ledger.mjs", 'ON CONFLICT (key) DO NOTHING", `${finding}:${code}`', 'ON CONFLICT (key) DO NOTHING", `${finding}:${code}:${crypto.randomUUID()}`']],
  ["stop rule: a benchmark is paused too", R, "stop rule: a benchmark session", ["ledger.mjs", '.purpose === "pilot") this.find(', ".purpose) this.find("]],
  ["stop rule: reconciling clears it unnamed", R, "stop rule: only the operator resumes", ["ledger.mjs", ".filter(({ key }) => accept.includes(key)).map(", ".map("]],
  ["stop rule: any name clears it", R, "stop rule: only the operator resumes", ["ledger.mjs", ".filter(({ key }) => accept.includes(key)).map(", ".filter(() => accept.length > 0).map("]],
  ["stop rule: once accepted, the old count goes on", R, "stop rule: only the operator resumes", ["ledger.mjs", 'for (const { session } of over) this.sql.exec("DELETE FROM counts WHERE session = ?", session);', ""]],
  ["stop rule: closing clears it", R, "stop rule: closing does not", ["ledger.mjs", '      const open = this.all("SELECT p.code, s.person', '      this.sql.exec("DELETE FROM findings WHERE key LIKE \'stop-rule:%\'");\n      const open = this.all("SELECT p.code, s.person']],
  ["stop rule: a session opens all the same", R, "stop rule: closing does not", ["ledger.mjs", '      if (this.stopped(now)) return { refused: "paused" };\n', ""]],
  ["stop rule: the counts are kept in memory", R, "stop rule, kept: the counts", ["ledger.mjs", "    this.sql.exec(SCHEMA);", '    this.sql.exec(SCHEMA);\n    this.sql.exec("DELETE FROM counts");']],
  ["stop rule: the finding is kept in memory", R, "stop rule, kept: a version without", ["ledger.mjs", "    this.sql.exec(SCHEMA);", '    this.sql.exec(SCHEMA);\n    this.sql.exec("DELETE FROM findings");']],
  ["stop rule: a request belongs to the session open when it is answered", R, "stop rule: a request belongs", ["ledger.mjs", "if (asked) this.count(now, asked.session, answer);", 'if (asked) this.count(now, this.one("SELECT MAX(id) AS id FROM sessions").id, answer);']],
  ["stop rule: what was under way at the pause is not counted", R, "stop rule: requests under way", ["ledger.mjs", " || (again && atDoor)", " || again"]],
  ["stop rule: what was under way at the pause makes its second call", R, "stop rule: requests under way", ["ledger.mjs", "      if (refused) return { refused };\n      if (model", '      if (refused && refused !== "paused") return { refused };\n      if (model']],
  ["stop rule: the person is told of a cost that is being checked", R, "stop rule: what the person reads", ["refusals.mjs", "while earlier requests are checked", "while the cost of an earlier request is checked"]],
  // A count that is lost
  ["count lost: after a failed write, the next request is let through", R, "count lost: a count that cannot be written", ["ledger.mjs", '        this.sql.exec("UPDATE unanswered SET due = ? WHERE id = ?", now, id);\n        this.tendCounts(now);\n', ""]],
  ["count lost: the failed write is the person's answer", R, "count lost: one that does not reach", ["worker.mjs", "    untold.add(counted);", '    untold.add(counted);\n    throw new Error("not counted");']],
  ["count lost: the Worker that could not tell goes on", R, "count lost: one that does not reach", ["worker.mjs", 'if (untold.size > 0) return refused("paused");', ""]],
  ["count lost: a request never counted is never found", R, "count lost: one that does not reach", ["ledger.mjs", "WHERE u.due <= ? AND", "WHERE u.due <= ? - 1e12 AND"]],
  ["count lost: it is found only when somebody asks", R, "count lost: with nobody asking", ["ledger.mjs", "this.atomically((now) => this.tend(now));\n    await this.watch();", "await this.watch();"]],
  ["count lost: told twice, it is counted twice", R, "count lost: one that the ledger wrote", ["ledger.mjs", "if (asked) this.count(now, asked.session, answer);", 'this.count(now, (asked ?? this.one("SELECT MAX(id) AS session FROM sessions")).session, answer);']],
  ["count lost: a request goes on without being written down", R, "count lost: a request that cannot be written", ["worker.mjs", '  if (!id) return refused("paused");\n', ""], ["ledger.mjs", '      this.atomically((now) => this.find(now, "uncounted", session));', ""]],
  ["count lost: one that could not be written down is not shown", R, "count lost: a request that cannot be written", ["ledger.mjs", '      this.atomically((now) => this.find(now, "uncounted", session));', ""]],
  ["count lost: what is not known was no refusal", R, "count lost: a count that cannot be written", ["ledger.mjs", '"paused", "uncounted"];', '"paused"];']],
  ["count lost: naming it does not settle it", R, "count lost: a count that cannot be written", ["ledger.mjs", '        this.sql.exec("DELETE FROM unanswered WHERE id = ?", id);\n', ""]],
  ["count lost: a name given in advance clears what comes of it", R, "count lost: what was lost can reach", ["ledger.mjs", 'this.all("SELECT key FROM findings").filter(({ key }) => accept.includes(key)).map(({ key }) => key.split(":"))', 'accept.map((key) => key.split(":"))']],
  ["count lost: a benchmark is paused by it", R, "count lost: in a benchmark", ["ledger.mjs", "WHERE u.due <= ? AND s.purpose = 'pilot'\", now)", "WHERE u.due <= ?\", now)"]],
  ["count lost: a benchmark's is not shown", R, "count lost: in a benchmark", ["ledger.mjs", "(SELECT COUNT(*) FROM unanswered WHERE session = s.id AND due <= ?) AS uncounted", "(SELECT 0 WHERE ? > 0) AS uncounted"]],
  ["count lost: a ledger that cannot keep its counts goes on", R, "count lost: a ledger that cannot keep", ["ledger.mjs", "return this.uncountable || this.one(", "return this.one("]],
  ["count lost: it takes the shutdown with it", R, "count lost: a ledger that cannot keep", ["ledger.mjs", "      this.uncountable = true;", '      this.uncountable = true;\n      throw new Error("the counts cannot be kept");']],
  // The operator's watch
  ["watch: a Worker that does not count yet is taken for one that does", S, "watch: a Worker that does not count", [SCRIPT, 's.requests === undefined ? "this', 'false ? "this']],
  ["watch: it reads once a minute", S, "watch: reads the status", [SCRIPT, "WATCH_EVERY_MS = 15_000", "WATCH_EVERY_MS = 60_000"]],
  ["watch: a pause is not said", S, "watch: reads the status", [SCRIPT, "if (now !== pause && paused) {", "if (false) {"]],
  ["watch: a pause is said at every reading", S, "watch: reads the status", [SCRIPT, "if (now !== pause && paused) {", "if (paused) {"]],
  ["watch: a status that cannot be read is not said", S, "watch: reads the status", [SCRIPT, "      alarm(`THE STATUS", "      void (`THE STATUS"]],
  ["watch: a status that cannot be read ends it", S, "watch: reads the status", [SCRIPT, '      pause = "";\n', "      throw error;\n"]],
  ["watch: after one, a pause that still stands is not said", S, "watch: reads the status", [SCRIPT, '      pause = "";\n', ""]],
  ["watch: it signs in once, and never again", S, "watch: reads the status", [SCRIPT, "{ token: accessToken(), signal:", "{ signal:"]],
  ["watch: it waits for a status for ever", S, "watch: a pilot that is paused", [SCRIPT, ", signal: AbortSignal.timeout(every) }", " }"]],
  ["watch: it resumes what it sees paused", S, "watch: a pilot that is paused", [SCRIPT, "read: () => ask(\"status\", {}, {", "read: () => ask(\"reconcile\", { entries: [], accept: [\"stop-rule:P1\"] }).then(() => 0, () => 0) && ask(\"status\", {}, {"]],
  // What is kept
  ["privacy: each request and its time are kept", R, "no address, request or answer", ["ledger.mjs", '"DELETE FROM unanswered WHERE id = ? RETURNING session"', '"SELECT session FROM unanswered WHERE id = ?"']],
  ["privacy: the address is stored", R, "no address, request or answer", ["ledger.mjs", 'this.note(now, "open", { code,', 'this.note(now, "open", { who, code,']],
  ["privacy: a request is logged", R, "no address, request or answer", ["worker.mjs", "  const ai = meteredAi(env, { who, ...target });", "  const ai = meteredAi(env, { who, ...target });\n  console.log(JSON.stringify(read.request));"]],
  ["isolation: the shared gateway is allowed", C, "never the shared gateway", ["config.mjs", 'Object.freeze(["composer-pilot-a"])', 'Object.freeze(["composer-pilot-a", "ds-ai-gateway"])']],
];

/** A configuration, outside the tree, whose one plugin makes the script's edits. */
const loading = (edits) => `export default { root: ${JSON.stringify(COMPOSER)}, plugins: [{ name: "edits", enforce: "pre", transform(code, id) {
  if (!id.split("?")[0].endsWith("/${SCRIPT}")) return;
  for (const [, from, to] of ${JSON.stringify(edits)}) {
    if (code.split(from).length !== 2) throw new Error("an edit must match once: " + from);
    code = code.replace(from, () => to);
  }
  return { code, map: null };
} }] };`;

function run([name, file, test, ...edits]) {
  return new Promise((resolve) => {
    const script = edits.filter(([at]) => at === SCRIPT);
    const dir = mkdtempSync(join(tmpdir(), "control-"));
    if (script.length > 0) writeFileSync(join(dir, "vitest.config.mjs"), loading(script));
    const config = script.length > 0 ? ["--config", join(dir, "vitest.config.mjs")] : [];
    const child = spawn("npx", ["vitest", "run", file, "-t", test, "--reporter=verbose", ...config], { cwd: COMPOSER, env: { ...process.env, PILOT_CONTROL: JSON.stringify(edits.filter(([at]) => at !== SCRIPT)), NO_COLOR: "1" } });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      rmSync(dir, { recursive: true, force: true });
      const failure = out.match(/^(AssertionError|Error|TypeError): .*$/m)?.[0] ?? "";
      // Failing for its own reason: an assertion, never an edit that did not apply or a file that did not build.
      const caught = code !== 0 && failure.startsWith("AssertionError") && !/must match once|does not contain|Build failed/.test(out);
      resolve({ name, test, caught, failure: failure.slice(0, 160), ran: Number(out.match(/Tests\s+(\d+) failed/)?.[1] ?? 0), out });
    });
  });
}

const wanted = process.argv.slice(2);
const queue = CONTROLS.filter(([name]) => wanted.length === 0 || wanted.some((w) => name.includes(w)));
const results = new Map();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) results.set(next[0], await run(next));
}));
let missed = 0;
for (const [name] of CONTROLS) {
  const r = results.get(name);
  if (!r) continue;
  console.log(`${r.caught ? "caught" : "MISSED"}  ${name}\n        by "${r.test}": ${r.failure || "no failure"}`);
  if (!r.caught) {
    missed += 1;
    console.log(r.out.slice(-2500));
  }
}
console.log(`${results.size} controls, ${results.size - missed} caught, ${missed} missed`);
process.exit(missed === 0 && results.size > 0 ? 0 : 1);
