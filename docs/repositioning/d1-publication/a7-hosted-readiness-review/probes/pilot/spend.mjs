/** Review probe P: spending enforcement (H-4): conservative reservation, every limit, concurrency, failures, pauses. */
import { pilot, recorder, OP, P1, P2, P3, HOUR, MIN, BODY, HAIKU, good } from "./harness.mjs";

const r = recorder("P. Spending enforcement");
const err = (x) => x.json?.error ?? x.json?.refused;
const near = (a, b) => Math.abs(a - b) < 1e-9;
const utf8 = (s) => new TextEncoder().encode(s).length;
/** The review's own statement of the bound, from the request as the provider received it (not from the candidate's cost.mjs). */
const boundOf = (input) => Math.min(Math.max(utf8(input.system), utf8(input.system.normalize("NFKC"))) + input.messages.reduce((n, m) => n + Math.max(utf8(m.content), utf8(m.content.normalize("NFKC"))) + 16, 0) + 1000, 204_800);
const IN = 1050, OUT = 5250, MAXOUT = 8192;
const usdOf = (i, o) => (i * IN + o * OUT) / 1e9;
/** A request whose input bound is the whole context window, so one call reserves the most a Haiku 4.5 call can: 0.258048 USD. */
const BIG = { system: "s", messages: [{ role: "user", content: "x".repeat(210_000) }], jsonSchema: { type: "object" } };
const BIG_USD = usdOf(204_800, MAXOUT);
const maxAnswer = () => ({ result: good({ usage: { input_tokens: 204_800, output_tokens: MAXOUT } }) });
const bigRow = (c) => ({ cost: (204_800 * 1 + MAXOUT * 5) / 1e6 });

r.section("P1. The reservation is the worst case, made before the call");
{
  const p = await pilot();
  await p.open(P1);
  for (const [name, body] of Object.entries({
    "a small ASCII request": BODY,
    "multi-byte text (emoji, CJK)": { ...BODY, messages: [{ role: "user", content: "表单 📋 ".repeat(200) }] },
    "text that grows when normalized (ligatures, full-width)": { ...BODY, messages: [{ role: "user", content: "ﬃ㍿Ａ".repeat(300) }] },
    "a three-turn conversation": { ...BODY, messages: [{ role: "user", content: "a form" }, { role: "assistant", content: "{}" }, { role: "user", content: "wider" }] },
    "a request past the context window": BIG,
  })) {
    let seen;
    let release; const gate = new Promise((res) => (release = res));
    p.provider.reply = async (call) => { seen = call; await gate; return { result: good({ usage: { input_tokens: 10, output_tokens: 10 } }) }; };
    const before = (await p.status()).spent.pilot.totalUsd;
    const pending = p.propose(P1, body);
    while (!seen) await new Promise((res) => setTimeout(res, 10));
    const during = (await p.status()).spent.pilot.totalUsd - before;
    const expect = usdOf(boundOf(seen.input), MAXOUT);
    r.check(`${name}: reserved ${during.toFixed(9)} USD while in flight = review's bound (${boundOf(seen.input)} tokens in, ${MAXOUT} out)`, near(during, expect), { during, expect });
    r.check("  sent with max_tokens 8192, to the pilot gateway, no cache, one attempt, no log collection, the call id as metadata", seen.input.max_tokens === MAXOUT && seen.options.gateway.id === "composer-pilot-a" && seen.options.gateway.skipCache === true && seen.options.gateway.retries.maxAttempts === 1 && seen.options.gateway.collectLog === false && typeof seen.options.gateway.metadata.call === "string" && seen.model === HAIKU, seen.options);
    release();
    const done = await pending;
    const after = (await p.status()).spent.pilot.totalUsd - before;
    r.check("  settled down to what the provider reported (10 in, 10 out)", done.status === 200 && near(after, usdOf(10, 10)), after);
    await p.advance(4000);
  }
  await p.stop();
}

