# F2 emitter release candidate (L1): targeted independent review

| | |
|---|---|
| Repository | `aestheticfunction/dspack-emit` |
| Pull request | #48, reported as a draft and not merged |
| Exact head | `9e231167f064fc82ee29b3f29e661ba46597a957` (`refs/pull/48/head`, read over git) |
| Base | `86b55d5`, which is `main` and the tag `v0.9.0` |
| Exact-head CI | run 48961908036, reported as passing. **I could not read it** (section 1) |
| Records read | `F2.md`, `F2-IMPLEMENTATION.md` section 11, `ROADMAP.md` section 7.8 and `f2/evidence/rc-l1/`, at `de9f848` |
| Composer baseline | `aestheticfunction/dspack-studio` `main` at `07b6cdf` |
| Scope | The emitter candidate and the Composer-side checkpoint claims. Not F2's Composer change, which has no PR yet |

## Verdict: ACCEPT

I found no defect in the candidate. Every semantic requirement holds on the packed package, at both A2UI versions,
against Composer's own production contract and profile. Existing output is byte-identical. The checkpoint's
Composer-side claims reproduce.

As far as this review goes, `9e23116` can be merged, tagged and published as 0.10.0. Section 6 lists three things to
do at the release step. They are not conditions on the candidate.

## 1. What was verified, and how

GitHub's API for `dspack-emit` is not available to this session, so I could not read the CI run or the PR's draft and
merge state. I read the repository over git instead and reproduced the CI steps locally.

| Check | Result | Evidence (`evidence/out/`) |
|---|---|---|
| Head | `refs/pull/48/head` is `9e23116…`. `main` is `86b55d5` and carries `v0.9.0`. No `v0.10.0` tag exists | this table |
| Change set | 13 files, +1208 −32. One new test file. No existing test file changed. No skip, only or todo | this table |
| Suite | 28 files, 432 tests pass (the reported figures). The F2 file has 42 tests | `emitter-npm-test-9e23116.txt` |
| Other CI steps | Build, CLI transform and gates at both versions, sync check, json-render and pack smokes all pass | `emitter-ci-steps-9e23116.txt` |
| Package | Packed twice: both `8d2fcb208aedb9c7…0ac43826`, the reported hash. 131 files, version 0.10.0, dependencies unchanged | `packed-0.10.0-file-hashes.txt` |
| Package against published 0.9.0 | One new file (the F2 test source). Changed: the A2UI surface target, six transform modules, the v2 profile schema, `package.json` (version only). The validators, the json-render target and the dialect are identical | `package-diff-0.9.0-0.10.0.txt` |

I ran on Node 22. CI uses Node 20 and the release workflow Node 24.

## 2. The semantic requirements

All probes ran on the packed candidate, with the F2 pair built on Composer's production shadcn/ui contract and profile
rather than the emitter's fixtures. 156 checks, 0 failed (`p2-semantics.txt`).

| Requirement | Result |
|---|---|
| Emphasis is never inferred from the label | **Holds.** Seven destructive-sounding labels with nothing declared all give `primary`. Four neutral labels declared `destructive` give `destructive`. The surface's intent does not decide either |
| No `actionVariant` gives `primary` | **Holds**, and it is written explicitly |
| `destructive` maps to `destructive` | **Holds.** All six source values map as declared |
| `confirmVariant` cannot be bound | **Holds.** The catalog slot is exactly a string with six allowed values at both versions. The catalog gate refuses a hand-written binding, a function call, `default` and an unknown word |
| Invalid values and bindings are refused | **Holds.** Sixteen invalid source values are refused, each naming the route and the destination. They include wrong case, a leading space, the empty string, non-strings, a binding, a function call and inherited names such as `constructor` and `__proto__`. They are refused even when the dialog has no confirm action |
| No confirm action, no confirm emphasis | **Holds.** Nothing is written, and the messages equal the undeclared case. A declared value that goes unused is reported: one warning and one "dropped" entry naming the missing action |
| Several dialogs keep their own | **Holds** for four siblings in either order, and beside a plain Dialog |
| A nested dialog never lends its emphasis | **Holds.** The outer dialog always carries its own declaration. See observation O-1 |
| Triggers (E2) | **Holds.** Six values, `primary` when unstated, unknown words and bindings refused, independent of the confirm |

