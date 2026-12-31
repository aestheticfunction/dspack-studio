# Before the pilot is activated: seven bounded workstreams, assessed

31 December 2026. **An assessment. Nothing was changed, deployed, switched on, sent to a model or paid.** It continues A7, O1 and O2 and reopens none of them. Checkpoint verified: application `eb54539a` (`main`, and the only code
since); records to `3f2b757c`; the pilot at `f64d0099`, off, its gateway closed and never called; public Composer at `81e43325`.

Labels: `[run]` made to happen here, `[read]` in the source or the record named, `[cloudflare]` or `[github]` read there today, `[docs]` a vendor's page through a search summary, which is weaker. Evidence: [pre-activation-assessment-evidence/](pre-activation-assessment-evidence/).

## 1. In short

| | Finding | Do |
|---|---|---|
| **H1** | The deploy tool sets the hostname again on every deployment, though nothing changed. Leaving it out of the configuration cures it, with the same token | **Increment 1** |
| **H2** | `main` has no protection at all, and a push to it deploys public Composer. `deploy-composer` has never run and would now fail | Three settings of the owner's now; **Increment 5** |
| **H3** | Four statements are wrong or leave out that a person's words are sent to a model | **Increment 3** |
| **H4** | The rule counts *requests*; a facilitator sees *builds*, each two to four requests. And the first busy answer already pauses everyone | **Increment 2** |
| **H5** | The dashboard makes one version for each variable changed. No further rehearsal is needed | A runbook change, documents only |
| **H6** | Five changes, all in the harness and its tests | **Increment 4** |
| **H7** | Safe to remove, except one script | With increment 5, its own commit |

**Several increments, not one.** They answer to different reviewers' questions, and only two of them need the pilot deployed again.

## 2. H1: the hostname step

**Mechanism** `[run]`. Wrangler 4.146.0's own `deploy`, run against a stand-in for Cloudflare's API that refuses hostname changes, fails as run 52855770672 did ([hostname-step.txt](pre-activation-assessment-evidence/hostname-step.txt)). It uploads,
deploys, then sends `POST …/domains/changeset` and, **whatever that says**, `PUT …/domains/records`. The first refusal is swallowed when there is no terminal; the second is the error. It happens for any configuration with a `custom_domain` route. So yes, the
workflow asks to change an established hostname, on every deployment, for nothing.

**Minimum correction.** Take `routes` out of `wrangler.composer-pilot.jsonc`. With the same refusals the same command then exits 0 and sends **no** hostname request `[run]`. Nothing disconnects a hostname that the configuration does not name: the
tool only ever acts on those it is given `[read]`.

| Must be kept by a later deployment | |
|---|---|
| Hosted AI off, no end time | Sent as `off` and `""` in every upload `[run]` |
| `ACCESS_ISSUER`, `ACCESS_AUD`, `PILOT_OPERATOR` | The upload asks to keep plain and secret settings it does not name `[run]` |
| The ledger | Not touched. Its migration `v1` is applied `[cloudflare]`, so none is sent again `[run]` |
| The hostname and Access | No request reaches either `[run]`. Access is another product |

**What the configuration stops saying must be checked instead**, or a hostname moved by hand would pass unseen. A new mode of `check-pilot-deploy.mjs`, by GET, before and after the deployment: the pilot's hostname belongs to this Worker, with previews
off; the Worker has no other hostname; its other addresses are off. The token can read that `[run, O1]`.

**The other workflows.** `deploy-composer` has the same fault with its new token `[run]`: public Composer would go live and the run would fail. `deploy-exhibit` names no hostname and is not affected `[read]`. Workers Builds uses another token, with that right.

**Tests, failing first.** (1) The stand-in, kept as a test: today's configuration exits 1, the corrected one exits 0 with no hostname request. (2) The new check refuses: no hostname, another Worker's, previews on, a second hostname, an unreadable answer.
(3) The configuration check refuses `routes` put back. **Negative control:** with the token given the right to hostnames, today's configuration passes, so the test sees the refusal and not some other fault.

**Accept when** an independent reviewer sees those, no wider token, no `continue-on-error` or swallowed exit code, and, at the next authorized deployment: a green run, the hostname, Access and the three settings as before, hosted AI off, and the ledger's
sessions and shutdown unchanged.