r.section("P2. Session limit (a 1 USD session), with concurrency: 40 requests at once");
{
  const p = await pilot();
  await p.open(P1, { limitUsd: 1 });
  let inflight = 0, peak = 0;
  p.provider.reply = async () => { inflight += 1; peak = Math.max(peak, inflight); await new Promise((res) => setTimeout(res, 300)); inflight -= 1; return maxAnswer(); };
  const results = await Promise.all(Array.from({ length: 40 }, () => p.propose(P1, BIG)));
  const ok = results.filter((x) => x.status === 200).length;
  const codes = results.filter((x) => x.status !== 200).map(err);
  const st = await p.status();
  r.check(`40 concurrent worst-case requests against 1 USD: ${ok} sent (each ${BIG_USD}), ${codes.length} refused; never more than floor(1/0.258048)=3`, ok === 3 && p.provider.calls.length === 3 && codes.every((c) => c === "session-budget"), { ok, codes: [...new Set(codes)], peak });
  r.check("spent stays within the session's limit", st.sessions[0].usd <= 1 && near(st.sessions[0].usd, 3 * BIG_USD), st.sessions[0].usd);
  const small = await p.propose(P1, BODY);
  r.check("a smaller request that still fits is let through (0.774 + 0.044 <= 1)", small.status === 200, err(small));
  await p.stop();
}

r.section("P3. The rate limit: 30 at once");
{
  const p = await pilot();
  await p.open(P1);
  const results = await Promise.all(Array.from({ length: 30 }, () => p.propose(P1)));
  const ok = results.filter((x) => x.status === 200).length;
  const limited = results.filter((x) => x.status === 429 && err(x) === "rate-limited").length;
  const st = await p.status();
  r.check("30 concurrent small requests: exactly 18 start, 12 are refused 429, and the refused cost nothing", ok === 18 && limited === 12 && p.provider.calls.length === 18 && st.sessions[0].calls === 18 && near(st.spent.pilot.totalUsd, 18 * usdOf(1000, 500)), { ok, limited, spent: st.spent.pilot.totalUsd });
  await p.advance(61_000);
  r.check("a minute later the next one starts", (await p.propose(P1)).status === 200);
  await p.stop();
}

