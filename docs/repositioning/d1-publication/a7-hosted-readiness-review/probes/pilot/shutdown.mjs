/** Review probe S: durable shutdown, rollback and refusal (the owner's list, section 3 of the brief). */
import { pilot, recorder, OP, P1, P2, P3, HOUR, MIN, BODY, good } from "./harness.mjs";
import { notShutDown } from "../scripts/pilot-operator.mjs";

const r = recorder("S. Shutdown and rollback");
const err = (x) => x.json?.error ?? x.json?.refused;
/** Tries everything a participant or the operator could try after a shutdown; returns what answered. */
async function tryAll(p, who = [P1, P2]) {
  const before = p.provider.calls.length;
  const out = {};
  for (const w of who) out[`propose ${w.split("@")[0]}`] = err(await p.propose(w));
  out["open P3"] = err(await p.open(P3));
  out["open P1 again"] = err(await p.open(P1));
  out["models P1"] = (await p.models(P1)).json?.hosted?.error;
  out.calls = p.provider.calls.length - before;
  return out;
}
const allRefused = (o) => o.calls === 0 && Object.entries(o).every(([k, v]) => k === "calls" || (typeof v === "string" && v.length > 0));

r.section("S1. Close the pilot with sessions active");
{
  const p = await pilot();
  const onVersion = p.version;
  await p.open(P1); await p.open(P2);
  r.check("before: both generate", (await p.propose(P1)).status === 200 && (await p.propose(P2)).status === 200);
  const spentBefore = (await p.status()).spent.pilot.totalUsd;
  const c = await p.act("close");
  r.check("close (no code): both sessions closed and a shutdown time returned", c.status === 200 && c.json.closed.sort().join() === "P1,P2" && typeof c.json.shutdown === "string", c.json);
  const st = await p.status();
  r.check("the operator's script reads this status as shut down (no problem listed)", notShutDown(st).length === 0, notShutDown(st));
  r.check("status: on=false, shutdown on record, no session open, spend unchanged", st.on === false && st.shutdown === c.json.shutdown && st.sessions.every((s) => s.state === "closed" && s.endedBy === "operator") && st.spent.pilot.totalUsd === spentBefore, { on: st.on, shutdown: st.shutdown, spent: st.spent.pilot.totalUsd });
  let t = await tryAll(p);
  r.check("same version still deployed and 'on': everything refused, no call", allRefused(t), t);
  // restart of the same version (isolate replaced) keeps it
  await p.rollback(onVersion);
  t = await tryAll(p);
  r.check("the on-version restored inside its window (same upload time): everything refused, no call", allRefused(t), t);
  r.check("...and the ledger still shows the same shutdown", (await p.status()).shutdown === c.json.shutdown);
  // a deploy that is off, then rollback
  await p.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
  t = await tryAll(p);
  r.check("an off deployment: everything refused", allRefused(t), t);
  await p.rollback(onVersion);
  t = await tryAll(p);
  r.check("rolled back to the on-version again: everything refused", allRefused(t), t);
  // the supported way back on: a NEW upload
  await p.deploy();
  const o = await p.open(P3);
  r.note(`a NEW version uploaded after the shutdown with the switch on: open -> ${o.status} ${JSON.stringify(o.json)} (by design: only a later upload counts; P1/P2's closed sessions stay closed)`);
  const g1 = await p.propose(P1);
  r.check("after the new upload, a session closed by the shutdown is still closed", g1.status === 403 && err(g1) === "session-closed", err(g1));
  r.check("spend recorded before the shutdown is still there", (await p.status()).spent.pilot.totalUsd === spentBefore, (await p.status()).spent.pilot.totalUsd);
  await p.stop();
}

r.section("S2. Close with no session open (the authoritative shutdown must be durable here too)");
{
  const p = await pilot();
  const onVersion = p.version;
  const c = await p.act("close");
  r.check("close with nobody's session open: a shutdown is recorded", c.status === 200 && c.json.closed.length === 0 && typeof c.json.shutdown === "string", c.json);
  let t = await tryAll(p);
  r.check("same on-version: opening is refused 'shut-down', nothing generated", t["open P3"] === "shut-down" && allRefused(t), t);
  await p.rollback(onVersion);
  t = await tryAll(p);
  r.check("the on-version restored inside its window: opening refused 'shut-down'", t["open P3"] === "shut-down" && allRefused(t), t);
  await p.advance(30 * MIN);
  await p.rollback(onVersion);
  t = await tryAll(p);
  r.check("...and thirty minutes later, still inside its window: refused", t["open P3"] === "shut-down" && allRefused(t), t);
  // never had ANY session or person in the ledger: fresh ledger closed first
  await p.stop();
}

