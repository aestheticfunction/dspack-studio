# Independent acceptance review: A7 hosted readiness (PR #207)

**Disposition: ACCEPT** (the implementation).

No defect was confirmed in the implementation: not in the pilot Worker (H-1 to H-6), the benchmark harness (H-7, B-1 to B-5), or the three reliability corrections. Four findings are confirmed in the records and documentation, each a matter of words to put right at closure with no change to code or tests; two of them (the owner's dispositions that are only in the archive, and one sentence about the credit balance) should be put right before the documents are relied on for operation. **Operational readiness is not established and is not claimed.** Cloudflare's real behaviour has not been exercised by anyone; the rehearsal of PILOT-A-OPERATIONS.md, section 9, is mandatory before any paid call, and a paid smoke test needs its own authorization.

Made on 29 December 2026, in one session, inside the four-hour timebox. `[run]`: done here, output kept under [outputs/](outputs/) or [ci/](ci/). `[read]`: from the code or a record. Nothing in the candidate was changed; GitHub CI was not rerun; nothing was merged, deployed, provisioned, activated or paid for; no model was called. Every provider in these probes is synthetic.

**What "accept" covers, and what it does not.** It is about the implementation in the candidate. It is not operational readiness, not permission to activate Pilot A or admit a participant, not a paid call, not public promotion of the experimental UI, and not a model choice. **Cloudflare's own behaviour was not exercised and is not verified by anything here**: every statement below about shutdown, rollback and version times is from the Workers runtime run locally. The rehearsal on Cloudflare (PILOT-A-OPERATIONS.md, section 9) stays mandatory before any paid call.

## 1. What was reviewed, and its identities

| | Stated | Found `[run]` |
|---|---|---|
| Pull request | #207 | Open, draft, not merged. Head branch `claude/charming-euler-ccsvyi` |
| Candidate | `fd2e5dc798987322b10d8248927ae68ad9889940` | The pull request's head is that commit. 21 commits, 281 files, +32,883 −160; outside `docs/`, 68 files, +7,006 −133 |
| Baseline `main` | `92c73fa24ad71c8b0edda37e137b8698c1d3bcd3` | `origin/main`, and the merge base |
| Tested merge | `4080684e` | `4080684ecbafd7ffb54b3f55bd88e4d3aaf19419`, parents `92c73fa2` and `fd2e5dc7`. **Its tree (`2f0c0dc2`) is the candidate's tree**, so what CI tested is the candidate, byte for byte |
| Passing CI | Run 52601665076, attempt 1 | `success` on head `fd2e5dc7`; its log's checkout line names `4080684e`. Jobs `test` (19:57 to 22:14 UTC) and `protocol-p0` passed; `production-hosted-ai-off` is skipped on a pull request, as designed |
| Production | Deployment `3d098044`, version `4c56ce41`, hosted AI off | Still that deployment, that version at 100%, `HOSTED_AI` "off". Section 7 |

All match. [outputs/integrity/01-identity.txt](outputs/integrity/01-identity.txt), [ci/runs.txt](ci/runs.txt).

**Read**, at the candidate: `functional/ROADMAP.md` (section 7.72), `functional/A6-DECISIONS.md` sections 49 to 54, the A7 assessment (`a7-model-access-assessment/A7-MODEL-ACCESS-ASSESSMENT.md`: sections 5.2, 5.4, 7.2, 11.2, 11.4, 12 to 15), `functional/A7-HOSTED-READINESS.md`, `functional/PILOT-A-OPERATIONS.md`, `a7-model-access-assessment/EVALUATION-PLAN.md` and `functional/A7-BENCHMARK-ADDENDUM.md`, `functional/A7-CORRECTIONS.md`, the D-11 texts (`docs/deployment.md` and the four places that repeat it), every file under `apps/composer/worker/pilot/` but the author's test bodies, the public Worker's diff, both Wrangler configurations, the deploy workflow and its guard, the operator script, and the H-5 page code. And the owner's archive `pr207-ci-history-evidence.zip` (SHA-256 `f99eac2b211d7c624ceda3f21ace31bf68da328d2c464ff00e6e1349dc0162e5`, 321 files), treated as data.

Skill packs: [skills.md](skills.md).

## 2. The owner's decisions, in the order they were taken

The archive's `DISPOSITIONS.md` was written over a day, and later entries supersede earlier ones. Read in order, with the candidate's own records beside it ([outputs/integrity/09-decisions-reconciled.md](outputs/integrity/09-decisions-reconciled.md)):

| | Position | Now |
|---|---|---|
| RO-2 | "Its cause remains unresolved", first in A8 (after run 52505885283, attempt 1) | **Superseded.** Later the same day the owner accepted the cause as established (a synchronization race in the test, inherited from `main`) and authorized the correction of that one test, `fd2e5dc7`. In the candidate: A6-DECISIONS 54 |
| Q2 | "A known, unexplained failure … assigned to A8"; then "a likely reading, not established" | **Superseded** by the read-only investigation: cause established, a race in the test's set-up, inherited from `main`. Corrected by `70b9ed31`. In the candidate: A6-DECISIONS 53 |
| Q2's correction | One local commit, "not pushed" | **Superseded**: one consolidated push of both corrections and exactly one new CI run. A6-DECISIONS 54 |
| The dashboard-only rollback limitation, as expanded | **Accepted solely as an unsupported shutdown procedure.** The authoritative shutdown is recorded durably in the ledger, including when no session is open | **Current. Only in the archive.** The candidate documents the wider exception as a fact (A7-CORRECTIONS 5; PILOT-A-OPERATIONS 7) and holds no decision on it |
| The rehearsal on Cloudflare | Mandatory before any paid model call; no cost | Current. In the candidate (A6-DECISIONS 52; PILOT-A-OPERATIONS 9) and in the archive |
| RO-2's proof | Semantic state accepted, not a rendered frame; the feedback observation to A8 | Current. A6-DECISIONS 54 |
| Q2 and RO-2 | Open until accepted, merged and verified | Current. This review is the first of those three |
| The new run | 52601665076 passed at 22:14:53 UTC; stopped at independent acceptance | Current. **Only in the archive** (the candidate was committed before the run) |
| Unchanged | The one-tab history exception accepted; SW-1 deferred; no merge, deployment, provisioning, activation, model cost, A8 or public promotion | Current |

Every place in the candidate that still states an earlier position carries a dated note beside it, with two exceptions that belong to closure: the acceptance of the wider exception is not in the repository, and A6-DECISIONS 53 ("neither a push nor a CI run is authorized") has no forward note to section 54 (finding R-1).

## 3. H-1 to H-7 and D-11: the pilot Worker

### 3.1 How it was probed

`[run]` The shipped entry (`worker/pilot/index.mjs`) and everything it imports, **unmodified**, bundled and run in the Workers runtime (workerd, through miniflare), behind this review's own wrapper: its own signing keys and tokens, its own synthetic provider in place of the AI binding, its own clock offset, and a way to give the Worker and the ledger different versions. Not the author's harness, and not the author's tests. [probes/pilot/](probes/pilot/); outputs in [outputs/pilot/](outputs/pilot/).

| Probe | Checks | Result |
|---|---|---|
| A. Authorization and isolation (`auth.mjs`) | 122 | 122 passed |
| S. Shutdown and rollback (`shutdown.mjs`) | 71 | 71 passed |
| P. Spending (`spend.mjs`) | 100 | 100 passed |
| C. The deploy guard against tampered configurations (`config-tamper.mjs`) | 50 | 50 passed |
| V. The local runtime's own version-metadata binding (`runtime-metadata.mjs`) | 3 | 3 passed; **not evidence of Cloudflare's deployed behaviour** |
| The probes' own power: eight shipped rules removed, one at a time | 8 | 8 caught ([outputs/pilot/probe-controls.txt](outputs/pilot/probe-controls.txt)) |

The eight: the token's type check, its audience check, the hostname check, "uploaded after the shutdown", `close` recording the shutdown, the revocation check, the budget check, and the pause for a held call. Each removal made the probe that covers it fail.

This review's probes failed on their first runs 13, 1, 5 and 1 times. Every one was a fault of the probe (section 9), found by suspecting the observation first. None was a fault of the candidate.

### 3.2 Authorization and isolation (H-1, H-3, H-6)

`[run]`, [outputs/pilot/auth.txt](outputs/pilot/auth.txt):

| Asked | Tried | Result |
|---|---|---|
| Token validation, server side | 33 kinds of bad token on `/api/propose`, `/api/models` and the page: none, garbage, `alg: none`, HS256 signed with the public key, the modulus or an empty secret, a stranger's key, an embedded `jwk` or `jku`, an altered payload, a truncated signature, wrong or missing issuer or audience, expired, no `exp`, `iat` or `sub`, `nbf` in the future, a service token, no `type`, a `common_name`, no, array or invalid email, over 8,192 characters | Each: 401, **no provider call, nothing reserved**. A token in a cookie, a Bearer header or an identity header alone: 401 |
| Other ways in | Other hosts, `http`, `localhost`; path variants (case, encoding, dot segments); other methods | 404 everywhere off the pilot's host; a path variant reaches the page or 404, never generation; 405 |
| The operator's acts | From a participant; without the script's header; with a GET or a non-JSON body; a service token carrying the operator's address; a look-alike address | 404; 400 with nothing recorded; 401; 404 |
| Missing configuration | `ACCESS_ISSUER` or `ACCESS_AUD` absent or malformed; no `PILOT_OPERATOR`; no AI binding; an unlisted model; the shared gateway; `HOSTED_AI` variants | 503 for everyone with no key fetched; nobody is the operator; hosted AI off |
| The key set | Unreachable, empty, a stranger's | 401 |
| **Revocation with a still-valid token** | A 24-hour token, valid as a signature, after `revoke` | **Refused `revoked`, no call.** It survives a deploy and a day, ends no other person's session and records no shutdown |
| Denied requests and money | Eight denied requests of different kinds | 0 provider calls, 0 spend in the ledger |

Two things are as designed and worth knowing: a token whose audience is a list that contains the application's is accepted; and a revoked person is still served the page, because `revoke` withdraws generation and Access withdraws the page (PILOT-A-OPERATIONS 6 gives the order: `revoke`, then Access).

**The deployment boundary** `[run]` ([outputs/pilot/config-tamper.txt](outputs/pilot/config-tamper.txt), [outputs/integrity/06-public-worker-module-graph.txt](outputs/integrity/06-public-worker-module-graph.txt), [07-isolation-strings.txt](outputs/integrity/07-isolation-strings.txt)):

- `check-pilot-deploy.mjs` compares the pilot configuration by exact equality. It refused each of 37 single changes: the switch on, another model or gateway, an extra variable, `workers.dev`, previews, another route, another entry or name, logs, `keep_vars`, no version metadata, an extra binding (a secrets-store "management credential" among them), a cron, an `env` section, a migration that deletes the ledger. And each of 8 changes to the two public configurations.
- The public configuration has no Durable Object, no version metadata, no pilot variable, and `HOSTED_AI` off. The public Worker's entry imports `./propose.mjs` and nothing under `pilot/`.
- **No Cloudflare management credential is in the pilot Worker**: its modules name no Cloudflare API host, token or account, make no outbound request of their own but the Access key set and the AI binding, and write no log line. The deploy token is a GitHub environment secret used by the workflow, not a Worker binding.
- The pilot's server strings are in none of the three built artifacts. The H-5 client code is in the experimental and local-only artifacts only; every H-5 line is behind `NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"`.
- The deploy workflow `[read]`: `workflow_dispatch` only, a typed confirmation, `refs/heads/main` only, environment `composer-pilot`, its own secret, refuses without Access in front, deploys with the switch off. **It is not registered on GitHub yet** (it exists only on the candidate) and has never run.

**H-5, what a participant reads** `[read]` and CI: the page shows the Worker's words only for a closed list of codes, which equals the Worker's own list (the Worker's `invalid-request` is not for a person; the page's `declined` is the model's own refusal). The page tests of `e2e/composer-a7-hosted.spec.ts` passed in CI's exact-tree run, and here on a clean-checkout experimental build: 24 of 24, at both A2UI versions ([outputs/pilot/h5-page-spec.txt](outputs/pilot/h5-page-spec.txt)). That is the author's spec with the Worker's own refusals imported; this review wrote no page probe of its own for H-5.

### 3.3 Shutdown and rollback (H-2, H-3)

`[run]`, [outputs/pilot/shutdown.txt](outputs/pilot/shutdown.txt). **Synthetic: the local runtime, with version times this review supplied.**

| Asked | Result |
|---|---|
| Close with sessions active | Sessions end; the shutdown is recorded; generation and `open` are refused |
| **Close with no session open** | **The shutdown is recorded.** `open` is refused `shut-down`, also after the on-version is restored inside its window, and 30 minutes later |
| Revoke one person; close one person's session by code | Nothing else is shut down. A malformed, numeric, empty or null code does not fall through to a full shutdown |
| Restore an older on-version inside its original window, after `close` | Off. No session can be opened; no call is sent |
| Version times | 18 absent or malformed forms: off. Relative to a shutdown: one hour older, one millisecond older and **equal**: refused. One millisecond newer: allowed (a new upload is how hosted AI is turned on again). The same millisecond with later nanoseconds: refused |
| Observed off-versions, overlapping versions | A Worker on an old on-version with the ledger on the new one; a Worker off with the ledger on; a Worker with no metadata; an older off-version seen: each fails closed |
| A request in flight at shutdown | Settled at its real cost, not erased. Its retry after an unparseable answer is not sent. One that fails keeps its whole reservation and pauses. Spending survives the shutdown, and `end` is final |
| With a session open, the switch off | A shutdown: at the next request, and by the ledger's own alarm with nobody asking (65 s of real time) |
| **The unsupported procedure** (dashboard-only, no session open, then the on-version restored) | **Reproduced as documented**: the ledger records nothing, and the operator can open a session on the restored version. This is the accepted limitation (L-1), not a defect |

**"An older version must not override a durably recorded shutdown": holds in every case tried**, given one assumption that this review cannot test: that a restored version reports its *original* upload time. `runtime-metadata.mjs` shows the dependence plainly. The local runtime gives a restarted Worker a new time, and with a new time the same configuration counts again after `close`. So the property rests on what Cloudflare reports for a rolled-back version. Rows 1, 2 and 7 of the rehearsal check exactly that, and the runbook says to stop if they do not hold. **Until that rehearsal is done on Cloudflare, the shutdown is verified in a synthetic runtime only** (P-1).

One observation (O-2): if `close` is asked through a Worker whose version is dated ahead of the ledger's clock while the ledger still runs the previous version, the shutdown is dated before that version, which then still counts. The operator script notices and says so ("NOT SHUT DOWN", exit 1), and PILOT-A-OPERATIONS 7 says to repeat `close`. Verified here; it depends on the operator using the script and reading its answer.

### 3.4 Spending (H-4)

`[run]`, [outputs/pilot/spend.txt](outputs/pilot/spend.txt):

| Asked | Result |
|---|---|
| Conservative reservation | The reservation equals this review's own bound, computed apart, for ASCII, multi-byte, normalization-growing, multi-turn and over-context requests. Sent with `max_tokens` 8,192, gateway `composer-pilot-a`, no cache, one attempt, the call's id as metadata |
| Every approved limit | A walk over four UTC days with 116 worst-case calls (0.258048 USD each) met `session-budget`, `participant-budget`, `day-budget` and `pilot-budget` in turn. No limit was exceeded at any step. The ledger's total equalled this review's sum (29.933568 USD), then seven small requests reached `pilot-budget` at 29.959293 of 30. The benchmark's purposes are counted apart |
| Concurrency and oversubscription | 40 worst-case requests at once against 1 USD: exactly 3 sent. 30 at once against the rate limit: exactly 18 start, 12 are refused and cost nothing |
| Provider failures and bad usage | 23 kinds of answer (rejections; usage missing, zero, negative, fractional or text; other names for usage; more input or output than reserved; no, empty, another or a look-alike model; cache, server-tool or priority billing; answers that are not objects): each **held at its whole reservation or more, everyone paused, the next request and a new session refused with no call** |
| Retries and repairs | The retry of an unparseable answer is a second reservation, and is refused when it does not fit |
| Timeouts | A real 45 s timeout: held; the late answer changes nothing. A call that never settles pauses after 45 s + 30 s |
| **A pause cannot clear itself** | Not by time, a deploy, closing the session, an empty `reconcile`, a wrong name, a participant's attempt, or a day. Only by the operator naming the finding, which is then counted at the whole reservation |
| Reconciliation | Matched; cost differs; a log row the ledger never made; a later "better" log does not clear a finding; an accepted call counts at the most it can have cost; unreadable rows reconcile nothing |
| Shutdown and cost | Spending and holds survive `close`, a deploy and `end` |

**What is and is not a ceiling** `[read]`. The pilot's documents say it correctly: the ledger is the limit; the gateway's rate limit bounds pace and not money; the gateway's spend rule is "configured, never seen to act" and "never the limit"; the per-client limiter is "not a limit"; estimated cost is a bound, with what was measured reported apart. D-11 as decided (the "hard gateway limit" and per-client limiting) is corrected in `docs/deployment.md` and the four places that repeated it. **One sentence falls short** (finding R-2): the same table in `docs/deployment.md`, new in this increment, calls the credit balance with top-up off "A real end, for everything on the account at once". The assessment itself says of it "a ceiling by construction, not seen to act", and that Cloudflare says a balance "may go negative" and is then charged to the card. The pilot's runbook does not rely on the credit balance at all.

A residual that is by design and should be said once (O-5): the limits hold on the assumption that a call cannot cost more than its reservation. If a provider ever billed more, the ledger counts the excess and stops everything; it cannot have prevented it. Only a real call can show that the bound holds (P-3).

### 3.5 What the operator can see, and what the runbook says

`[run]` and `[read]`. `status` shows whether hosted AI is on and why not, the version's time as the Worker and the ledger each see it, the shutdown, each session with its spend against its limit, the day's and the pilot's totals, a pause with each finding by name, and who is revoked. What it does not show (O-1): **refusals are not counted or recorded anywhere**, so the stop rule in the assessment's runbook ("busy or refused answers at 10% over at least 20 requests") cannot be read from it (`a7-model-access-assessment/RUNBOOK.md`); and a person's remaining budget across sessions has to be added up by hand.

PILOT-A-OPERATIONS.md agrees with what the code does in every place checked: the dashboard-only switch-off is headed **"Unsupported"** and listed under "Two things that are not a shutdown"; "Containment is not a shutdown"; the rehearsal is "Mandatory" and "before any paid call"; "The Worker holds no Cloudflare credential"; the last 0.26 USD or so of each limit is unusable; the dearest single call is 2.37 USD (both checked by arithmetic). The six conditions the owner set for the accepted exception (A6-DECISIONS 52.2) are met in the documents and the code.

**What still needs the real thing:**

| Control | Shown here | Needs |
|---|---|---|
| A restored version keeps its original upload time; saving a setting makes a new version; the format of the time | Synthetic only | **The no-cost rehearsal** (rows 1, 2, 7) |
| The ledger's once-a-minute check with nobody asking | The local runtime's alarm | The no-cost rehearsal (row 9) |
| Access puts its signed token on every request to the Worker, with the issuer and audience the Worker is given; an ended sign-in arrives as a redirect | Tokens this review signed | No-cost: the first sign-in after provisioning |
| The route sends the pilot's hostname to the pilot Worker only (today the zone's wildcard sends it elsewhere, and it answers 522 or 523) | Configuration read | No-cost: after the first deploy |
| The GitHub environment's protection (required reviewer, `main` only) | Not readable from here (G-2) | No-cost: confirm in GitHub's settings |
| A real call costs no more than its reservation; the provider reports usage and the served model in the form the ledger accepts; Cloudflare's 5% | Synthetic answers | **A separately authorized paid smoke test** |
| The gateway's log carries the call's id, so `reconcile` can join it | Synthetic log rows | The paid smoke test |
| A call still settles when the browser has gone | The local runtime | The paid smoke test, or a no-cost check if one can be arranged |
| The gateway's own budget and rate limit | Not exercised | Not relied on; "a second line" |

## 4. Benchmark readiness (H-7, B-1 to B-5)

`[run]`, on the harness's synthetic stub with every network call refused by a preloaded sentinel. [outputs/benchmark/](outputs/benchmark/) (`00-INDEX.txt` says what each file is); [probes/benchmark/](probes/benchmark/).

| Asked | Result |
|---|---|
| Stage A and B scope and ceilings | Arms H0, H1, H2; stages a and b; ceilings 10 and 9 USD, 19 in all; 195 and 130 builds. Stage c, H3, `--model`, `--ceiling`, `--reference`, `--prompt` and a sixth repetition are refused |
| Eligibility and usage accounting | The author's 117 tests pass. Of 19 kinds of reply, every one that does not prove its cost is counted at its reservation or more, stops the run and is never sent again |
| Unanswered against answered without usage (B-1) | Unanswered: a failed build at the whole reservation, integrity still met. Answered without usage, or by another model: integrity not met |
| Failed builds, blocked refinements, both denominators (B-2) | This review's own recomputation of nine evidence sets: 382 figures the same, 0 different. 33 hand-made cases at the rules' limits decide as the plan says, one rate passing while the other fails among them |
| The expected refusal (B-3) | Met at 4 of 5 declined, not at 3 of 5. S5 is in neither valid rate; its cost counts; it is not on the sheet |
| Interrupted runs and retries (B-4) | A killed run, a ceiling, a STOP file and a missing arm each leave "INCOMPLETE: NOT A COMPARISON" with no verdict. A build cut off after spending is failed and never resent. Only the Worker's rate limit, which acts before any call, is waited out |
| R3 and usefulness (B-5) | A case where R3 does not apply leaves the usefulness rate, and stays in the valid rate and the cost |
| The blinded sheet from a clean checkout | An untouched second checkout made a 116-screen sheet, the same bytes, no tracked file changed. Nothing the rater is given names an arm, model, build or repetition. The page makes no request off the disk |
| Premature unblinding | A second sheet and a different set of ratings are refused. **Procedural beyond that**: the key is a plain file beside the rater's folder, and deleting the kept ratings by hand lets another set in (O-3) |
| Cost, intervals, evidence, reproducibility | Two stub runs are the same but for times. The addendum's worked example and its t values reproduce. Rule codes, repair messages, both A2UI versions, the served model and tokens are kept, and every reservation is written before its settlement |
| **No paid call by itself** | 25 refused commands opened no socket. With every local condition met and a fake pilot in seven states, 0 spending requests. The enforcing gate is the Worker's ledger: `--paid` needs an operator's session with purpose `benchmark-a` or `-b`, which only the operator can open, on a pilot that does not exist. Prices are imported from the Worker's `cost.mjs`; there is no second table |

No hosted model was selected, Stage C was not run, and nothing was added to the benchmark's scope.

Four observations for the owner to settle **before a paid stage is authorized**, none a defect against the plan as decided (O-3): repeating the command after a ceiling cut a build off fails one more build and spends one more planning call each time (bounded by the ceiling; the stage is already incomplete for good); integrity faults in the *baseline* arm lower the baseline's valid rate while the candidate is still decided, and the plan's integrity rule is written for the candidate only; a call nobody answered stops the run under the label `usage-missing`, though its counts are right; and on this review's own made-up arm the 95% interval held the true cost in 91 to 94% of stages, less with rare large unanswered calls (not compared with the addendum's own table).