r.section("P4. Every approved limit, walked to its edge with worst-case calls (0.258048 USD each), across people and days");
{
  const p = await pilot();
  const people = ["a@review.test", "b@review.test", "c@review.test", "d@review.test", "e@review.test"];
  const code = (e) => `P${people.indexOf(e) + 1}`;
  p.provider.reply = async () => maxAnswer();
  const seenRefusals = new Set();
  const perPerson = Object.fromEntries(people.map((e) => [e, 0]));
  let total = 0, violations = 0, sent = 0, day = 0, done = false;
  /** The ledger's days are UTC days: move to five minutes past the next UTC midnight, so one loop here is one of them. */
  const nextUtcDay = async () => { const d = new Date(p.now()); await p.advance(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) + 5 * MIN - p.now()); };
  await nextUtcDay();
  const reconcile = async () => {
    await p.advance(6 * MIN);
    const rec = await p.act("reconcile", { entries: p.logRows(p.provider.calls.slice(-400), bigRow) });
    if (rec.status !== 200 || rec.json.paused) { r.check("reconcile between sessions", false, rec.json); }
  };
  while (!done && day < 8) {
    day += 1;
    let today = 0;
    for (const e of people) {
      await p.deploy(); // a fresh 2-hour window for this session
      const o = await p.act("open", { email: e, code: code(e), purpose: "pilot", minutes: 90 });
      if (o.status !== 200) { seenRefusals.add(`open:${o.json.refused}`); if (o.json.refused === "pilot-ended") done = true; continue; }
      let session = 0;
      for (let i = 0; i < 20; i++) {
        await p.advance(4000);
        const g = await p.propose(e, BIG);
        if (g.status === 200) { sent += 1; session += BIG_USD; today += BIG_USD; total += BIG_USD; perPerson[e] += BIG_USD; }
        else { seenRefusals.add(err(g)); if (err(g) === "pilot-budget") done = true; break; }
      }
      const st = await p.status();
      const mine = st.sessions.at(-1);
      if (mine.usd > 4 + 1e-9 || st.spent.pilot.todayUsd > 8 + 1e-9 || st.spent.pilot.totalUsd > 30 + 1e-9 || perPerson[e] > 8 + 1e-9 || !near(st.spent.pilot.totalUsd, total) || !near(st.spent.pilot.todayUsd, today)) { violations += 1; r.note(`VIOLATION day ${day} ${code(e)}: ${JSON.stringify({ session: mine.usd, today: st.spent.pilot.todayUsd, total: st.spent.pilot.totalUsd, person: perPerson[e], mineTotal: total })}`); }
      await p.act("close", { code: code(e) });
      await reconcile();
      if (done) break;
    }
    const st = await p.status();
    r.note(`day ${day}: today ${st.spent.pilot.todayUsd.toFixed(6)} of 8, total ${st.spent.pilot.totalUsd.toFixed(6)} of 30; per person ${people.map((e) => `${code(e)}=${perPerson[e].toFixed(3)}`).join(" ")}; refusals so far: ${[...seenRefusals].join(", ")}`);
    await nextUtcDay();
  }
  const st = await p.status();
  r.check(`walked until 'pilot-budget': ${sent} worst-case calls sent in ${day} days; the ledger's total (${st.spent.pilot.totalUsd.toFixed(6)}) equals the review's own sum (${total.toFixed(6)}) and is within 30`, done && near(st.spent.pilot.totalUsd, total) && total <= 30 && total > 30 - BIG_USD, { total, ledger: st.spent.pilot.totalUsd });
  r.check("no limit was exceeded at any step (session 4, person-day 4, participant 8, day 8, total 30)", violations === 0, violations);
  r.check("each kind of budget refusal was met: session, participant, day, pilot", ["session-budget", "participant-budget", "day-budget", "pilot-budget"].every((c) => seenRefusals.has(c)), [...seenRefusals]);
  r.check("no person passed 8 USD", Object.values(perPerson).every((v) => v <= 8 + 1e-9), perPerson);
  // What is left under 30 USD is less than one worst-case call; small requests (reserving about 0.044, settling at 0.003675) may still fit, until they do not.
  p.provider.reply = async () => ({ result: good() });
  await p.deploy();
  const o = await p.act("open", { email: people[4], code: "P5", purpose: "pilot", minutes: 90 });
  let small = 0, last;
  for (let i = 0; i < 40 && o.status === 200; i++) { await p.advance(4000); last = await p.propose(people[4], BODY); if (last.status !== 200) break; small += 1; }
  const stEnd = await p.status();
  const before = p.provider.calls.length;
  const again = await p.propose(people[4], BODY);
  r.check(`then ${small} small requests fit, until one is refused 'pilot-budget'; the total ends at ${stEnd.spent.pilot.totalUsd.toFixed(6)}, within 30, and less than one small reservation (0.0442) below it`, o.status === 200 && err(last) === "pilot-budget" && stEnd.spent.pilot.totalUsd <= 30 && stEnd.spent.pilot.totalUsd > 30 - 0.0443 && err(again) === "pilot-budget" && p.provider.calls.length === before, { open: o.json, last: err(last), total: stEnd.spent.pilot.totalUsd });
  total = stEnd.spent.pilot.totalUsd;
  await p.act("close", { code: "P5" });
  await p.advance(6 * MIN);
  const recEnd = await p.act("reconcile", { entries: [...p.logRows(p.provider.calls.slice(-small - 1 - 0, p.provider.calls.length).filter((c) => c.input.messages[0].content.length < 1000))] });
  r.check("reconciled after the last session", recEnd.status === 200 && recEnd.json.paused === false, recEnd.json);
  // the benchmark purposes have their own totals, and the pilot's exhaustion does not spill into them or out of them
  const ob = await p.act("open", { email: OP, code: "A1", purpose: "benchmark-a", minutes: 30 });
  const gb = await p.propose(OP, BODY);
  const st2 = await p.status();
  r.check("the operator's benchmark-a session is counted apart: it opens and spends against its own 10 USD", ob.status === 200 && gb.status === 200 && st2.spent["benchmark-a"].totalUsd > 0 && near(st2.spent.pilot.totalUsd, total), { open: ob.json, bench: st2.spent["benchmark-a"] });
  await p.stop();
}

