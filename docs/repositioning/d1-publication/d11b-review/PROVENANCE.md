# Provenance of this review

This folder is the independent review of D1.1b, preserved unedited. Every file here except this one is
byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 15 [screens/](screens/) |
| Reviewed head | `edc731dd176b3c2f9a5005b307a5b60c8a9174ce` (PR #164), base `5bc4effff6858cde163fa9b6ff53efe43a3713ea` |
| CI on the reviewed head | Run [47483152763](https://github.com/aestheticfunction/dspack-studio/actions/runs/47483152763): `test` and `protocol-p0` succeeded |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `6b545f79b52507d4b00ba5105430cfa36c9d8744` (parent `c36c37b`; it adds only this folder) |
| Brought onto the D1.1b branch | `git checkout 6b545f7 -- docs/repositioning/d1-publication/d11b-review`, then this file |
| Verdict | CHANGES REQUIRED: B1 to B4, accepted by the product owner |

The review was written in its own session by a different reviewer from the one who implemented D1.1b. Its findings,
figures and judgments stand as written; they describe the reviewed head.

Its dispositions stand until the corrections are verified. In particular, AC21 (not met beyond one group: B1, B2),
AC22 (met in part: B4) and D1.1b's requirement 1 (not met for a masked version: B3) are not independently accepted.
The corrections, and the evidence for them, are recorded in [../d11b/REMEDIATION.md](../d11b/REMEDIATION.md), for the
diff-only review the owner has asked for.