r.section("S2b. For contrast: the UNSUPPORTED procedure (switch turned off in the dashboard only, no session open, no close)");
{
  const p = await pilot();
  const onVersion = p.version;
  await p.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
  const off = await p.status();
  await p.rollback(onVersion);
  const o = await p.open(P1);
  r.note(`switch off by deployment alone with no session open: ledger shutdown=${off.shutdown}; rollback to the on-version inside its window, then open -> ${o.status} ${JSON.stringify(o.json)}`);
  r.check("DOCUMENTED LIMITATION REPRODUCED: with no session open and no close, an off deployment records no shutdown, and the restored on-version opens a session", off.shutdown === null && o.status === 200, { shutdown: off.shutdown, open: o.status });
  await p.stop();
  // with a session open, the off version is itself a shutdown
  const q = await pilot();
  const v = q.version;
  await q.open(P1);
  await q.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
  const st = await q.status(); // status tends
  await q.rollback(v);
  const t = await tryAll(q);
  r.check("with a session OPEN when the off version is seen: a shutdown is recorded, and the restored on-version is refused", st.shutdown !== null && allRefused(t) && t["open P3"] === "shut-down", { shutdown: st.shutdown, t });
  await q.stop();
  // a session open, off version, and NOBODY asks: the ledger's own alarm
  const a = await pilot();
  const va = a.version;
  await a.open(P1);
  await a.deploy({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "" });
  await new Promise((res) => setTimeout(res, 65_000)); // real time: the alarm looks once a minute
  await a.rollback(va);
  const ta = await tryAll(a);
  r.check("with a session open and nobody asking for 65 s of real time: the ledger's alarm saw the switch off; the restored on-version is refused", allRefused(ta) && ta["open P3"] === "shut-down", ta);
  await a.stop();
}

r.section("S3. Revoke one participant: nobody else is shut down");
{
  const p = await pilot();
  await p.open(P1); await p.open(P2);
  await p.act("revoke", { email: P1 });
  const st = await p.status();
  r.check("no shutdown recorded; P2 open; pilot on", st.shutdown === null && st.on === true && st.sessions.find((s) => s.code === "P2").state === "open", { shutdown: st.shutdown });
  r.check("P2 generates; P1 refused", (await p.propose(P2)).status === 200 && err(await p.propose(P1)) === "revoked");
  const o = await p.open(P3);
  r.check("a new session can still be opened for someone else (after reconciling P1's ended session if it had calls)", o.status === 200, o.json);
  const c1 = await p.act("close", { code: "P2" });
  const st2 = await p.status();
  r.check("close --code P2: that session only; no shutdown; P3 still open and generating", c1.json.closed.join() === "P2" && c1.json.shutdown === undefined && st2.shutdown === null && (await p.propose(P3)).status === 200, c1.json);
  const bad = await p.act("close", { code: 7 });
  const st3 = await p.status();
  r.check("close with a malformed code (a number) does NOT fall through to a full shutdown and closes nobody", st3.shutdown === null && bad.json.closed.length === 0, bad.json);
  const empty = await p.act("close", { code: "" });
  r.check("close with an empty code: nobody closed, no shutdown", (await p.status()).shutdown === null && empty.json.closed.length === 0, empty.json);
  const nul = await p.act("close", { code: null });
  r.check("close with code null: nobody closed, no shutdown", (await p.status()).shutdown === null && nul.json.closed.length === 0, nul.json);
  await p.stop();
}