r.section("P5. What the provider's answer must prove; anything else holds the whole reservation and pauses everyone");
{
  const reserved = usdOf(0, 0); // placeholder
  const cases = {
    "provider rejects (500)": () => ({ reject: { status: 500, message: "upstream failed" } }),
    "gateway refuses (429)": () => ({ reject: { status: 429, message: "Too many requests" } }),
    "no usage at all": () => ({ result: good({ usage: undefined }) }),
    "usage null": () => ({ result: good({ usage: null }) }),
    "zero input tokens": () => ({ result: good({ usage: { input_tokens: 0, output_tokens: 500 } }) }),
    "zero output tokens": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 0 } }) }),
    "negative tokens": () => ({ result: good({ usage: { input_tokens: -5, output_tokens: 500 } }) }),
    "fractional tokens": () => ({ result: good({ usage: { input_tokens: 1000.5, output_tokens: 500 } }) }),
    "tokens as text": () => ({ result: good({ usage: { input_tokens: "1000", output_tokens: "500" } }) }),
    "only prompt_tokens/completion_tokens names": () => ({ result: good({ usage: { prompt_tokens: 1000, completion_tokens: 500 } }) }),
    "input tokens past the reserved bound": () => ({ result: good({ usage: { input_tokens: 150_000, output_tokens: 500 } }) }),
    "output tokens past max_tokens": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 9000 } }) }),
    "no model named": () => ({ result: good({ model: undefined }) }),
    "model empty": () => ({ result: good({ model: "" }) }),
    "another model served (Sonnet)": () => ({ result: good({ model: "claude-sonnet-5-6" }) }),
    "a look-alike model name": () => ({ result: good({ model: "claude-haiku-4-5-20251001-preview" }) }),
    "a model name with the right one inside": () => ({ result: good({ model: "x/claude-haiku-4.5/y" }) }),
    "cache writes billed": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 500, cache_creation_input_tokens: 10 } }) }),
    "cache reads billed": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 10 } }) }),
    "a server tool billed": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 500, server_tool_use: { web_search_requests: 1 } } }) }),
    "a priority tier": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 500, service_tier: "priority" } }) }),
    "the answer is not an object (a string)": () => ({ result: "hello" }),
    "the answer is null": () => ({ result: null }),
  };
  for (const [name, reply] of Object.entries(cases)) {
    const p = await pilot();
    await p.open(P1); await p.open(P2);
    p.provider.reply = async () => reply();
    const g = await p.propose(P1, { ...BODY, maxCalls: 1 });
    const st = await p.status();
    const n = p.provider.calls.length;
    p.provider.reply = async () => ({ result: good() });
    const next = await p.propose(P2);
    const mine = await p.propose(P1);
    const o = await p.open(P3);
    const full = usdOf(boundOf(p.provider.calls[0].input), MAXOUT);
    const kept = st.spent.pilot.totalUsd >= full - 1e-9;
    r.check(`${name}: held '${st.unclear[0]?.why}', counted at ${st.spent.pilot.totalUsd.toFixed(6)} (>= the whole reservation ${full.toFixed(6)}), paused; the next requests and a new session are refused 'paused' with no call`, st.paused === true && st.unclear.length === 1 && kept && err(next) === "paused" && next.status === 503 && err(mine) === "paused" && err(o) === "paused" && p.provider.calls.length === n, { reply: g.status, e: err(g), paused: st.paused, spent: st.spent.pilot.totalUsd, next: err(next), open: err(o) });
    await p.stop();
  }
  // positive: acceptable variants settle and do not pause
  for (const [name, reply] of Object.entries({
    "the dated model id": () => ({ result: good({ model: "claude-haiku-4-5-20251001" }) }),
    "the gateway's own id": () => ({ result: good({ model: "anthropic/claude-haiku-4.5" }) }),
    "service_tier standard, zero cache fields": () => ({ result: good({ usage: { input_tokens: 1000, output_tokens: 500, service_tier: "standard", cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }) }),
    "the model declines (stop_reason refusal)": () => ({ result: good({ stop_reason: "refusal", content: [{ type: "text", text: "I can't help with that" }] }) }),
  })) {
    const p = await pilot();
    await p.open(P1);
    p.provider.reply = async () => reply();
    const g = await p.propose(P1);
    const st = await p.status();
    r.check(`${name}: settled at its cost (${st.spent.pilot.totalUsd}), not paused, ${p.provider.calls.length} call(s) made (reply ${g.status} ${err(g) ?? ""})`, st.paused === false && near(st.spent.pilot.totalUsd, usdOf(1000, 500)) && p.provider.calls.length === 1, { paused: st.paused, spent: st.spent.pilot.totalUsd, calls: p.provider.calls.length });
    await p.stop();
  }
}

