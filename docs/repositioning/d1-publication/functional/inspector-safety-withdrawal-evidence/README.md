# Inspector Interaction Safety, extension: Withdraw approval… (IS-RL-1)

Evidence for [../INSPECTOR-SAFETY.md](../INSPECTOR-SAFETY.md), sections 17 onward. Every value in it is synthetic. Nothing here
is run by any suite. "Before" is the experimental artifact of `5d15c3f` (the increment's head, whose application code is
`677673b`'s); "the head" is the artifact of `a336c93`, the last commit that changes application code or a test. The increment's own
evidence, in `../inspector-safety-evidence/`, is not edited.

| Directory | What |
|---|---|
| `baseline/` | Before any test: where each control that opens an approval confirmation stands, and where the acting button then is, at 13 sizes (`routes-*`); the double press made for real (`real-*`); `summary.txt`; the probes, two later ones among them |
| `failing-first/` | The tests before the correction, both versions: `ff-*` (as committed in `8343228`, 28 tests); `w2/` (W2 in its final form, 12 tests) |
| `passing/` | `first-form/`: the head against `8343228`'s tests, with W2's two failures at 320 × 568 explained in section 23; `routes/`: the baseline's routes measured again; `escape/`: Escape and the Tab order, before and after; `pictures/` |
| `controls/` | Each negative control's one change (`*.diff`) and its runs in both versions |
| `repeated/` | The whole spec as committed (83 tests), three times in each version |
| `review-walk/` | The independent review's own Q2, copied unedited into `e2e/` for the run and removed after, in both versions; `summary.txt` sets it beside the increment's run |
| `regression/` | Every suite, complete |
| `isolation/` | The three artifacts of the head against those before, and the default against `main`'s; the builds and the deployment guards |
| `identity/` | Every checksum manifest verified from a clean extract |
| `production/` | Read-only production readings (GET only), before and after |
| `tools/` | The scripts used. They name this session's scratch directory, and the increment's `tools/` for what is unchanged |