r.section("S5. Version upload times: absent, malformed, equal, newer");
{
  // Before any shutdown: a version that cannot show its upload time is off.
  const bad = {
    "absent binding": null,
    "binding without timestamp": { id: "x", tag: "" },
    "timestamp empty": { timestamp: "" },
    "timestamp a number (ms)": { timestamp: 1798585344430 },
    "timestamp null": { timestamp: null },
    "date only": { timestamp: "2026-12-29" },
    "no zone": { timestamp: "2026-12-29T22:00:00" },
    "offset zone +00:00": { timestamp: "2026-12-29T22:00:00+00:00" },
    "lower-case z": { timestamp: "2026-12-29T22:00:00z" },
    "space separator": { timestamp: "2026-12-29 22:00:00Z" },
    "leading space": { timestamp: " 2026-12-29T22:00:00Z" },
    "31 February (rolls over)": { timestamp: "2026-02-31T10:00:00Z" },
    "hour 24": { timestamp: "2026-12-29T24:00:00Z" },
    "ten fractional digits": { timestamp: "2026-12-29T22:00:00.1234567890Z" },
    "in the future by an hour": "FUTURE_HOUR",
    "in the future by 61 seconds": "FUTURE_61",
    "an array": { timestamp: ["2026-12-29T22:00:00Z"] },
    "an object with toString": { timestamp: { toString: "2026-12-29T22:00:00Z" } },
  };
  for (const [name, meta0] of Object.entries(bad)) {
    const p = await pilot();
    const meta = meta0 === "FUTURE_HOUR" ? { timestamp: p.stamp(p.now() + HOUR) } : meta0 === "FUTURE_61" ? { timestamp: p.stamp(p.now() + 61_000) } : meta0;
    await p.deploy({}, meta);
    const o = await p.open(P1);
    const st = await p.status();
    r.check(`${name}: no session opens (${o.json?.refused}), status on=false`, o.status === 409 && st.on === false && p.provider.calls.length === 0, { open: o.json, on: st.on, uploaded: st.uploaded });
    await p.stop();
  }
  // accepted forms
  for (const [name, f] of Object.entries({ "whole seconds": (t) => t.replace(/\.\d{3}Z$/, "Z"), "milliseconds": (t) => t, "nanoseconds (9 digits)": (t) => t.replace(/\.(\d{3})Z$/, ".$1000000Z"), "ahead by 30 s (inside the allowed clock difference)": null })) {
    const p = await pilot();
    const ts = f ? f(p.stamp(p.now() - 5000)) : p.stamp(p.now() + 30_000);
    await p.deploy({}, { id: "v", tag: "", timestamp: ts });
    const o = await p.open(P1);
    r.check(`accepted form, ${name} (${ts}): a session opens`, o.status === 200, o.json);
    await p.stop();
  }
  // equal / older / newer relative to a recorded shutdown
  const p = await pilot();
  const c = await p.act("close");
  const at = Date.parse(c.json.shutdown);
  const cases = [["one hour older", at - HOUR, false], ["1 ms older", at - 1, false], ["EQUAL to the shutdown", at, false], ["1 ms newer", at + 1, true]];
  for (const [name, ms, expected] of cases) {
    await p.deploy({}, { id: "v", tag: "", timestamp: new Date(ms).toISOString() });
    const o = await p.open(P1);
    r.check(`uploaded ${name}: open ${expected ? "allowed" : "refused 'shut-down'"}`, expected ? o.status === 200 : o.status === 409 && o.json.refused === "shut-down", o.json);
    if (o.status === 200) {
      const g = await p.propose(P1);
      r.check("...and that newer version generates", g.status === 200, g.status);
    }
  }
  // sub-millisecond: a version uploaded in the same millisecond as the shutdown but later in nanoseconds reads as equal: refused (fails closed)
  await p.act("close");
  const at2 = Date.parse((await p.status()).shutdown);
  await p.deploy({}, { id: "v", tag: "", timestamp: new Date(at2).toISOString().replace("Z", "999999Z") });
  const sub = await p.open(P2);
  r.check("uploaded in the shutdown's own millisecond, later by nanoseconds: refused (read to the millisecond, fails closed)", sub.status === 409 && sub.json.refused === "shut-down", sub.json);
  // after shutdown, a version with unreadable metadata
  await p.deploy({}, null);
  const nometa = await p.open(P2);
  r.check("after a shutdown, a version with no metadata: refused", nometa.status === 409, nometa.json);
  await p.stop();
}