r.section("P6. The parse retry is a second reservation");
{
  const p = await pilot();
  await p.open(P1, { limitUsd: 0.045 });
  p.provider.reply = async () => ({ result: good({ content: [{ type: "text", text: "prose, not JSON" }] }) });
  const g = await p.propose(P1);
  const st = await p.status();
  r.check("an unusable answer with only room for one reservation (a 0.045 USD session: 0.003675 settled + 0.0442 to reserve again is over it): the retry is NOT sent; one call, settled at its cost; the reply says the budget refused it and reports the first call's usage", p.provider.calls.length === 1 && near(st.spent.pilot.totalUsd, usdOf(1000, 500)) && err(g) === "session-budget" && g.json.usage?.inputTokens === 1000, { status: g.status, e: err(g), usage: g.json?.usage, calls: p.provider.calls.length });
  const q = await pilot();
  await q.open(P1);
  q.provider.reply = async () => ({ result: good({ content: [{ type: "text", text: "prose, not JSON" }] }) });
  const g2 = await q.propose(P1);
  const st2 = await q.status();
  r.check("with room: two calls, two reservations, both settled (2 x 0.003675), reply 502 and not paused", q.provider.calls.length === 2 && st2.sessions[0].calls === 2 && near(st2.spent.pilot.totalUsd, 2 * usdOf(1000, 500)) && st2.paused === false && q.provider.calls[0].options.gateway.metadata.call !== q.provider.calls[1].options.gateway.metadata.call, { status: g2.status, spent: st2.spent.pilot.totalUsd });
  const g3 = await q.propose(P1, { ...BODY, maxCalls: 1 });
  r.check("maxCalls 1: no retry", q.provider.calls.length === 3, q.provider.calls.length);
  await p.stop(); await q.stop();
}

r.section("P7. A timeout (45 s of real time): held; the late answer changes nothing");
{
  const p = await pilot();
  await p.open(P1);
  let release; const gate = new Promise((res) => (release = res));
  p.provider.reply = async () => { await gate; return { result: good() }; };
  const t0 = Date.now();
  const g = await p.propose(P1, { ...BODY, maxCalls: 1 });
  const took = Date.now() - t0;
  const st = await p.status();
  const full = usdOf(boundOf(p.provider.calls[0].input), MAXOUT);
  r.check(`the request gave up after ${(took / 1000).toFixed(1)} s: the call is held as 'timeout' at its whole reservation, and the pilot is paused`, took > 44_000 && took < 50_000 && st.unclear[0]?.why === "timeout" && near(st.spent.pilot.totalUsd, full) && st.paused === true, { status: g.status, e: err(g), unclear: st.unclear });
  release();
  await new Promise((res) => setTimeout(res, 500));
  const st2 = await p.status();
  r.check("the provider's answer arriving afterwards does not lower the held amount or lift the pause", near(st2.spent.pilot.totalUsd, full) && st2.paused === true && st2.unclear[0]?.state === "held", st2.unclear);
  await p.stop();
}

