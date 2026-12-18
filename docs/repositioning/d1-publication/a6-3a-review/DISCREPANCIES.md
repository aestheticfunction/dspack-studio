# A6.3a review: discrepancies

Everything this review found that differs from what a record, the brief or the review's own first attempt said.
None is hidden; each says what it changes.

## 1. Inherited, preserved as it is

| | |
|---|---|
| `a6-2-evidence/main-ci-failure/SHA256SUMS` | Names 28 files; 27 are tracked and verify. `production/prod-specs.log` was never committed (the repository ignores `*.log`). Acknowledged in the A6.2 records. Not fabricated here; complete verification of that manifest is not claimed. Of 35 manifests, 34 verify in full: 1,922 of 1,923 entries |

## 2. Between the implementation record and what this review observed

| # | The record says | Observed | Effect |
|---|---|---|---|
| D-1 | A6.3a.md 5.2: "an entry this tab holds is never dropped because another tab's discard removed it" | True of the gate (`promotionState`). Not true of the two writers: a promotion or a discard in this tab writes the stored list and, for a promotion, replaces the session's list with it (probe B8) | Finding **F-1** |
| D-2 | A6.3a.md 14: the smallest change for the connected send is "a refusal at the top of `sendNow` … while `promotionState` is unknown for a device version" | That refusal would not stop a finalized version whose block items are **known** and unresolved (probe K4), and at the top of the handler it is not a late check | Finding **F-2**: the correction is the gate itself, immediately before `connection.send` |
| D-3 | A6.3a.md 8.2: the browser fixture is "written only through the real writers" | Its promotion-related content is. Its ordinary finalized version is a hand-built definition stored with the storage writer (`writeRecord("versions", …)`), not through an approval | Immaterial: this review's fixtures use `createComposition` and `approveVersion` and reach the same results. Recorded as a precision |
| D-4 | A6.3a.md 7: enforcement at approval for an A2UI version "re-reads the record" | It does, once, before an awaited eligibility evaluation; nothing re-reads it before `authority.update` (probe V1) | Finding **F-3** |
| D-5 | A6.3a.md 10: the discard notice "stays visible when the last selected draft disappears" | Visible when other compositions remain ("Nothing selected"). Not shown when the project has no composition left ("No compositions yet") (probe U4) | Finding **F-4** |
| D-6 | A6.3a.md 5.3: with no device storage, session-only provenance is "all there is" | True of a library loaded without a store. The writer applies the same rule whenever it is passed a null store, including in a persistent workspace (probes F5, V4) | Finding **F-5** |

No discrepancy was found in the record's counts: 98 unit tests (69 intended failures and 29 controls at the checkpoint),
18 browser tests (16 and 2), twelve negative controls, and every CI figure agree with what this review ran or read.

## 3. Between the brief's expectations and the results

None in the figures. Two clarifications:

- **Overview ratio.** "Approximately 1.61 on the final head": 1.610 on `c12c789`; the code head `9eaca51` measured
  1.644. Both are from the CI logs. The recorded 1.714 excursion stands as an excursion.
- **Paths.** The architecture and implementation records and their evidence are under
  `docs/repositioning/d1-publication/functional/`; the preserved reviews, and this one, are under
  `docs/repositioning/d1-publication/`.

## 4. Build-directory effect in the default-artifact comparison

Building the default artifact at the checkpoint and at the candidate in two different directories gave 24 of 30
byte-identical files; three entry chunks differed although no default-artifact source changed. The differences are
webpack module identifiers, which follow the absolute build directory (the same sizes, the same tokens, different
numbers). Rebuilding the candidate's source in the checkpoint's directory gave 27 of 30 byte-identical, the remaining
three differing only in the build id and Next's render key. Both comparisons are kept
([scope/](scope/)) so that the first is not mistaken for a change. To do this the checkpoint worktree's three source
files were temporarily replaced by the candidate's and restored from git; that worktree was this review's scratch copy,
never a branch.

## 5. This review's own errors, corrected before any result was used

| # | Error | Correction |
|---|---|---|
| R-1 | Harness: a reference helper read `c.composition ?? c.id` and built wrong references | Corrected; all probes rerun |
| R-2 | Probe A passed the fixture object instead of its library to the approval: 36 spurious failures on the first run | Corrected and rerun; the kept output is the corrected run |
| R-3 | The first checksum verifier resolved manifest paths only against the manifest's own directory; some manifests are relative to the repository root | The verifier tries both bases ([probes/verify-manifests.py](probes/verify-manifests.py)) |
| R-4 | Probe K's fixture: the promoted Records table did not pass its own check, and the control refusal read "run the checks on this exact draft first" | The fixture applies the same example edit as the unit harness; the check is recomputed at the refusal, which is then the block's items |
| R-5 | Probes U3 and V4 tried to promote a packaged block in an own project, where "From a block" lists only surfaces accepted in Build | Moved to the Sample |
| R-6 | Probe V1's injection first landed on the authority's read transaction, before the gate read | Retargeted to the transaction after the gate read (`skip: 1`) |
| R-7 | Probe V4 had a placeholder assertion (`typeof status` is `object`) | Replaced by the invariant (a stored block-made draft has stored provenance); its failure is the reproduction |
| R-8 | Probe V4's last navigation after the reload timed out on a panel toggle | Made best-effort; the stored records, read directly, are the evidence |
| R-9 | The production fetch of `/index.html` is redirected, and a loop deleted the saved file | Restored from the fetch of `/` before the marker scan |

## 6. Probes that do not apply to the checkpoint

| | |
|---|---|
| Probe E/F | Calls `promotionState` and reads `loaded.source`, which the checkpoint does not have. Run on the candidate only; the checkpoint's behaviour for the same cases is covered by probes A to C |
| Probe B7 (the double read) | The checkpoint's writers read the record once; the injection point between two reads does not exist there. Its rows report `injected: false` and are not counted as reproductions |
| Probes U/V | The page probes drive the candidate's notice and Try again, which the checkpoint does not have. The checkpoint's page behaviour is covered by the implementer's browser spec run against the checkpoint (16 of 18 fail) |

## 7. Counting notes

- Probe totals count each design system and A2UI version separately: A 38, B 68, C 76, E/F 12 unit tests; K 8 and U/V
  20 browser tests.
- Probe B on the candidate has **10 failing tests by design**: B7's unavailable case (4: promote and discard, on each
  design system), B8 S1 and S2 (4) and B8 S3 (2). They are the reproductions of L-3, F-1 and L-4, kept failing so that
  the correction can be measured against them (F-1's four are meant to pass after it; the other six are recorded
  limitations). The mutation campaign's baseline
  therefore shows 10 failures for the review's probes before any mutant is applied.
- Probe K on the candidate has 3 failing tests (K3 twice, K4) and probe U/V has 4 (U4 and V4, at each A2UI version):
  the reproductions of F-2, F-4 and F-5. Probe V1 passes because it was written to describe what happens; what it
  records is F-3.
