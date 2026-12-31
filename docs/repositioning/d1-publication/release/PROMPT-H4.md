# H4: the pilot counts its requests, and pauses itself

You are adding automatic counting for the pilot's stop rule in `aestheticfunction/dspack-studio`: when busy or refused answers reach 10% over at least 20 requests in a session, generation pauses until the operator resumes it. It replaces a count by hand, which was missed in rehearsal. Start from `main` at `725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4`, on a branch of your own.

**Authorized:** implementation, local verification, one draft pull request, one CI run on the exact candidate. **Not authorized:** a merge, a deployment, a credential change, a change at Cloudflare, hosted AI, a session, a paid call, participants.

## Read first

The assessment is done and accepted. Do not repeat it.

- `docs/repositioning/d1-publication/functional/PRE-ACTIVATION-ASSESSMENT.md`, section 5: the mechanism, what counts, the tests.
- `docs/repositioning/d1-publication/functional/A6-DECISIONS.md`, section 57, **P-7** and **P-8**.
- `docs/repositioning/d1-publication/functional/PILOT-A-OPERATIONS.md`, sections 3 to 5 and 7. Its latest version is at `f223ae80` (`git fetch origin claude/charming-euler-ccsvyi`).
- `apps/composer/worker/pilot/ledger.mjs`, `worker.mjs` and `test/`.

## The mechanism

Two counts for each session, in the existing ledger, in a **new table** made with `CREATE TABLE IF NOT EXISTS`. The ledger's class does not change, so there is no migration and a rollback keeps working. At the threshold the ledger records a finding, `stop-rule:<code>`. **The pause that exists does the rest:** `stopped()` already stops generation while any finding stands.

| | |
|---|---|
| **Requests** | Each `POST /api/propose` from a person whose session is open, once, when it is answered: made, unusable, declined, failed, busy or refused |
| **Busy or refused** | The gateway busy (503 `busy`); this minute's limit (429 `rate-limited`); `paused`, once for each pause |
| **Neither** | No sign-in; no session; ended; revoked; off; malformed; any budget used up (P-8); the operator's acts |
| **One request is one** | The Worker's own second call is inside its request. A repair is a request. Pressing again is another |
| **The rule** | At least 20 requests, and busy or refused × 10 ≥ requests. In whole numbers |
| **Kept** | The session and the counts. No text, no time for each request, no address |
| **Resuming** | Only the operator, by name: `reconcile --accept stop-rule:P1`. The count starts again from zero |
| **Seen** | `status` gives, for each session, the requests, how many were busy or refused, and whether the rule applies. A new `watch` in the operator's script reads it every 15 seconds and announces a pause |

Counting and judging are one transaction in the ledger, like every other decision there.

## Settled here, where the assessment is silent

1. **The pause applies to `pilot` sessions only.** Benchmark sessions are counted and shown, but never paused by this rule: a pause halfway would leave a paid stage incomplete.
2. **`close` does not clear the finding.** A new session cannot open until the operator has named it. (P-7: only the operator resumes.)
3. **A request belongs to the session that was open when it arrived,** also if that session ends before the answer.
4. **Requests under way at the pause** finish, are settled at their cost and are counted. Their second call is refused, as `reserve` already does.
5. **Counting never changes an answer.** If the count cannot be written, the person still gets the answer that was made.
6. **The `paused` sentence must be true for both causes.** `worker/pilot/refusals.mjs` now says that "the cost of an earlier request is checked", which is false here. Reword that one sentence. Do **not** add a refusal code: codes are also listed in the page and the benchmark's harness.
7. **Rollback to a version without the count.** A standing finding still stops generation there, and that version cannot clear it. It counts nothing, but it cannot be on either, because hosted AI is shut down with `close` before every deployment. Show the first by test. Write both in the operator's guide.

## Scope

Paths are under `apps/composer/`: `worker/pilot/ledger.mjs`, `worker.mjs`, `refusals.mjs` (one sentence), `config.mjs` (the two numbers), `scripts/pilot-operator.mjs`, and their tests: `worker/pilot/test/pilot.test.mjs`, `controls.mjs`, `lib/pilot-deploy.test.mjs`. And `PILOT-A-OPERATIONS.md`, sections 3 to 5: the new command, the finding, and that **the tally sheet stays in use until this is deployed.**

**Not in scope:** `worker/propose.mjs` and `worker/index.mjs`, which the public site shares; `wrangler.composer-pilot.jsonc`; the deployment workflow and its checks; prices, budgets and the limit of 18 a minute; anything in `app/` or `packages/`; totals across sessions, charts or exports.

## Fail first

In the local runtime, with the existing harness. Keep the failing output.

| | Expected |
|---|---|
| 19 requests, 5 refused by the minute's limit | No pause |
| The 20th request, 2 refused in all | Pause |
| 20 with 1 refused, then a 21st refused (2 of 21) | No pause |
| Ten requests at once | Ten |
| Two at once, either of which would cross the threshold | One finding |
| Any budget refusal; a malformed request; no session; signed out | Not counted |
| Five presses while paused | One |
| A parse retry inside one request | One request |
| The finding accepted | Generation resumes, and the count starts at zero |
| `close`, then `open` with the finding standing | Refused as `paused` |
| Restart; deployment; rollback to the version without the count | The counts and the finding survive. The old version stays paused |
| A session that ends while its request is under way | Counted to that session |
| A benchmark session past the threshold | Counted and shown, not paused |
| The count cannot be written | The answer is unchanged |
| `watch`: a pause appears; `status` cannot be read | It announces each, and goes on. It never resumes anything |

The gateway's own busy answer already pauses everyone, because its cost is unknown. So reach the threshold with the minute's limit, and advance the test clock.

**Controls:** add one to `controls.mjs` for each rule above; every existing one must still be caught. The stored bytes hold no address, request or answer: extend the test that checks this.

## Accept when

1. All of that holds. A scripted session's `status` agrees with a count made by hand, and that count is in your record.
2. The existing pilot tests pass unchanged (91 in `worker/pilot` today, in 37 seconds), but for assertions on the one reworded sentence.
3. The spending rules are untouched: no limit, reservation, settlement or reconciliation result differs.
4. `pilot-deploy.test.mjs`, `hosted-ai-safety.test.mjs`, all other unit tests and the type checks pass, and nothing outside the scope changed.
5. Your record says what is only seen at the next authorized deployment: the new table appearing in the real ledger with its shutdown, sessions and spending unchanged.

## Working beside others

SW-1 and H3 are being implemented at the same time, and neither touches your files. H3's words already allow for these counts being kept.

Do not edit `A6-DECISIONS.md` or `ROADMAP.md`. In `PILOT-A-OPERATIONS.md` stay within sections 3 to 5: a later version of sections 2 and 7 waits on another branch. Write one record, `docs/repositioning/d1-publication/functional/REQUEST-COUNT.md`, with your evidence beside it.

If you can read gstack, pstack and tstack, read them as text and run nothing of theirs: pstack `tdd`, `principle-boundary-discipline`, `principle-make-operations-idempotent` and `principle-subtract-before-you-add`; gstack `review/gate-integrity`; tstack `full-stop`.

## Deliver, then stop

One draft pull request with the record, what failed first and the controls' output. If CI fails, keep its evidence and stop: no rerun and no correction without authorization. If it passes, stop for independent review.