r.section("P8. A pause does not clear itself");
{
  const p = await pilot();
  await p.open(P1); await p.open(P2);
  p.provider.reply = async () => ({ reject: { status: 500, message: "failed" } });
  await p.propose(P1);
  p.provider.reply = async () => ({ result: good() });
  const held = (await p.status()).unclear[0];
  const full = held.usd;
  const stillPaused = async (what) => { const n = p.provider.calls.length; const st = await p.status(); const g = await p.propose(P2); r.check(`${what}: still paused, still counted at ${full}, no call`, st.paused === true && near(st.spent.pilot.totalUsd, full) && (g.status === 503 || g.status === 403) && p.provider.calls.length === n, { paused: st.paused, e: err(g), spent: st.spent.pilot.totalUsd }); };
  await stillPaused("at once");
  await p.advance(10 * MIN); await stillPaused("ten minutes later");
  await p.deploy(); await stillPaused("after a new deployment");
  await p.act("close", { code: "P1" }); await stillPaused("after closing the session that made the call");
  const o = await p.open(P3);
  r.check("no new session opens while paused", o.status === 409 && o.json.refused === "paused", o.json);
  const rec0 = await p.act("reconcile", { entries: [] });
  r.check("reconcile with an empty log: the call becomes a named finding (not-logged), nothing is cleared", rec0.json.paused === true && rec0.json.findings.join() === `not-logged:${held.id}`, rec0.json);
  await stillPaused("after that reconcile");
  const recWrong = await p.act("reconcile", { entries: [], accept: ["not-logged:another-call", `cost-differs:${held.id}`, "not-logged"] });
  r.check("accepting other names clears nothing", recWrong.json.paused === true && recWrong.json.findings.length === 1, recWrong.json);
  const asParticipant = await p.request("/api/pilot/reconcile", { as: P2, method: "POST", body: { entries: [], accept: [`not-logged:${held.id}`] }, headers: { "x-composer-pilot": "operator" } });
  r.check("a participant cannot reconcile (404), and it is still paused", asParticipant.status === 404 && (await p.status()).paused === true, asParticipant.status);
  await p.advance(25 * HOUR); await p.deploy(); await stillPaused("a day later, on a new version");
  const recRight = await p.act("reconcile", { entries: [], accept: [`not-logged:${held.id}`] });
  const st = await p.status();
  r.check("only naming the finding clears it; the call stays counted at its whole reservation", recRight.json.paused === false && st.paused === false && near(st.spent.pilot.totalUsd, full) && st.findings.length === 0, { rec: recRight.json, spent: st.spent.pilot.totalUsd });
  await p.stop();

  // a lost call (reserved, never settled, never held): pauses once its time has passed
  const q = await pilot();
  await q.open(P1); await q.open(P2);
  let release; const gate = new Promise((res) => (release = res));
  q.provider.reply = async () => { await gate; return { result: good() }; };
  const pending = q.propose(P1, { ...BODY, maxCalls: 1 });
  while (q.provider.calls.length === 0) await new Promise((res) => setTimeout(res, 20));
  const st0 = await q.status();
  await q.advance(80_000); // past the model's 45 s and the 30 s of grace, by the ledger's clock
  const st1 = await q.status();
  r.check("a call reserved and unanswered past its time (45 s + 30 s): not paused before, paused after, listed as unclear", st0.paused === false && st1.paused === true && st1.unclear[0]?.state === "reserved", { before: st0.paused, after: st1.paused, unclear: st1.unclear });
  release(); await pending.catch(() => {});
  await q.stop();
}

r.section("P9. Reconciliation against the gateway's log (synthetic rows)");
{
  const p = await pilot();
  await p.open(P1);
  await p.propose(P1); await p.advance(4000); await p.propose(P1);
  await p.advance(6 * MIN);
  const rows = p.logRows();
  // one cost differs; one row nobody reserved
  const rec = await p.act("reconcile", { entries: [rows[0], { ...rows[1], cost: 0.02 }, { id: "row-stranger", at: p.stamp(), model: HAIKU, status: 200, cost: 0.5 }] });
  const call2 = p.provider.calls[1].options.gateway.metadata.call;
  r.check("one matched; a differing cost and a row nobody reserved are findings; paused", rec.json.matched === 1 && rec.json.paused === true && rec.json.findings.sort().join() === [`cost-differs:${call2}`, "unrecorded:row-stranger"].sort().join(), rec.json);
  const before = (await p.status()).spent.pilot.totalUsd;
  const better = await p.act("reconcile", { entries: [rows[1]] });
  r.check("sending a 'better' log afterwards (the cost now agreeing) does not clear the finding", better.json.paused === true && better.json.findings.includes(`cost-differs:${call2}`), better.json);
  // As the operator's script does it: the log read again, with the names.
  const acc = await p.act("reconcile", { entries: [{ ...rows[1], cost: 0.02 }, { id: "row-stranger", at: p.stamp(), model: HAIKU, status: 200, cost: 0.5 }], accept: [`cost-differs:${call2}`, "unrecorded:row-stranger"] });
  const st = await p.status();
  const expected = usdOf(1000, 500) + Math.max(usdOf(boundOf(p.provider.calls[1].input), MAXOUT), 0.02 * 1.05) + 0.5 * 1.05;
  r.check(`named: cleared; the disputed call counts at the most it can have cost and the stranger's row at its logged cost with the 5% (total ${st.spent.pilot.totalUsd.toFixed(6)}, review's sum ${expected.toFixed(6)}), never less than before (${before.toFixed(6)})`, acc.json.paused === false && near(st.spent.pilot.totalUsd, expected) && st.spent.pilot.totalUsd >= before, { spent: st.spent.pilot.totalUsd, expected });
  r.check("the stranger's spend counts against every purpose's total", near(st.spent["benchmark-a"].totalUsd, 0.5 * 1.05) && near(st.spent["benchmark-b"].totalUsd, 0.5 * 1.05), st.spent);
  // malformed entries
  const bad = await p.act("reconcile", { entries: [{ id: "has space", at: "x" }] });
  const none = await p.act("reconcile", {});
  r.check("a log row that cannot be read, or no rows at all, reconciles nothing (409)", bad.status === 409 && none.status === 409, [bad.json, none.json]);
  await p.stop();
}