## 5. The three reliability corrections

**Demonstrated and inferred.** For each of the three, a mechanism is demonstrated here under controlled conditions and gives CI's failure exactly. That the mechanism is what happened in a particular CI run is inferred: no CI run was instrumented to show it.

### 5.1 Two restores at once (`915ebc79`)

`[run]`, on two builds side by side: the candidate, and the candidate with the commit's three source files put back (`outputs/restore/negative-control.applied.diff`). [outputs/restore/](outputs/restore/) (`INDEX.txt`), [probes/restore/](probes/restore/).

| Asked | Result |
|---|---|
| Concurrent restores and Finish restoring, with the interleaving controlled | Tab A's opening write is held back 2.5 s after its read, and tab B restores inside that window: the same file, different files, and Finish restoring. **Candidate: 9 of 9, both listed, both opened, every content key there, each project saved back equal to its file. Without the correction: 9 of 9 lose B's project, though B had said "Restored"** |
| The tightest handoff | A's opening queues behind B's adding and gets the lock about 2 ms after B's write: 15 of 15, A's opening is written from a list that already holds B's project |
| Nothing arranged, 2 and 3 tabs | Candidate: 80 of 80 rounds whole (200 restores listed and opened, no duplicate or torn entry, no journal left). Without the correction: 79 of 80, one natural loss |
| The lock boundary | Two synchronous bodies only are held under the list's lock: the adding, and the opening. A restoring tab makes exactly two writes of the list, both held |
| Fresh reads | The opening's read and write are consecutive statements inside the hold; nothing read before the lock was asked for is written |
| Re-entry and deadlock | Three shapes of request only: a restore's own lock "if available" with nothing held; the list's lock holding one restore's lock, or nothing. No holder of the list's lock asks for any lock, so there is one order and no cycle. No lock was left held or pending after any round |
| The holder goes away | A tab holding the list's lock is closed: the waiting restore then adds and opens (3 of 3). A tab is closed while its restore waits: the other tab's Finish restoring completes it, whole (3 of 3) |
| The original regression test | `e2e/composer-a6-3b-tabs.spec.ts` and its helpers are the same files as on `main` (identical blob ids) |
| The new deterministic test detects removal | `composer-a6-3b-opening.spec.ts`, unchanged: 5 of 5 pass on the candidate; **5 of 5 fail without the correction, each at its own assertion** |

