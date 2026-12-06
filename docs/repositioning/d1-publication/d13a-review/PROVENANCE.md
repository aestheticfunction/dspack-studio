# Provenance of this review

This folder is the independent designer-first review of D1.3a, preserved unedited. Every file here except this one is
byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 19 [screens/](screens/) |
| Reviewed head | `986b290aba23d2fc742bd1837fee75bf4184074d` (PR #166), base `c8039f6b6e12f531ade96b605b7d374f71b464c6` |
| CI on the reviewed head | Run [47582799292](https://github.com/aestheticfunction/dspack-studio/actions/runs/47582799292), `pull_request`: `test` and `protocol-p0` succeeded |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `d0a1cd3b0aca6e5fe2493e9527d6d6988e054560` (parent `4921119`; it adds only this folder) |
| Brought onto the D1.3a branch | `git show d0a1cd3:<path>` for each of its 20 files, each checked against the commit's blob, then this file |
| Verdict | ACCEPT WITH CONDITIONS, accepted by the product owner in "D1.3a remediation and visual-experience reassessment" |

The blobs, as `git hash-object` reports them here and `git rev-parse d0a1cd3:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `5d778e53081effcb2e4878f7db8a82b1ab8a57e4` |
| `screens/01-shadcn-new-composition-default-purpose-1440.jpg` | `b0498f2b0bc18b6f3c5d5535f2ecd73d59610a83` |
| `screens/02-shadcn-first-draft-refused-1440.jpg` | `81f4cac130aa53187bb3bd887e22c25425056254` |
| `screens/03-shadcn-purpose-control-reverts-1440.jpg` | `b51c5a7ffa327eae71bd022a720abbf257f51207` |
| `screens/04-shadcn-insert-list-1440.jpg` | `b089eef9d5d23d7f6c13e64696a9c6469828c203` |
| `screens/05-shadcn-form-text-cannot-be-edited-1440.jpg` | `90fc92402cfc196f90c63cc2414c1fc426b05b1b` |
| `screens/06-shadcn-form-action-sends-nothing-typed-1440.jpg` | `cfbd416594d2b1ddf9ff8361bea9a7c5267c12b2` |
| `screens/07-astryx-delivery-slot-approved-action-1440.jpg` | `23f6767b9a5a7df9bab1980d01ffdc60c45813d4` |
| `screens/08-from-a-block-offered-1440.jpg` | `9daaffd08a74590df31178632e39452adcc3e1ab` |
| `screens/09-promotion-report-heading-clipped-1440.jpg` | `9b3ad82b6270c35ecee5a0a1bf219c1bdc3a4921` |
| `screens/10-promoted-draft-unresolved-1440.jpg` | `98876b4a8fe550d66157fba21edc62daf1c4cc7d` |
| `screens/11-remove-them-does-nothing-1440.jpg` | `3f137a8ddac47951ebafb20401f7a790e406a517` |
| `screens/12-projects-same-name-1440.jpg` | `891b88cd5a5f9034d70cdd55fc533590222dc06b` |
| `screens/13-delete-states-compositions-1440.jpg` | `345142d80bdbe7e002f60e65e02bd99e232b1bcc` |
| `screens/14-sample-legacy-work-in-place-1440.jpg` | `af0fad070d6038438196adcdb45f3c2ee24fe546` |
| `screens/15-project-composition-390.jpg` | `5d6e87266a74ea965e1a23fa0faa755b137ecaed` |
| `screens/15-project-composition-820.jpg` | `7b347c20a5678ada808e252469531238b4ceb840` |
| `screens/16-list-drawer-390.jpg` | `0797955ca13cccd64256afd72856eae4e9b4aba3` |
| `screens/17-both-panels-after-resize-1024.jpg` | `832f449786c2d1b061480ad4f8227025af6eb9ce` |
| `screens/18-stale-message-after-passing-check-1440.jpg` | `7eaee5531937bcc0a65d25e6b1897e91a5b2f7dd` |

The review was written in its own session by a different reviewer from the one who implemented D1.3a. Its findings,
figures and judgments stand as written; they describe the reviewed head.

The owner accepted the review's findings on project identity, persistence, legacy preservation and authority
isolation, and did not reopen the accepted architecture. The six conditions of its section 12 are all to be
resolved, including conditions 5 and 6, which the review allowed to be recorded as known limitations instead. How
each was resolved is in [../d13a/REMEDIATION.md](../d13a/REMEDIATION.md).