The published lint (dspack-gen 0.5.0) accepts the compound's `actionVariant` without change. It refuses unknown
words, the catalog's word `primary`, bindings, the same property on the `alert-dialog-action` sub-component, and the
property under today's contract (`p5-lint-0.5.0.txt`).

Across Composer's 14 packaged shadcn/ui examples, today's pair and the F2 pair differ only in emphasis: 12 changes,
matching the PR's forecast exactly. The confirm's `action` is byte-identical for both delete examples.

## 3. E1 to E7

| | Result | Evidence |
|---|---|---|
| E1 removed | The sub-component property spelling is refused at load. It was also refused by 0.9.0, so it was never usable | `p3-profile-load.txt`, `failfirst-86b55d5-verbose.txt` |
| E3, E4 | 23 profile defects are refused at load or against the contract. Six misspelled or unknown route fields are refused, so a misspelt `requires` cannot silently disable the guard | `p3-profile-load.txt` |
| E5 | C5c's verbatim `Switch.checked` route: 0.9.0 reports "cannot represent" with a false warning; the candidate reports "maps cleanly" with none. The emitted messages are byte-identical under both | `p4-e5-and-edges.txt` |
| E6 | Published 0.9.0 refuses F2's whole profile at load, and each new route feature alone | `p3-profile-load.txt` |
| E7 | 0.9.0 against the candidate over Composer's three pairs at both versions: 30 outputs, 0 differing. Over 4,052 perturbed surfaces: 0 differing, 1,290 refused identically | `p1-identity.txt` |

Two author's choices behave as documented: with `requires` left out, a dialog with no confirm action still gets the
default; with `default` left out, nothing is written when unstated.

## 4. Test integrity

- **Failing first, against the first candidate (`e18c86c`):** 36 fail and 6 pass, as reported. The six are the ones
  the record names (`failfirst-e18c86c.txt`).
- **Against 0.9.0 (`86b55d5`):** also 36 fail and 6 pass (`failfirst-86b55d5.txt`).
- Each semantic requirement has at least one test whose failure I could match to the missing behaviour.

## 5. The Composer-side checkpoint

I installed `main` at `07b6cdf` in a scratch worktree outside the repository and replaced the installed emitter's
files with the packed candidate's. The worktree is removed; nothing was committed.

| Claim | Result | Evidence |
|---|---|---|
| Prepared gates' artifact digest unchanged | **Reproduced.** `038449ff…` under 0.9.0 and under the candidate, for the authority and the worker runtime | `wt-090-authority-prepare.txt`, `wt-010-prepare-before-pin.txt` |
| The guards notice the new emitter | **Reproduced.** Before the pin moves, the authority's and the worker runtime's version tests fail | `wt-010-guards-before-pin.txt` |
| The pin move changes one line per lock | **Reproduced.** Only `inputs.toolchain.emit`. Afterwards 17 of 17 and 19 of 19 pass | `wt-010-pin-move-locks.txt`, `wt-010-guards-after-pin.txt` |
| Toolchain identity changes | **Reproduced.** I computed `42eae5b4…` for 0.9.0 and `47e0106a…` for 0.10.0, the PR's values. The PR's transition test passes here: an earlier approval reads "needs re-check" for the toolchain alone, and the re-check passes | `wt-010-composer-core-tests.txt` |
| Unit suites | composer-core 1,022 (1,019 plus the three transition tests), contracts 2, renderers 51 and 37, agent 66, composer 1,320: all pass | `wt-010-consumer-unit-tests.txt` |