**Demonstrated:** the defect exists without the correction and is gone with it. **Inferred:** that it is what failed in CI run 52419476652. The author's record says "strongly supported and not proven", and that stands.

Two things the correction rests on or leaves, neither new: that a read made holding a Web Lock sees what the previous holder wrote from another process is **observed** on this Chromium build (0 of 20,500 raw appends lost under a lock, against 9,774 lost without one), and is not promised by the specifications (G-5); and there is no timeout on the wait for the list's lock, so anything on the origin that kept that lock name would leave a restore saying "Restoring…" (O-8).

**Other writers of the project list are still unlocked**: create, rename, ordinary open (every page load reopens the last project), duplicate and remove (`outputs/restore/project-list-writers-inventory.txt`). They can still drop a project another tab has just listed. That is SW-1, deferred by the owner (L-3); the correction does not claim otherwise.

### 5.2 Q2 (`70b9ed31`)

`[run]`, [outputs/q2-ro2/](outputs/q2-ro2/) (`README.txt`), [probes/q2-ro2/](probes/q2-ro2/).

- **The change** `[read]`: four lines in `e2e/confirmations.ts`, two comments and two `toBeFocused()` waits. Each waits for focus the application gives by its own code (the outline's heading, two frames after the outline opens; the data fields' Add button). Those application paths and the test file before the correction are the same as on `main`. No press, geometry, coverage, timeout, threshold or assertion is added, removed or changed, and CI's total is the same (2,317 passed and 1 failed before; 2,318 after).
- **Original against corrected, with animation frames held 800 ms after the outline opens:** the original set-up fails 6 of 6 with none of its six places pressed; the corrected set-up passes 6 of 6. The induced diagnosis equals CI attempt 2's field for field (the panel at 0 of 1,479 in 695, the focus on the heading, the control at 1,500 px). The second wait is justified in the same way: "A data field's Remove", pinched to 2, fails 2 of 2 and then passes 2 of 2. Every test that uses either changed set-up: 64 of 64.
- **Negative controls on the corrected test:** the heading never focused, fails 2 of 2 at the new wait; the heading focused again 1.5 s later, fails 2 of 2; "Discard" covered, fails 2 of 2 with "COVERED" at all six places.
- **What the corrected test no longer sees:** the heading focused once, 1.2 s late, now passes (the original failed it). The wait absorbs one late focus of up to 5 s. Focus timing is not what Q2 tests, and the original caught it only by accident. Stated so that it is known, not as a weakening of a requirement.
- One attempt was inconclusive and is kept as that: slowing the processor six times failed three runs at page load, which was the probe's doing.