**Not recommended:** a right to hostnames (against the owner's rule); treating the error as harmless (against the owner's decision).

## 3. H2: who can deploy

| Exposure | Today | Can be settled alone? |
|---|---|---|
| **`main` is unprotected** `[github]`: no rule, no ruleset | Anyone who can push, an agent among them, can push straight to it. Workers Builds then deploys public Composer. It also carries the workflow that the pilot's environment trusts | **Yes** |
| `dspack-studio-deploy`, a repository secret | A workflow on any branch can use it to change public Composer or the exhibit | **Yes** |
| An agent approving a deployment | A session connected as the owner is an allowed reviewer (`current_user_can_approve: true` `[github]`). Not tried | **Yes** |
| The shared Workers Builds token | It can change every Worker. Builds accept only a user's token, and only an account's token can be limited to named Workers `[docs]` | **No. A shared change** |

**Minimum protections.**

1. **The pilot's secret is absent between deployments.** The owner adds `CLOUDFLARE_API_TOKEN_PILOT` just before a deployment and deletes it after. The workflow's first step already refuses without it `[read]`, and this session's GitHub access cannot read or write
   secrets `[github]`. An approval then does nothing by itself, whoever gives it. No code. *Stronger, later:* a second GitHub account of the owner's, connected to no agent, as the only reviewer.
2. **The repository secret `CLOUDFLARE_API_TOKEN` is deleted now.** Its two workflows have run once, in August. No code.
3. **A ruleset on `main`,** with no bypass: changes only by pull request; the `test` and `protocol-p0` checks must pass; no force push, no deletion. It stops a direct push. **It does not stop an agent from merging a pull request as the owner.** That stays a matter of instruction and of the session's own permissions.
4. **Increment 5:** `deploy-exhibit` runs in a protected environment of its own, `main` only, with a token for the exhibit alone. **`deploy-composer` is removed:** never used, now unable to finish, and Workers Builds does its work.

**The shared token: keep the exception, with a trigger.** Giving `dspack-studio-composer` a build token of its own would not narrow it, only separate it. **`regular-superhero` may use the same token, so rolling or narrowing it is out of scope.** Look again when Cloudflare lets Builds use a token
limited to a Worker. Until then, what is merged to `main` is the control.

**Accept when** the owner's screenshots show 1 to 3, a push to `main` from a session is refused, and `deploy-exhibit` without approval waits.

## 4. H3: what the page says

| Where | Says | Is it so? |
|---|---|---|
| Start page, `projects-home.tsx:380` | "Everything stays in this browser. No account, nothing to install." | **Wrong on the pilot.** People sign in, and hosted AI sends their words away |
| Settings, hosted, `settings-view.tsx:147` | "No API key ever enters your browser … Immediate — nothing to set up." | True, and **silent that anything is sent** |
| Build, hosted, `build-view.tsx:72`, used by `new-dialog.tsx:151` | "managed Claude Haiku via the governed AI Gateway … every proposal is validated here before you see it" | **The privacy line. It does not say what is sent** |
| Build, Ollama, `build-view.tsx:73` | "nothing leaves your machine" | True only if the address in Settings is on that machine |
| Build, OpenAI-compatible, `build-view.tsx:74` | "any key stays on your machine, never in the browser" | **Wrong.** The key is typed into the page and held in its memory (`settings-view.tsx:242`) |
| Scripted | "nothing leaves this machine" | True |

**What is sent** `[read]`: the request; the design system's rules and components; and for a change, the screen it starts from and the request that made it (`state.tsx:1787`). **What is kept:** no text, by the Worker, the ledger or the gateway `[run, O1 and O2]`. Cloudflare records the time, model, token counts and cost of a paid call.
The ledger keeps a code and a salted digest of the address. Access keeps the address and the sign-ins.

**Proposed words.** Facts of the infrastructure, and no promise about anyone else:

| | |
|---|---|
| Start page, every deployment | **Your projects are saved in this browser. Nothing to install.** |
| Hosted AI, before the first build and in Settings | **{Model} drafts the screen on its provider's servers. Your request, your design system's rules and, when you change a screen, that screen and the request that made it are sent to it. The checks run in this browser.** |
| The pilot only, below it | **This pilot does not store what you write or what comes back. Cloudflare keeps the time, model, size and cost of each request. We ask the provider not to keep your text; we can't check that it doesn't.** |
| Ollama | **Goes through the local agent to the address in Settings. If that address is this computer, nothing leaves it.** |
| OpenAI-compatible | **Goes through the local agent to the address in Settings. The key you enter is passed to the agent and not saved in this browser.** |

