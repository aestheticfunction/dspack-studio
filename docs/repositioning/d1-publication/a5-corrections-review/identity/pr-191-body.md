## Status

**A5, after its independent review: targeted corrections, for targeted independent acceptance.**

- Experimental only and still a draft.
- Not to be merged or deployed from here. A6 has not started.

The review of `69b5c18` (`be412f1`) returned **TARGETED REVISIONS REQUIRED**. The owner authorized B1, B2, S1 to S7 and O1 only. Every one of them is corrected. Records: `functional/A5.md` section 13 and `ROADMAP.md` section 7.24.

## What changed

**B1, B2, S1, S2, O1: the simulation's lifecycle (`simulation-lifecycle.ts`, new).**

- Every evaluation and every showing carries its request number, the selection it was made for, and the authority epoch it was made under. An answer is applied only while all three are still current and the simulation is open.
- An earlier answer never replaces a newer selection or decision. A showing that began before a withdrawal, or before a withdrawal and restoration, is never drawn after it.
- A drawn surface keeps its own reference, definition and input. It is drawn only while it belongs to the chosen composition and the latest evaluation allows it.
- A press is explained against the drawn surface's own definition.
- A failed read ends the request and clears what was drawn. It says the standing is unknown, which is not a withdrawal or a refusal, and offers Check again.
- The parent's context is read through a ref, so the authority is asked only when a composition is chosen, the workspace is revised, or Check again is pressed. Four resizes went from 24 authority reads and 216 digests to none.
- No new eligibility rule. `discover`, `authorizeReference` and `resolve` are unchanged.

**Wording.**

- S3: "Consequential: an agent cannot commit this from a composition alone."
- S4: the private-value path separates an authority's agents from this device's simulation, with no masking advice (R22).
- S6: step 3 says the form uses the whole definition while an agent receives less. Parameters are listed apart from the data an agent supplies. The machine-readable description is left exactly as discovery returns it.

**S5.** J1's authority comparison now reads the project's own database and its `authority` store. It asserts the approval record, and checks on an isolated copy that a changed record is detected. The old helper compared "{}" with "{}".

**S7.** The arrival timer is gone. Focus moves to the Agents heading only if it has not moved since the press. Going back focuses the Try button the simulation was opened from, or the heading if that version can no longer be tried.

**One gap in the first correction, found by my own screenshot run:** a showing set aside while an earlier surface was still drawn ended silently. L12 failed first, and `ae8f7c4` fixes it.

## Commit map

| Commit | What |
|---|---|
| `539ffb6` | The review, preserved unedited: 126 files, 125 of 125 checksums, tree equal to `be412f1`'s |
| `3395b5b` | Failing-first tests: the lifecycle spec and its gate, controller tests against a stub, wording tests, S5, J6 |
| `7feec00` | Unit harness: a held, already-failed call is not an unhandled rejection |
| `7e7a603` | The corrections |
| `f8b6038` | Records |
| `ae8f7c4` | The set-aside gap, with L12 |
| `f89ab9e` | Regression and CI records (`docs/` only) |

## Verification

| Check | Result |
|---|---|
| Failing first: `composer-a5-lifecycle.spec.ts` against the reviewed build, both A2UI versions | 20 failed, 2 passed. Every failure is a real behavioural failure; L7 passes, as the review found |
| Failing first: unit tests | 16 controller tests against a stub (stub failures); 5 wording tests (2 real failures, 3 against stubs) |
| Failing first: S5 | The old helper returned `[]`: no store at all |
| Lifecycle spec on the corrected build | 24 of 24. L1–L11 also passed 66 of 66 over three repeats |
| A5 journeys J1–J7 | 14 of 14; J6 passed 10 of 10 repeats |
| Units | Composer 1,501; composer-core 1,104 |
| Typecheck | Clean |
| Local, at `ae8f7c4` | Experimental 921 passed, 5 skipped; local-only 59; smoke 120; real agent 10 |
| Isolation | Default artifact clean of 123 markers; the 7 A5 markers and 4 new ones are in the experimental and local artifacts only; local-only isolation passes |

## Exact-head CI at `f89ab9e` (run 49341844031), read from the logs

| Job | Outcome |
|---|---|
| `test` | **Success.** <br>• Units: composer-core 1,104; Composer 1,501; authority 421 (3 skipped). <br>• Independent agent: 190 of 190 checks. <br>• Browser: web 109 (4 skipped); smoke and product 120; agent mode 90; **experimental 921 (5 skipped)**; local-only 59; real agent 10. <br>• None failed or flaky. Default artifact clean of 123 markers; local-only isolation passes. <br>• V5 budget: strip 1.10 (limit 1.35); Overview 1.75 (limit 2.1). Overview is above the 1.40–1.70 watch range, as A4's exact-head run was (1.74); it was 1.64 at the reviewed head. A5 does not touch the strip or Overview, and nothing was recalibrated |
| `protocol-p0` | **Success, "baseline unchanged".** These are the known upstream failure rows, not regressions: spec-runner conformance 66 pass, 33 fail (diagnostic 14 pass, 32 fail); python-a2ui-core 35 pass, 17 fail, 8 n/a. S3 transcripts all pass: MCP 146 (1 n/a), A2UI 166, AG-UI 128 |
| `production-hosted-ai-off` | **Skipped**, by design on a pull request. Skipped is not passed |
| Workers Builds | Success |

## Not done

These are kept with their original classification:
- O2–O7: deferred.
- I1–I4: inherited (O6/A8, with N1, I4-A4, Safari, iOS and VoiceOver unverified).
- The review's D1–D3: future decisions.

R9's complete agent-facing input contract is recorded as a prerequisite for P4 and for any external use; it is not implemented here.

Also not done: no change under `packages/` and no authority, schema, loader, runtime, toolchain, lock or baseline change.

https://claude.ai/code/session_013DBMAfbptkbXde95QAdRC3

---
_Generated by [Claude Code](https://claude.ai/code)_