**Demonstrated:** a late focus by the application undoes the set-up's scroll and gives CI's failure exactly. **Inferred:** that this happened in attempt 2.

**For A8, retained and not resolved** (O-7): a scroll made by script just after the outline opens is put back to the top with the heading focused, also without the test's own `blur()`; a wheel scroll or Tab is kept. Whether assistive technology's scrolling is undone in the same way is to be assessed on real devices.

### 5.3 RO-2 (`fd2e5dc7`)

- **The change** `[read]`: one test body, `e2e/composer-v6d.spec.ts:102`. The watcher's readiness is a real handshake: the awaited call returns only after the observer is attached and has looked once, and Enter is pressed after that. The words and `aria-disabled` are read in the same call at each change, so "Checking…" is seen together with the unavailable state. The focus assertion, the 1,500 ms window, the focus read at each frame and the three final-state assertions are as they were. No retry or timeout is added, and the application is untouched.
- **Original against corrected** `[run]`:

| Condition | Original | Corrected |
|---|---|---|
| The runner's call delivered 100 ms late | 30 of 30 fail, `Received: ["Ask again"]`, as in CI | 30 of 30 pass |
| Frames held 400 ms from the button's focus | 3 of 20 fail | 30 of 30 pass |
| Nothing arranged, 30 runs at each A2UI version, on a machine loaded by this review's other work | 2 of 60 fail, both at 1.0, CI's message | 60 of 60 pass |