r.section("S6. Observed off-versions and overlapping versions (Worker and ledger on different versions)");
{
  // (a) ledger: on-version from before the shutdown; Worker: same. Standard. Covered in S1.
  // (b) Worker answers with an OLD on-version (from before the shutdown); the ledger already runs a NEW one (after it).
  const p = await pilot();
  const old = p.version.vars.CF_VERSION_METADATA;
  await p.advance(1000);
  await p.act("close");
  await p.advance(1000);
  await p.deploy(); // new version after the shutdown, on
  r.check("(b) a new version after the shutdown opens a session", (await p.open(P1)).status === 200);
  await p.workerOnly({ CF_VERSION_METADATA: old });
  const g = await p.propose(P1);
  const st = await p.status();
  r.check("(b) a request arriving through a Worker still on the pre-shutdown version: refused, no call, and the session is ended", g.status === 403 && p.provider.calls.length === 0 && st.sessions.at(-1).state === "closed", { e: err(g), state: st.sessions.at(-1).state });
  await p.workerOnly({});
  // (c) Worker already off (newer), ledger still on.
  await p.deploy();
  await p.open(P2);
  await p.workerOnly({ HOSTED_AI: "off", HOSTED_AI_UNTIL: "", CF_VERSION_METADATA: { id: "w", tag: "", timestamp: p.stamp() } });
  const g2 = await p.propose(P2);
  const st2 = await p.status();
  r.check("(c) the Worker already runs an off version while the ledger's is on: refused 503, no call, shutdown recorded, session ended", g2.status === 503 && p.provider.calls.length === 0 && st2.shutdown !== null && st2.sessions.at(-1).state === "closed", { e: err(g2), shutdown: st2.shutdown });
  await p.workerOnly({});
  const reopened = await p.open(P3);
  r.check("(c) ...and the ledger's own on-version, uploaded before that off version, is now shut down too", reopened.status === 409 && reopened.json.refused === "shut-down", reopened.json);
  // (d) Worker cannot say when it was uploaded
  await p.deploy();
  await p.open(P3);
  await p.workerOnly({ CF_VERSION_METADATA: null });
  const g3 = await p.propose(P3);
  r.check("(d) the Worker's version has no metadata while the ledger's has: refused, no call", g3.status === 503 && p.provider.calls.length === 0, err(g3));
  await p.workerOnly({});
  // (e) an OLDER off-version seen while a session is open: ends sessions, but is not a shutdown of what was uploaded after it
  const q = await pilot();
  const olderOff = { HOSTED_AI: "off", HOSTED_AI_UNTIL: "", CF_VERSION_METADATA: { id: "o", tag: "", timestamp: q.stamp(q.now() - HOUR) } };
  await q.open(P1);
  await q.workerOnly(olderOff);
  const g4 = await q.propose(P1);
  await q.workerOnly({});
  const st4 = await q.status();
  const o4 = await q.open(P2);
  r.check("(e) an older OFF version seen with a session open: that session ends, the shutdown is dated by the OLD upload, and the current newer on-version still counts", g4.status === 503 && st4.sessions[0].state === "closed" && Date.parse(st4.shutdown) === Date.parse(olderOff.CF_VERSION_METADATA.timestamp) && o4.status === 200, { e: err(g4), shutdown: st4.shutdown, open: o4.json });
  await q.stop();
  // (f) the clock-ahead overlap at close: the Worker's version was uploaded "after now" by Cloudflare's clock, the ledger still runs the previous one
  const s = await pilot();
  const ahead = { id: "n", tag: "", timestamp: s.stamp(s.now() + 20_000) };
  await s.workerOnly({ CF_VERSION_METADATA: ahead });
  const c = await s.act("close");
  const st5 = await s.status();
  await s.workerOnly({});
  await s.deploy({}, ahead); // the ledger now runs that version too
  const o5 = await s.open(P1);
  r.note(`(f) close asked through a Worker whose version is dated 20 s ahead of the ledger's clock, while the ledger still runs the previous version: shutdown=${c.json.shutdown}, worker.uploaded=${st5.worker.uploaded}; afterwards that version on both sides: open -> ${o5.status} ${JSON.stringify(o5.json)}`);
  r.check("(f) OBSERVATION: in that overlap the shutdown is dated before the Worker's version, which then still counts", o5.status === 200, o5.json);
  const problems = notShutDown(st5);
  r.check("(f) ...and the operator's script, reading the ledger back after close, reports it as NOT SHUT DOWN (exit 1)", problems.length > 0, problems);
  await s.stop();
  await p.stop();
}