**Publishing alone changes nothing in Composer.** Its packages ask for `^0.9.0`, which does not admit 0.10.0, and the
lockfile names 0.9.0. Composer moves only with F2's own pin commit.

**The two reported observations:**

- **The timing-dependent withdrawal test.** It did not fail here: 8 of 8 alone and once in the full suite, with the
  candidate installed. The code between the two concurrent calls and the shared record hashes the definition and
  writes the record; it never calls the emitter. I agree it is unrelated to the candidate. The assertion depends on
  which hash settles first, so it should be corrected separately.
- **The misleading refusal.** Reproduced. The refusal is right, and it prints the same digest twice because only the
  recorded toolchain differs. A wording fix for F2's PR.

## 6. At the release step

These are not conditions on the candidate.

1. **Confirm what I could not read.** That run 48961908036 is green and that the PR's head is still `9e23116` when
   it is merged.
2. **The changelog heading** still reads "0.10.0 — unreleased (release candidate)". The changelog is not in the
   package, so correcting the heading does not change the package's contents.
3. **Check the published package against the reviewed one.** The release workflow builds on Node 24 with a newer
   npm, so the archive's own hash may differ. Compare file by file with `packed-0.10.0-file-hashes.txt`.

## 7. Observations, none a defect

- **O-1 Nested alert dialogs.** A nested dialog is flattened into the outer one, as today. The outer dialog's confirm
  label comes from the first confirm action in the subtree, which can be the inner one's, while the emphasis is always
  the outer's own. A nested action also satisfies `requires`. An invalid `actionVariant` on the nested dialog is not
  refused by the emitter, because nested properties are dropped. The lint refuses it first in Composer.
- **O-2 The catalog's word in the source.** The emitter accepts `actionVariant: "primary"` and writes `primary`. It
  holds values to the destination's vocabulary, not the contract's. The lint refuses it.
- **O-3 A confirm action with no text.** The emphasis is written and the label is absent.
- **O-4 A bare property read onto an open destination** passes any value through unchecked, bindings included. F2's
  profile is unaffected: its destinations are closed and its routes carry maps.
- **O-5 Stale generated files.** The emitter repository's tracked `out/` files for A2UI 0.9.1 differ from what
  `main` itself generates. This predates the PR and they are not in the package.
- **O-6 The worker runtime before the pin moves.** One run showed a second failure beside the expected one: a control
  test timed out at five seconds. All 19 pass once the pin is moved. I did not isolate it.

## 8. Forward notes

- **C5c.** E5 is enough for C5c's reporting. Separately, neither emitter translates how a binding is spelled: a
  source binding written the 0.9.1 way passes the gate at 0.9.1 and is refused at 1.0, and the reverse. A verbatim
  route cannot carry one binding valid at both versions. C5c's own design has to say how a binding is written
  (`p4c` to `p4e`). This is the same under 0.9.0 and is not the candidate's.
- **F2's Composer PR.** The pin move touches both engines' toolchain constant, both locks and the package ranges. It
  makes every approval made under 0.9.0 need a re-check, as intended.

## 9. Limits and slips

- I could not read the CI run or the PR's state.
- Node 22 only. No browser was used; none of this needs one. Composer's browser suites and renderers were not run:
  they belong to F2's Composer review.
- The Composer check replaced the installed emitter's files in place rather than installing through a changed pin and
  lockfile.
- Slips, all corrected and rerun: I first ran Composer's unit suite without generating its demo assets, so two test
  files did not load; my lint probe's first output listed every gate rather than the failing ones; running the
  emitter's emission step modified tracked `out/` files in my clone, which I restored.

## 10. Evidence

`evidence/out/` holds the outputs, `evidence/scripts/` my probes (as `.txt`), and `evidence/SHA256SUMS` the hashes of
every file here except itself. Nothing was merged, tagged, published or deployed, and no implementation was changed.