- The checking state lasted 10.8 to 38.3 ms here. The whole corrected spec: 44 of 44.
- **Negative controls**, four faulty builds, each failing the corrected test 2 of 2: never says "Checking…" (the words assertion); says it without being marked unavailable (the words assertion); never returns after a press (the final state); a press takes the focus away (the focus assertion).
- **What it proves:** that the page held "Checking…" and `aria-disabled="true"` at the same instant, with the button focused at every sampled frame. **Not that a frame painted it.** The owner accepted that (L-2), and the test's comment and the records say exactly that.

**Demonstrated:** a late runner makes the original test miss a state that is really there. **Inferred:** that this is what happened in each of the seven recorded occurrences; none is proven one by one, as the commit says.

**For A8, not resolved by this correction** (O-7): whether a person notices a checking state this brief, and that nothing announces the end of asking when the results are unchanged. No candidate record presents it as resolved.

## 6. Integrity, regression and evidence

`[run]`, [outputs/integrity/](outputs/integrity/) (`README.txt` says what each file is) and [ci/](ci/).

| Asked | Result |
|---|---|
| Candidate and tested merge | The merge's tree is the candidate's tree (section 1) |
| The four CI attempts | 52419476652/1 (head `920f611d`): failed, the concurrent restore, `composer-a6-3b-tabs.spec.ts:121`. 52505885283/1 (head `eeebc8e1`): failed, RO-2, `composer-v6d.spec.ts:102`, A2UI 1.0. 52505885283/2 (same head): failed, Q2, `composer-confirmations.spec.ts:142`, A2UI 1.0. 52601665076/1 (head `fd2e5dc7`): **passed, all 24 steps, no retry, nothing flaky**. Each failed at step 20 with exactly one test. [ci/runs.txt](ci/runs.txt) |
| The passing run's counts | 4,946 unit tests (3 skipped, as on `main`); S3 interoperability 4 of 4; page tests 111, 294, 91, 2,318 (5 skipped), 97, 10. Against `main`'s run nothing went down and no skip was added: unit 4,691 to 4,946, experimental 2,299 to 2,318. `ci.yml` is byte-identical |
| Failure logs, artifacts, investigations | All seven job logs downloaded from GitHub are byte-identical to the archive's. The three failure artifacts equal GitHub's digests. The archive's three manifests verify: 320 of 320, 9 of 9, 13 of 13 |
| Checksum manifests in the candidate | 98 of 99 verify in full (9,151 lines). **The one exception is inherited**: `a6-2-evidence/main-ci-failure/SHA256SUMS` names `production/prod-specs.log`, which was never committed. It is identical on `main` |
| Clean-checkout builds and guards | Contracts, default, experimental and local-only builds exit 0. The four guards pass. Type checks of composer and block-bench exit 0. Composer's unit tests: 2,641 passed and 5 timed out at 5,000 ms on this machine at load 10; the two files concerned, alone, 104 of 104 (O-6) |
| The default artifact | 30 files, 3,825,158 bytes on `main` and on the candidate, the same code and strings. **Three file names and two module numbers differ, and they differ because of this increment**, not "with every build" as A7-CORRECTIONS says (R-3). Nothing is deployed from it by this increment |
| Experimental and local-only isolation | Section 3.2 |
| Scope | 281 paths: 41 source, 19 test, 1 workflow, 6 configuration, 1 README, 213 documentation and evidence. No skip, focus, `fixme`, pragma or `continue-on-error`. Two pre-existing test files change: `e2e/composer-v6d.spec.ts` (RO-2) and `e2e/confirmations.ts` (Q2) |
| Accepted limitations and decisions | Section 2 |
| No charge, provisioning, activation or deployment | Section 7 |

