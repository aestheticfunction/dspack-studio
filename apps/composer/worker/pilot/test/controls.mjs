#!/usr/bin/env node
/**
 * The negative controls. Each removes or inverts the one line that enforces a rule, runs the tests named for that rule,
 * and must see an assertion fail. A control that passes means the rule is not tested. Nothing is written to the tree:
 * the change is made to the bundle (harness.mjs, PILOT_CONTROL).
 *
 *   node apps/composer/worker/pilot/test/controls.mjs [name...]
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const COMPOSER = fileURLToPath(new URL("../../../", import.meta.url));
const R = "worker/pilot/test/pilot.test.mjs";
const C = "worker/pilot/test/cost.test.mjs";
const NEVER = "false && ";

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
  // What is kept
  ["privacy: the address is stored", R, "no address, request or answer", ["ledger.mjs", 'this.note(now, "open", { code,', 'this.note(now, "open", { who, code,']],
  ["privacy: a request is logged", R, "no address, request or answer", ["worker.mjs", "  const ai = meteredAi(env, { who, ...target });", "  const ai = meteredAi(env, { who, ...target });\n  console.log(JSON.stringify(read.request));"]],
  ["isolation: the shared gateway is allowed", C, "never the shared gateway", ["config.mjs", 'Object.freeze(["composer-pilot-a"])', 'Object.freeze(["composer-pilot-a", "ds-ai-gateway"])']],
];

function run([name, file, test, ...edits]) {
  return new Promise((resolve) => {
    const child = spawn("npx", ["vitest", "run", file, "-t", test, "--reporter=verbose"], { cwd: COMPOSER, env: { ...process.env, PILOT_CONTROL: JSON.stringify(edits), NO_COLOR: "1" } });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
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
