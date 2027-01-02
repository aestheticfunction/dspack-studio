# H3, R-1: focused independent re-review (pull request 210)

1 January 2027 (UTC). Corrected candidate `f6d9068f697cf1a865c9bfbfb99ea6614f4bb79c`, its correction `9ebe1c973449b47b86db829e6e5d553b0d37a248`, against the candidate reviewed before, `0b9917fd`, and `main` `a59efe3f`. It looks at R-1 and at what the correction changed, and at nothing else of the [first review](../h3-disclosures-review/REVIEW.md), which stands as it was written.

## Verdict: ACCEPT

**R-1 is closed.** An Ollama model with no address saved in Settings is now said to be at "Ollama at the agent's own address, which may not be the one in Settings", at every place that sends and in Settings. Where an address is saved, the page says "the address in Settings". In every case run here the request went where the words say.

**With this, H3's implementation is accepted by this review.** That is not release readiness: see the end.

## 1. Identities and CI

| | |
|---|---|
| Commits | `0b9917fd` → `9ebe1c97` (code) → `f6d9068f` (documents only), each the only child of the one before. It is the pull request's head, a draft, not merged |
| CI | [53195182700](https://github.com/aestheticfunction/dspack-studio/actions/runs/53195182700): `pull_request`, attempt 1, success, the only run on this head ([run](ci/run-53195182700.json), [the `test` log](ci/run-53195182700-job-164729471336.txt)) |
| What it tested | `01c094c6`, the candidate merged into `a59efe3f`. Its tree, `89c7f734`, **is the candidate's own** |
| Totals, from the log | Redesigned 2,365 passed and 5 skipped; real agent, redesigned and local-only, **18 (10 before; the 8 new are R-1's)**; smoke 294; agent 91; local-only 97; exhibit 111 and 4 skipped; Composer's unit tests 2,741 and 4 skipped. No step of `test` failed; `protocol-p0` passed |

## 2. R-1, reproduced with the first review's probes

`real-agent.cjs` and `folder.cjs` were run as they are in the first review. On `0b9917fd`, the first found four false sentences with nothing set up and four with a blank address.

| | Result |
|---|---|
| `OLLAMA_URL` on another address | **12 of 12 true.** With nothing saved, and with a blank address, the words name the agent's own, and the request went to the other address. With an address saved, they name Settings, and it went there ([output](outputs/real-agent-other-address.txt)) |
| `OLLAMA_URL` unset, the local default | 12 of 12 true ([output](outputs/real-agent-default-address.txt)) |
| Folder projects, nine pairs of draft and chosen model | 9 of 9 ([output](outputs/folder.txt)) |
| The routing written twice | **546 combinations, no disagreement.** Before: 364, with 44 ([output](outputs/routing-all-combinations.txt)) |

The routing probe had to be changed in one way: the words now depend on whether an address is saved, so it passes that on ([the change](outputs/routing-probe-changes.txt)). A blank address was added, which is why there are more combinations.

**A new probe covers what those did not** ([probe](probes/r1-more.cjs), [output](outputs/r1-more.txt)). It holds each place to one expected sentence and one expected server; none is false:

| Case | New journey, New screen, Try again, Change it, Settings |
|---|---|
| A folder project, nothing saved, the agent's address elsewhere | The agent's own; it went there |
| A folder project, an address saved | Settings; it went there |
| An address typed and tested in Settings, but not saved | Still the agent's own; it went there |
| The same address then saved, with the draft still open | The open draft's words change to Settings, and so does where it goes |
| A saved address on another computer | Settings; it went there |
| Nothing saved, the agent's default local | The agent's own; it went to `localhost:11434` |

The candidate's own new spec passes here, 8 of 8 ([output](outputs/candidate-spec.txt)). By its evidence, 6 of the 8 fail without the correction, and the 2 controls fail when every address is counted as unsaved.

## 3. Routing and scope

- `state.tsx`, `providers.ts`, `apps/agent`, `apps/composer/worker`, `packages`, the lockfile and the workflow are identical to `main`'s.
- `ollamaSaved` is true exactly when an address goes with the request: `state.tsx` sends none for a missing or blank one, and the agent then takes its own.
- The correction touches five page files and `disclosure.ts`, its unit test, one new spec, and that spec's entry in a configuration CI already ran. No existing page test changed.
- The hosted page tests pass, 59 of 59 ([output](outputs/hosted-page-tests.txt)).

## 4. "If the model there runs on this computer, what you send stays on it."

**Acceptable on the owner's condition.** The sentence is a condition and says nothing of where the model is. Beside an unknown address it now follows "the agent's own address, which may not be the one in Settings", and in Settings "which may not be the one shown below". So the page no longer points to `localhost` as the destination when it does not know it. No replaced promise ("nothing leaves", "on your machine") returns in these words.

## 5. The default build and the evidence

| | |
|---|---|
| The default build | `main` at `a59efe3f` and the candidate, built in one directory: 27 of 30 files identical, three differing only in generated names, 0 unexplained. All 60,598 string literals are equal, and none of the new words is in it ([output](outputs/default-artifact.txt)) |
| The candidate's evidence | All 74 checksums verify, and no file is outside them. Its kept log of run 53157041748 equals GitHub's. The earlier runs' logs and the failing-first evidence are untouched |
| Its record | `DISCLOSURES.md`, section 17, agrees with what was found here. It was written before run 53195182700 and does not hold its result, as the pull request says |

## 6. Observed, nonblocking

**The longer sentence takes a little more room** ([output](outputs/narrow.txt), [320 px](outputs/narrow-320.txt)).

- At 390 px, the width H3 requires, "Draft it" stays in view in New…; the tightest case, 390 × 667 on a first run with the guided card, has 5 px to spare.
- At 320 × 720 on that first run it stands 10 px past the foot (8 px inside with a saved address). It can still be pressed there, and the keyboard brings it whole into view. The pilot's hosted words already stand 27 px past at that size. H3 asks nothing of that size.
- With these words the draft's bar does not stick at 390 × 844 either (31% of the height). That is the accepted rule working: its controls are reached, and nothing that takes focus is hidden.

## 7. Separately tracked, and not decided here

- **The designer's comprehension check.** Not done. The four Settings screenshots were retaken for the new words, so the page to read is the corrected one.
- **The owner's signed-in look for `cloudflareinsights`.** Not done.
- **The notice in `state.tsx`,** with SW-1. Not changed here.
- Everything else the first review lists before a launch, in its section 9.

**Limits.** Chromium, stub model servers and this machine's own second address in place of another computer. No real Ollama, device, screen reader or live site. The full redesigned suite is CI's result and was not repeated. The candidate was not changed; nothing was rerun in CI, merged, deployed, switched on or paid.