## 7. Production and Cloudflare, read only

`[run]`, by GET only. [outputs/integrity/10-*.txt](outputs/integrity/), [11-*.txt](outputs/integrity/). The account id appears nowhere in this folder.

- The same four Workers as before. **No pilot Worker, no Durable Object namespace, no `composer-pilot-a` gateway, no Access application for the pilot, no DNS record for it.**
- The public Worker: deployment `3d098044`, version `4c56ce41` at 100%, `HOSTED_AI` "off". The repository's own verifier, configuration only, agrees.
- The gateway's log still holds 2,344 rows, the newest of 25 November. December's usage is empty. The credit is 4,275.17 cents, as recorded on 28 December. **Nothing was spent.**
- The pilot's deploy workflow is not registered; there are no dispatches and no deployment records since October.
- Production serves 29 of 29 files identical to the closure's record. `/api/models` answers `{"models":["scripted"]}`; `GET /api/propose` is 405.

Two things an owner should not be surprised by (O-4). Workers Builds uploaded versions of the **public** Worker from the candidate's branch on each push (not deployed, previews off, hosted AI off), and the bot's comment on the pull request calls that "Deployment successful". Pushing this review's branch does the same. And `pilot.aesthetic-function.com` already resolves, through the zone's wildcard, to something that is not the pilot (522 or 523 today), which is why the runbook puts Access in front before the Worker exists.