r.section("P10. A session is bounded when it is opened");
{
  const p = await pilot();
  const tries = {
    "limit 4.01 USD (over the purpose's 4)": { limitUsd: 4.01 }, "limit 0": { limitUsd: 0 }, "limit negative": { limitUsd: -1 }, "limit as text": { limitUsd: "4" }, "limit null": { limitUsd: null }, "limit 1e308": { limitUsd: 1e308 },
    "181 minutes": { minutes: 181 }, "0 minutes": { minutes: 0 }, "1.5 minutes": { minutes: 1.5 }, "minutes as text": { minutes: "90" }, "no minutes": { minutes: undefined },
    "an unknown purpose": { purpose: "free" }, "purpose __proto__": { purpose: "__proto__" }, "purpose constructor": { purpose: "constructor" },
    "a malformed code": { code: "p1" }, "a code too long": { code: "P123" }, "no code": { code: undefined },
    "a benchmark purpose for a participant": { purpose: "benchmark-b" },
  };
  for (const [name, over] of Object.entries(tries)) {
    const o = await p.open(P1, over);
    r.check(`${name}: refused (${o.json?.refused})`, o.status === 409 && (await p.status()).sessions.length === 0, o.json);
  }
  const o1 = await p.open(P1, { minutes: 180 });
  const st = await p.status();
  r.check("a 180-minute session under a switch that ends in 2 hours ends with the switch", o1.status === 200 && st.sessions[0].expiresAt === st.window.until, { expiresAt: st.sessions[0].expiresAt, until: st.window.until });
  r.check("a second session for the same person while one is open: refused", err(await p.open(P1)) === "already-open");
  r.check("another person under a code in use: refused", err(await p.act("open", { email: P2, code: "P1", purpose: "pilot", minutes: 30 })) === "code-in-use");
  for (const [i, e] of ["b", "c", "d", "e"].entries()) await p.act("open", { email: `${e}@review.test`, code: `P${i + 2}`, purpose: "pilot", minutes: 30 });
  const sixth = await p.act("open", { email: "f@review.test", code: "P6", purpose: "pilot", minutes: 30 });
  r.check("a sixth participant: refused", sixth.status === 409 && sixth.json.refused === "too-many-people", sixth.json);
  await p.advance(2 * HOUR + 1000);
  const g = await p.propose(P1);
  r.check("past the switch's end time: refused, no call", g.status !== 200 && p.provider.calls.length === 0, err(g));
  await p.stop();
  // the pilot's own 21 days
  const q = await pilot();
  await q.open(P1);
  await q.advance(21 * 24 * HOUR + 1000);
  await q.deploy();
  const late = await q.open(P2);
  r.check("21 days after the first participant's session: the pilot has ended", late.status === 409 && late.json.refused === "pilot-ended", late.json);
  await q.stop();
}
r.done();
