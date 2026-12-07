# Provenance of this review

This folder is the independent checkpoint review of V4 (pull request #169), preserved unedited. Every file here except
this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 32 [screens/](screens/) |
| Reviewed head | `9ac312fda58af7ffd6ab610ae283a33eb7e170ab` (PR #169), base `c0379bfa4dda853de5e08c8ce9d0a27640589740` |
| CI on the reviewed head | Run [47739354264](https://github.com/aestheticfunction/dspack-studio/actions/runs/47739354264), `pull_request`: success |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `71dca82a82af1765b9dab708653a9317d3214173` (parent `f2ddd49`; it adds only this folder) |
| Brought onto the pull request's line | `git show 71dca82:<path>` for each of its 33 files, each checked against the commit's blob, then this file |
| Decision | **Accept with conditions** (K1 to K5, its section 8.2). Accepted by the product owner, who directed K1 to be resolved before #169 merges, K2 to K5 to be closed in a separately identifiable V4.1 increment before V5, and authorized C5a and C5b together as a separate catalog increment |

The blobs, as `git hash-object` reports them here and `git rev-parse 71dca82:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `aecb3b26ef2dcb8576baba9d087db528a52d1632` |
| `screens/01-projects-first-visit-1440.jpg` | `5aac0210d976fc4a0f64aba7e6c420b985feca0b` |
| `screens/02-projects-first-visit-light-390-full.jpg` | `d68acfb5dc2337aa033bcdf8c38069f8a93b0455` |
| `screens/03-projects-with-a-project-1440-full.jpg` | `8a3f7f2486e3544fde43f60900b1f047d0dd265f` |
| `screens/04-new-project-dialog-1440.jpg` | `e4ec66387b5249db9b0ced75b63eb6978d907f5b` |
| `screens/05-example-read-only-1440.jpg` | `5a7c7772e311a817c8958500ad61df92cdd59c0b` |
| `screens/06-build-first-visit-shadcn-1440.jpg` | `21411fb93844637e8916d01ce83732febe42f7b3` |
| `screens/07-build-first-visit-shadcn-1440-full.jpg` | `1d906143b002635d14a2fd348bba418aa6b019f1` |
| `screens/08-build-first-visit-astryx-light-1440.jpg` | `8f9880f97466e257e43e42986f0026525d565ab4` |
| `screens/09-build-first-visit-shadcn-light-390-full.jpg` | `1c069572ef69814a9da9525b073719fff9541e4e` |
| `screens/10-build-first-visit-shadcn-820.jpg` | `5868275f9bce8715e81ae952ce590c61405dd9a4` |
| `screens/11-walkthrough-step-2-1440.jpg` | `0b26bc8d437b2e6980b5ccf5fb6f8e4c5dc72d56` |
| `screens/12-typed-request-replay-1440-full.jpg` | `78e22b62c02071c418a71c90600ae8ce160e268c` |
| `screens/13-shadcn-starter-result-1440-full.jpg` | `68dec1b279b2c39cda4093fa09c4158aa010ed7e` |
| `screens/14-astryx-starter-result-1440.jpg` | `8b1e45f9a9c5872c89aaf9d4d5e9ced5c566e57f` |
| `screens/15-build-active-astryx-390.jpg` | `d4b1ea76841b7f17121021cd23d40ebbcaff688a` |
| `screens/16-second-starter-result-off-screen-1440.jpg` | `67995c221853607878fcabce130e147a0b6460e7` |
| `screens/17-journey-outline-1440.jpg` | `6941132271cde1e6a2e8dff70a69b1cb4b28ca7e` |
| `screens/18-journey-built-1440-full.jpg` | `00d4bb9d3c495cbc85589112bd6b98d3257d1cdf` |
| `screens/19-flows-walk-1440.jpg` | `5e192bb04b59b1ece80e3e84835d314ee8425309` |
| `screens/20-compositions-empty-1440.jpg` | `b7e06d9044a768c171025b8a4532349a145852ba` |
| `screens/21-new-composition-dialog-1440.jpg` | `a46eef1f463fd20c2b25809dd6207f7c3a81b3b6` |
| `screens/22-new-composition-from-a-block-empty-1440.jpg` | `19b9ae19056febb4e2d7b37717299b19b1b4d3fd` |
| `screens/23-gallery-shadcn-1440.jpg` | `f6c6719e9f2c977e2e0ec6c03805c23739ce7dcb` |
| `screens/24-gallery-astryx-refused-1440.jpg` | `b5e82a702eacbc6e3c06233a1acaf133662c6234` |
| `screens/25-gallery-sample-withdrawn-1440.jpg` | `af9616f96ab0b3b6e19096d5cdcaf4e25d130b33` |
| `screens/26-gallery-sample-light-820.jpg` | `db0133c2ba9a266d248eb182febcdf7ed809741f` |
| `screens/27-gallery-shadcn-light-390.jpg` | `2836850fd7427865d65c9c9bc8970a7747ccd2be` |
| `screens/28-v40-draft-version-menu-1440.jpg` | `05c0056a22757fef44bec6ba14c1ac37e59ce8ae` |
| `screens/29-v40-discard-dialog-1440.jpg` | `356dbbf9044dc7d540f2a8ca5126199f1471a06c` |
| `screens/30-v40-draft-1024-inspector-open.jpg` | `19723b1ac41afdd430c42dcc41cbf8e2edd1aa3d` |
| `screens/31-insert-panel-select-entry-1440.jpg` | `e9fe1c270955ab5be68b65238cb5b5d283227312` |
| `screens/32-canvas-select-operable-1440.jpg` | `9e4d7116a87090f69f3eed6c6544e70e90e66319` |

The review was written in its own session by a different reviewer from the one who implemented V4. Its findings,
figures and judgments stand as written; they describe the reviewed head, not anything built after it.

What the owner accepted from it, and how K1 was resolved and V4 integrated and verified, is in
[../v4/ACCEPTANCE.md](../v4/ACCEPTANCE.md).