The start-page line is one sentence that is true everywhere, so the page need not know where it is. The pilot's line shows only where `/api/models` speaks for the caller, which only the pilot's Worker does. **Not said:** "private", "secure", "never", "anonymous", "deleted".

**To check first, by the owner, signed in:** Cloudflare's Web Analytics is set to add itself to every page of `aesthetic-function.com` `[cloudflare]`. If the pilot's page source holds `cloudflareinsights`, page visits are measured. Then either say so or leave the pilot's hostname out.

**Tests, failing first:** each line on each mode; the pilot's line absent on the public Worker's answer; the old sentences nowhere in the experimental artifact. **Control:** the public artifact is byte for byte the same, because every change is in experimental builds only. The public Settings and Build pages keep today's
words, where hosted AI is off; correcting them there is the owner's choice. **Accept when** a designer who has not seen the pilot can say, from the page alone, what is sent, where, and what is saved.

## 5. H4: counting for the 10% rule

**Two things the record had not said.**

- **The rule's unit is a request; a facilitator cannot see one** `[read]`. A build is a planning request and a generation request, and up to two repairs. Twenty requests are five to ten builds. So a tally of what appears on screen starts far too late. The rule was written for a log of requests (`BETA-OPERATIONS.md:148`), which the pilot does not keep.
- **On the pilot the first busy answer is already a stop** `[read]`. A gateway that answers 429 or fails leaves its call held, and that pauses everyone until `reconcile` (`worker.mjs`, `finish`; `pilot.test.mjs:619`). What can still add up to 10% unnoticed is the ledger's own limit of 18 calls a minute.

**The smallest mechanism:** two numbers for each session, in the ledger that already judges the request.

| | |
|---|---|
| **Counted (denominator)** | Each `POST /api/propose` from a person whose session is open, once, when it is answered: made, unusable, declined by the model, failed, busy or refused |
| **Busy or refused (numerator)** | The gateway busy (503 `busy`), this minute's limit (429 `rate-limited`), and `paused`: once for each pause, so that repeated presses do not pile up |
| **Neither** | No sign-in, no session, ended, revoked, off, malformed, and **a budget used up**, which is a limit working. The operator's acts |
| **Retries, repeats, several at once** | The Worker's own second call is inside its request: one. A repair is a request: one. A person who presses again: one more. The ledger takes them one after another, so none is lost |
| **Kept** | The session, two counts. No text, no time for each request, no person beyond what the ledger holds |
| **Where** | A new table in the ledger. No change of its class, so no migration, and a rollback still works. An older version ignores it |
| **Seen** | `status` gives requests, busy or refused, and whether the rule applies. A new `watch` in the operator's script asks every 15 seconds and says so aloud |

**At the threshold: pause by itself, and let the operator decide.** It is the pause that exists: a finding, `stop-rule:Z1`, that stops generation until the operator names it, or closes. It ends nothing for good and spends nothing. The rehearsal is the reason not to leave it to a person.

| | The manual tally | This |
|---|---|---|
| Counts | What the facilitator sees | Requests, exactly |
| The rehearsal | Missed once; twice right with an aid, the total one to three short | – |
| Needs | A person's whole attention | The operator, for the decision |

**The tally sheet stays the fallback** until this is deployed. **It is not analytics:** no totals across sessions, no chart, no export.

**Tests, failing first:** 19 requests with 5 busy: no pause; 20 with 2: pause; 21 with 2: none; ten at once: ten; a budget refusal: not counted; five presses while paused: one; accepting the finding starts a new count; both counts survive a restart and a rollback. **Controls:** each rule taken out fails its own test. The stored rows hold no text.
**Accept when** a reviewer reproduces these in the local runtime, and `status` agrees with a hand count of a scripted session.

## 6. H5: what the rehearsal left

**The extra versions, explained** `[cloudflare]`. When two variables are changed and deployed together, the dashboard makes **one version for each** and deploys only the last. Both strays are labelled "Updated variable: HOSTED_AI"; the versions deployed after them, "Updated variable: HOSTED_AI_UNTIL". Where only one variable changed there was
no stray. So a stray holds the new switch and the **old** end time. The one that could count did so because the earlier end time had not passed.