## 8. Findings

Blocks: **I** implementation acceptance; **O** operational readiness; **A** Pilot A activation (a participant, or any paid call); **P** public promotion of the experimental UI. "At closure" means: to be put right in the closure commit, with no change to code or tests.

### 8.1 Confirmed defects

**In the implementation: none.**

In the records and documentation, each a matter of words:

| | Finding | I | O | A | P |
|---|---|---|---|---|---|
| R-1 | The owner's acceptance of the wider dashboard-only exception, and the passing run, are only in the archive; A6-DECISIONS 53 has no forward note to 54. A reader of the repository alone finds a wider exception than section 52 accepted and no decision on it. Known to the owner, who said the dispositions are not yet committed; listed so that closure does not miss it | No | **Yes, until committed** (at closure) | Yes, through O | No |
| R-2 | `docs/deployment.md` calls the credit balance "A real end" with no qualification. It has not been seen to act, and Cloudflare says a balance may go negative | No | **Yes, until qualified** (at closure; one sentence) | Yes, through O | No |
| R-3 | A7-CORRECTIONS (sections 1 and 7) says the public artifact differs from `main`'s only in "names that change with every build". The code and strings are the same; three file names and two module numbers change with this increment. Nothing is deployed by it; after a later public deploy from `main`, those three names will differ from the closure's record of what production serves, and that is to be expected then | No | No | No | No. To be worded correctly at closure |
| R-4 | A7-CORRECTIONS 9.2 says RO-2 "never failed naturally". Here, on a machine loaded by this review's other work, the original failed 2 of 60 with nothing arranged for it, with CI's message. This supports the cause | No | No | No | No |

### 8.2 Verification gaps