r.section("S7. Requests in flight when the shutdown is recorded");
{
  const p = await pilot();
  await p.open(P1);
  let release; const gate = new Promise((res) => (release = res));
  let n = 0;
  p.provider.reply = async () => { n += 1; if (n === 1) await gate; return { result: good({ usage: { input_tokens: 900, output_tokens: 700 } }) }; };
  const inflight = p.propose(P1);
  while (p.provider.calls.length === 0) await new Promise((res) => setTimeout(res, 20));
  const during = await p.status();
  r.check("while the call is with the provider: its whole worst case is reserved", during.sessions[0].calls === 1 && during.spent.pilot.totalUsd > 0.04, during.spent.pilot.totalUsd);
  const c = await p.act("close");
  r.check("shutdown recorded while the call is in flight", typeof c.json.shutdown === "string" && c.json.closed.join() === "P1", c.json);
  const mid = await p.status();
  r.check("the reservation was not erased by the shutdown", mid.spent.pilot.totalUsd === during.spent.pilot.totalUsd && mid.sessions[0].calls === 1, mid.spent.pilot.totalUsd);
  release();
  const done = await inflight;
  const after = await p.status();
  const cost = (900 * 1050 + 700 * 5250) / 1e9;
  r.check("the provider's answer arrives after the shutdown: the call is settled at what it cost, not at zero and not left reserved", Math.abs(after.spent.pilot.totalUsd - cost) < 1e-12 && after.unclear.length === 0 && after.paused === false, { status: done.status, spent: after.spent.pilot.totalUsd, expected: cost });
  r.note(`the in-flight request's own reply: ${done.status} ${err(done) ?? "a proposal"}`);
  r.check("exactly one provider call was made; nothing new after the shutdown", p.provider.calls.length === 1, p.provider.calls.length);
  await p.stop();

  // unusable output -> the parse retry would be a second call, after the shutdown: must be refused
  const q = await pilot();
  await q.open(P1);
  let rel2; const gate2 = new Promise((res) => (rel2 = res));
  q.provider.reply = async () => { await gate2; return { result: good({ content: [{ type: "text", text: "not json at all" }] }) }; };
  const f2 = q.propose(P1);
  while (q.provider.calls.length === 0) await new Promise((res) => setTimeout(res, 20));
  await q.act("close");
  rel2();
  const d2 = await f2;
  const st2 = await q.status();
  r.check("an unusable answer arriving after the shutdown: its parse retry is NOT sent; the first call is settled at its cost", q.provider.calls.length === 1 && Math.abs(st2.spent.pilot.totalUsd - (1000 * 1050 + 500 * 5250) / 1e9) < 1e-12, { status: d2.status, e: err(d2), calls: q.provider.calls.length, spent: st2.spent.pilot.totalUsd });
  await q.stop();

  // provider failure after the shutdown keeps the whole reservation and pauses
  const f = await pilot();
  await f.open(P1);
  let rel3; const gate3 = new Promise((res) => (rel3 = res));
  f.provider.reply = async () => { await gate3; return { reject: { status: 500, message: "upstream failed" } }; };
  const f3 = f.propose(P1);
  while (f.provider.calls.length === 0) await new Promise((res) => setTimeout(res, 20));
  const reserved = (await f.status()).spent.pilot.totalUsd;
  await f.act("close");
  rel3();
  await f3;
  const st3 = await f.status();
  r.check("a call that fails after the shutdown keeps its whole reservation, is listed as unclear, and pauses", st3.spent.pilot.totalUsd === reserved && st3.unclear.length === 1 && st3.paused === true, { spent: st3.spent.pilot.totalUsd, unclear: st3.unclear });
  await f.stop();
}

r.section("S8. Ending the pilot; and what survives everything");
{
  const p = await pilot();
  await p.open(P1);
  await p.propose(P1);
  const spent = (await p.status()).spent.pilot.totalUsd;
  await p.act("end", { confirm: "end the pilot" });
  await p.deploy();
  const t = await tryAll(p);
  r.check("after 'end': a new on-version opens nothing and generates nothing", allRefused(t) && t["open P3"] === "pilot-ended", t);
  r.check("spend survives the end and the deployment", (await p.status()).spent.pilot.totalUsd === spent, spent);
  await p.stop();
}
r.done();