**The runbook** (documents only, no code):

- **To open:** set `HOSTED_AI_UNTIL` and deploy, with the switch still off. Then set `HOSTED_AI` to `on` and deploy. Two steps, and every version made is one that was meant.
- **To close:** `close`; then the switch `off`; **then `close` again.** The second ends anything the dashboard made in between. It costs nothing.
- After any change: the newest version is the live one, and nothing newer than the shutdown is `on`.

A stray is bounded in any case: three hours at most, nothing without a session, and only the operator opens one.

| | Asked by the procedure | What there is | Another rehearsal? |
|---|---|---|---|
| **Row 8** | `on` is true, and `open` works | Two outputs were not sent. **Row 9 began the same way, with a new version after a shutdown, and both outputs are kept:** `on` true twice, `open` opened (`row9a.txt`). The ledger also refuses to open unless both hold | **No** |
| **Row 9** | A minute's wait, so that the rollback reaches the ledger; if it has not, repeat the row | 25 seconds. The first `status` shows version E's time from the Worker **and** from the ledger, so it had arrived. E is `on`, so that `status` could not have recorded F's time as a shutdown: only the ledger's own check while F was live could | **No** |

## 7. H6: before a paid benchmark

The owner's five decisions ([A7-BENCHMARK-ADDENDUM.md](A7-BENCHMARK-ADDENDUM.md), section 6), against the code. **All in `packages/block-bench/live/benchmark/`; no price, bound, task, threshold, repetition or ceiling changes.**

| | Now | Change | Fails first |
|---|---|---|---|
| **A ceiling is final** | `runArm` never looks for an earlier stop. **On the stub, each further run after a ceiling sent one more request** `[run]` ([ceiling-rerun.txt](pre-activation-assessment-evidence/ceiling-rerun.txt)) | Refused before anything is sent if any arm of the stage has stopped at its ceiling or at a budget of the Worker's, unless a new authorization names a higher ceiling | Run again: 0 requests, for this arm and for another |
| **The baseline's integrity** | Judged for the candidate only (`summary.ts:248`) | A fault in H0 leaves every candidate undecided, and the report is headed as no comparison | A baseline answer without usage: no verdict anywhere |
| **Two things told apart** | Both stop as `usage-missing` (`integrity.ts:29`) | The stop is named `unanswered` or `usage-missing` where the harness writes it. The shared file, which older runs use, is not changed | Each kind under its own name; every figure as before |
| **The interval** | "with its 95% interval" (`summary.ts:330`) | "approximate", with the addendum's coverage beside it and in `summary.json` | The words present; the numbers unchanged |
| **The key** | Written beside the rater's folder | Written where the operator says, outside the stage's directory, and needed for `--ratings`. The stage keeps only its checksum | Nothing in the stage's directory tells an arm by its code; another key is refused |

Also: a paid run aimed at a synthetic directory is refused before the pilot is asked, not after.

**Controls:** the harness's 117 tests pass, changed only where a decision changes what they hold (`usefulness.test.ts:215` names the old label). The review's recomputation of nine evidence sets gives the same figures. The stub's summary differs only in words. **Accept when** a reviewer repeats that, and every refused command opens no connection.

**One thing for the owner:** the owner is likely both the operator who holds the key and the rater. "Withheld from the rater" then needs another person to hold it, or it is a promise to oneself.

**Unchanged:** stages A and B, 10 and 9 USD, 19 in all; H0, H1, H2; no Stage C, no H3; authorization by stage (D-5); the choice of a model (D-6); one arm at a time.

## 8. H7: the retired experimental path

| Can go | Must stay |
|---|---|
| `.github/workflows/deploy-composer-experimental.yml`; `wrangler.composer-experimental.jsonc`; the GitHub environment and its dead secret (the owner, after the workflow is gone) | **`check-experimental-deploy.mjs`**: the pilot's checks import from it, its workflow uses `--active-version`, and CI uses `--local-artifact`. **`build:experimental`** and the experimental page tests: they are the pilot's own artifact |