| | Gap | I | O | A | P |
|---|---|---|---|---|---|
| G-1 | **Cloudflare's real behaviour is unverified**: version times across a rollback, the alarm, Access's token on requests, the route, the gateway's log. Everything here is the local runtime | No (by the owner's instruction, if the implementation is sound; it is) | **Yes** | **Yes** | No |
| G-2 | The `composer-pilot` GitHub environment's protection could not be read from here | No | Yes | Yes | No |
| G-3 | No real provider answered. That a call costs no more than its reservation, and that real usage and model names have the accepted form, is shown on synthetic answers only | No | No | **Yes: the paid smoke test, separately authorized** | No |
| G-4 | Not repeated here: the author's 86 negative controls and the benchmark's controls; `wrangler deploy --dry-run` (no Wrangler was run at all); the full CI suite (by instruction); other workspaces' unit tests; the verifier's request-making modes; the addendum's coverage table; the full confirmations file locally (CI's exact-tree run covers it); the author's own way of slowing the runner (this review used its own); more than three tabs restoring at once; a page probe of this review's own for H-5 (the author's spec was run) | No | No | No | No |
| G-5 | One machine, Chromium on Linux; no Safari, Firefox or iOS. That a read under a Web Lock sees the previous holder's write is observed on this one browser build and is not promised by the specifications. `main` was not built for Q2 and RO-2: "inherited from `main`" rests on identical files. A renderer killed in the middle of an opening was reasoned about, not shown | No | No | No | **Yes**: other browsers and real devices are A8's |
| G-6 | Blinding against a model's recognisable style cannot be tested on a stub that answers every arm alike | No | No | Before a paid benchmark stage only | No |

### 8.3 Explicitly accepted limitations

Verified as documented; not reopened. None blocks implementation acceptance.

| | Limitation | Accepted by | Bears on |
|---|---|---|---|
| L-1 | Turning the switch off in the dashboard alone is not a shutdown. With no session open the ledger records nothing, and a restored on-version can have a session opened on it by the operator. Reproduced | The owner, solely as an unsupported procedure (archive; R-1) | O: the operator must use `close` |
| L-2 | RO-2's test proves what the button says and is, not that a frame showed it | The owner, A6-DECISIONS 54 | Nothing; the perceptibility question is O-7 |
| L-3 | Other unlocked writers of the project list, and stale writes in general (SW-1) | The owner, deferred | **P**: required before unsupervised use |
| L-4 | The one-tab browser-history exception, with the reload requirement | The owner, A6-DECISIONS 49 | P |
| L-5 | Any participant's unproven call pauses everyone until the operator reconciles; the last 0.26 USD or so of each limit cannot be used | The owner, A6-DECISIONS 51 | Nothing; the operator must be present |
| L-6 | The benchmark: one rater; an unfinished arm leaves the whole stage undecided; the interval cannot show the chance of unanswered calls | The owner, the addendum | Nothing |
| L-7 | The inherited checksum exception in `a6-2-evidence/main-ci-failure/` | Earlier closures | Nothing |

### 8.4 Unresolved observations

None blocks implementation acceptance.

| | Observation | O | A | P |
|---|---|---|---|---|
| O-1 | `status` has no count or record of refusals, so the runbook's 10% stop rule cannot be read from it; a person's remaining budget is added up by hand | To settle: how the facilitator counts refusals | No | No |
| O-2 | `close` through a Worker dated ahead of the ledger's clock is not a shutdown until repeated; the script says so | Covered by the script and the runbook | No | No |
| O-3 | The benchmark: ceiling re-runs; faults in the baseline arm; the `usage-missing` label; unblinding is procedural; the interval's coverage; a paid run pointed at a synthetic directory is refused by an exception, after the pilot check, with nothing sent | No | Before a paid benchmark stage | No |
| O-4 | Workers Builds uploads a version of the public Worker for every branch push, and reports it as a deployment; the pilot's hostname already resolves through the wildcard | Know it; the runbook says not to connect Workers Builds to the pilot | No | No |
| O-5 | The limits hold on the assumption that a call cannot cost more than its reservation | No | G-3 | No |
| O-6 | Timing margins: five composer unit tests timed out at 5,000 ms here under load and passed alone; the new reconciliation test took 2.9 s of its 5 s in CI | No | No | No |
| O-7 | **For A8, not resolved by the test corrections**: a scroll made by assistive technology just after a journey's outline opens may be undone (Q2); the short checking state may not be noticed, and nothing announces that asking has finished when the results are unchanged (RO-2) | No | No (supervised) | **Yes: A8, on real devices and with screen readers** |
| O-8 | The restore: no timeout on the wait for the project list's lock; the opening writes through a path that drops a list entry this build does not recognize and swallows a failed write, where the adding does neither. Both older than this increment | No | No | With SW-1 |

### 8.5 Mandatory operational prerequisites

None blocks implementation acceptance. Each blocks what it names.

| | Prerequisite | Blocks |
|---|---|---|
| P-1 | **The rehearsal on Cloudflare itself** (PILOT-A-OPERATIONS 9), all ten rows, at no cost. If any row does not hold: stop, and the owner decides | Any paid call; activation |
| P-2 | Provisioning, in the owner's hands and separately authorized: the gateway, Access before the Worker, the GitHub environment with its protection confirmed (G-2), the first deploy, the Worker's three settings | Operational readiness |
| P-3 | A paid smoke test, separately authorized: one call, to show G-3 and the gateway-log join | Activation |
| P-4 | Closure: commit the archive's dispositions and the passing run; put R-1 to R-4 right | Operational readiness; closing Q2 and RO-2 |
| P-5 | The benchmark: the owner's authorization by stage (D-5), an operator's session, O-3 settled. The model decision (D-6) stays with the owner; Stage C and H3 stay unauthorized | Any paid benchmark stage |
| P-6 | Public promotion: SW-1 and the readiness conditions already set; A8 | Public promotion. Untouched by this increment |

## 9. What was not completed, and this review's own faults

**Not completed:** G-4 and G-5 above. Nothing else in the brief was skipped. The review took about an hour of its four hours.

**Faults of this review's probes**, each found on a first run and corrected before the result was used:

- `auth.mjs` (13): the token helper turned "no `type`" into a valid token; three path cases expected a refusal where the URL legitimately names the page or `/api/propose`; a check expected `revoked` where the ledger answers `unreconciled` first.
- `shutdown.mjs` (1): the synthetic usage exceeded the reserved input bound, so the ledger rightly held it.
- `spend.mjs` (5): the probe's days were not UTC days; its provider kept answering a small request with the largest usage; a limit left room for the retry it meant to refuse; `accept` was sent without the log rows the operator script always sends.
- `config-tamper.mjs` (1): a pattern matched the asset binding's own fetch.
- The benchmark, restore and test-correction probes list theirs in their own outputs.

## 10. Where it stops

At the product owner's acceptance checkpoint. Not done, and not authorized by this review: any change to the candidate, a CI rerun, a merge, a deployment, provisioning, a paid call, activation, public promotion, A8.