Five test files name the configuration (`experimental-deploy`, `hosted-ai-safety`, `pilot-deploy`, `operator-log`, `boundaries`), so removing it edits tests. **The danger is losing a guard with the file.** Each assertion about public Composer (`HOSTED_AI` off, no other address, `keep_vars`) must be held by a test of `wrangler.jsonc` alone before the
comparison goes, and a reviewer should see each one mapped. A new test: no workflow and no configuration names a retired path.

**Not urgent and not required by the pilot.** Do it after increment 1, which touches the same check. It shares its files and its question, which paths can deploy, with H2's workflow change, so both go in increment 5, as separate commits.

## 9. The increments

| | What | Needs the pilot deployed | Before | My work, with local checks |
|---|---|---|---|---|
| **0** | H5's runbook, and this assessment's decisions. Documents | No | The next session | 20 minutes |
| **Owner** | H2: the pilot's secret held out; the repository secret deleted; the ruleset; H3's look at the page source | No | The next deployment | About 20 minutes of the owner's |
| **1** | **H1**, the deployment | It *is* the next deployment | Any deployment | 1 to 1.5 hours |
| **2** | **H4**, the count and the pause | Yes | Participants | 2 to 3 hours |
| **3** | **H3**, the words | Yes | Participants | 1.5 to 2 hours |
| **4** | **H6**, the harness | No | A paid benchmark stage | 2 to 3 hours |
| **5** | **H2's workflows and H7** | No | Participants, for H2's part | 1.5 to 2 hours |

Add for each a CI run, 2 hours 20 minutes at the last one `[github]`, and the owner's independent review. **Each merge to `main` makes Workers Builds deploy public Composer again;** increments 1, 2, 4 and 5 leave its artifact as it is, and 3 is held to that by its control.

**Order.** 0 and the owner's settings; 1; then 2 and 3, in either order; **one authorized deployment that carries 1, 2 and 3**; then, if the owner authorizes it, the paid smoke test, **on the code that participants will use**. 4 can run beside them. 5 after 1. A smoke test before increment 1 would find any
fault with no clean way to deploy the cure.

**Why not one increment:** H4 changes the ledger that enforces spending and deserves its own review. H3 is judged by reading, H6 by arithmetic, H1 by a deployment. A finding in one should not hold the others.

## 10. Left out

A wider token; `regular-superhero` and anything it may depend on; changes to the shared build token; general analytics; new sign-in or accounts; the public promotion; SW-1; A8's observations; local providers; the benchmark's scope; any deployment, session or paid call.

## 11. Decisions for the owner

| | Decision | Recommended |
|---|---|---|
| **P-1** | The increments and their order | As section 9 |
| **P-2** | Take the hostname out of the pilot's configuration, and check it instead | Yes |
| **P-3** | The pilot's secret present only for a deployment; the repository secret deleted now; a ruleset on `main` | Yes, all three |
| **P-4** | Remove `deploy-composer`; protect `deploy-exhibit` | Yes |
| **P-5** | The shared build token: keep the exception through the smoke test and the pilot, to be looked at again when Cloudflare allows less | Yes, as a named and dated exception |
| **P-6** | The words of section 4, and whether the public pages get theirs too | The pilot's now; the public ones with the promotion |
| **P-7** | At 10%: pause by itself, or only show it | Pause |
| **P-8** | A budget used up does not count as a refusal | Yes |
| **P-9** | No further rehearsal for rows 8 and 9 | Yes |
| **P-10** | Who holds the benchmark's key | Someone other than the rater |

## 12. How gstack, pstack and tstack were applied

Read as text; nothing of theirs was run. gstack `87379324` (1.116.1.0), pstack in `cursor/plugins` `515153c4`, tstack `b4260d88`.

| | Where it shows |
|---|---|
| pstack `blast-radius`: find the one fact it is safe because of, and run it | H1: "no hostname request, and nothing disconnects" was run, not argued |
| pstack `principle-prove-it-works` | H1 and H6 reproduced; H5's versions read at Cloudflare |
| pstack `principle-attack-the-premise` | H4: the rule's unit, and whether it can fire at all |
| pstack `principle-subtract-before-you-add` | H1 removes a line; H2 removes a workflow and a secret; H4 uses the pause that exists |
| pstack `principle-boundary-discipline` | H4 counts where the request is already judged |
| gstack `review/gate-integrity` | No error suppressed; the rehearsal rows judged against what they ask; H7 maps each guard before it goes |
| tstack `full-stop` | Its guardrail only: it ends here, at the owner's decision |
