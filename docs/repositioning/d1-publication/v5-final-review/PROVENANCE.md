# Provenance of this review

This folder is the independent, targeted final acceptance review of V5 (pull request #175), preserved unedited. Every
file here except this one is byte-identical to the review branch: the review commit's files, and nineteen output files
the review session left out of that commit and added afterwards (`bace600`), each matching the hash the review recorded.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 19 [screens/](screens/) and 12 files of [evidence/](evidence/): the scripts used, as `.txt`, and `SHA256SUMS` |
| Reviewed head | #175 at `adca753de0c9f197a568829b78be27eb6926a6e6`, on `main` at `e2ef6c780fb163e3cb423c98b0ddb2956eb6f432`; CI run [48170342875](https://github.com/aestheticfunction/dspack-studio/actions/runs/48170342875) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `f2a778a9ae4f9c3148d8cce83dd3859c8070789d` (parent `e9fa0f5`, the targeted acceptance of #177 and #178); it adds only this folder, 32 files |
| Brought onto `main`'s line | `git checkout f2a778a -- docs/repositioning/d1-publication/v5-final-review` on `main` after #175's merge (`f0d1754`), each of the 32 files then checked against the commit's blob, then this file. It travels in the first documentation commit after the merge, so the accepted head was not changed |
| Decision | **Accepted** by the product owner without conditions. #175 merged by merge commit `f0d1754` at the accepted head, with the production checks recorded in [../v5/ACCEPTANCE.md](../v5/ACCEPTANCE.md). The review's seven refinements (section 7) are carried into V6.0, the budget's as a watch item, not as extra CI runs. No further V5 review is needed unless integration changes the implementation materially; it did not (the merge's tree is `adca753`'s) |

## Recovered afterwards: the 19 output files

`evidence/SHA256SUMS` lists 49 files. Thirty were committed with the review; the other 19, everything under
`evidence/out/`, were not: the repository's `.gitignore` ignores every directory named `out/` (its third line, for
Next.js's build output), so `git add` in the review session passed over them without a warning.

The review session added them, unchanged, in `bace600f9ba38988f7e08f4aa58c0665dd28444e` on the review branch (parent
`6ca47fb`, the targeted acceptance of M1). They were brought here with `git checkout bace600 -- <each file>` in the
documentation commit that preserved that targeted review, on the branch after #180's merge (`28cf4cb`). Each blob
equals `bace600`'s, and `sha256sum -c evidence/SHA256SUMS`, run in this folder, verifies all 49 files against the
manifest committed with the review (its blob is the same as in the review commit).

They are the raw output behind section 8's evidence table. Their recorded hashes:

| File | SHA-256 recorded in `evidence/SHA256SUMS` |
|---|---|
| `evidence/out/allowance-probe-run1.txt` | `38951067a86f51a9c8fd50957f8e52898f7e8eea7beb7ab853ab6cf276ec712b` |
| `evidence/out/allowance-probe.txt` | `3c17e741185e3685846a34d4a0ca7d34e12b23f5255d4319b3734b598d1a6ae3` |
| `evidence/out/c13-head.txt` | `7b4d0718259fcad2103d9544356bf16d2ea79dd2682df2ea0269f3aa857a09ee` |
| `evidence/out/c13-reviewed.txt` | `7b4d0718259fcad2103d9544356bf16d2ea79dd2682df2ea0269f3aa857a09ee` |
| `evidence/out/ci-48170342875-extract.txt` | `ad82eaf07650e36e93201596f0faa98efcac62cbb813ed710a6e50c6f89a7a28` |
| `evidence/out/default-artifact.txt` | `936a63a5e3759d696a72fc61df7eeb6d8aac6543a9ac28a310df89bb83ba4549` |
| `evidence/out/default-suite.txt` | `9a091d777ea37fc5eb3b66300574c6efd7d64be15e75b745a979559cb9b6fefb` |
| `evidence/out/exp-focused.txt` | `6f51e353fcf1e665ad5d0b044d578f33ecab7f17186057b59bbc7015bedd9596` |
| `evidence/out/p01-v1-navigation.txt` | `2df0825e960f4d23ba8996a9fe103d92e7f6798ffdc099635420700a67795ba4` |
| `evidence/out/p02-v2-new.txt` | `e728115c85122093a1ac458deb43649fca709b072fa152cb4942d7d88293f03d` |
| `evidence/out/p03-v3-artboards.txt` | `2ddb7851aff198dfec835e5e1a7144264e5decb70ed763f216fb547b17637655` |
| `evidence/out/p03e-sheet.txt` | `c2ca444efd0cbc7a4fc95c4322e114378b211f589fb07753886a2e29dd42963c` |
| `evidence/out/p04-dialog-0.9.1.txt` | `2c594c9735b75b0512b5d322957378b6140d461751ff4caba99c47020db58079` |
| `evidence/out/p04-dialog-1.0.txt` | `d562840579ce8b5d4d4bdc18caf978a301a9143f0a8b6c773b09270c6fd2a654` |
| `evidence/out/p05-sweep.txt` | `f1cfe5dda56db27021daf95dd9f410c4e76a641c76009c5bbd8d73749261a2e4` |
| `evidence/out/p06-ticked.txt` | `a4c9eeb2f7e0f45ff59547094dc82fba75f57449cc5736e18ea179e4a7a0dd9b` |
| `evidence/out/titles-gone.txt` | `ecfaf569bcd96daf37d272b9a68d90c925c5e82f6654b8b23cbd7ffcdbd67dc4` |
| `evidence/out/titles-new.txt` | `ef81f12ddd770eaa7fc28f286545590cd694387c64c1d0599c9fb3ff1b6f6762` |
| `evidence/out/v5-runs.tsv` | `d2709054727d2049eb9d90a84cc6dcb151ca37dc4bddb1640535bc6ae0fe790c` |

A later review that keeps raw output beside its scripts should name the folder something other than `out`.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse f2a778a:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `dfc245dc2bda620f20a0c3312dfd3c8ce4807649` |
| `evidence/SHA256SUMS` | `66518ded616d24be2d22227472b4acc55930fb17` |
| `evidence/scripts/allowance.spec.ts.txt` | `e904687cb185510f97aa9f0c75da0c774983f8a4` |
| `evidence/scripts/lib.cjs.txt` | `e7c9be4420a30c040b248180a7030a71ee328c2a` |
| `evidence/scripts/p01.cjs.txt` | `67e8cf8951c6be314b0e90c34c08c0e102f6aa0c` |
| `evidence/scripts/p02.cjs.txt` | `8d999abcb81746d8bc3e5752781306d310a3e1bf` |
| `evidence/scripts/p03.cjs.txt` | `57332bfb0ac87cc1bc507d6d6f546ec85521e225` |
| `evidence/scripts/p03d.cjs.txt` | `0a9a3325f8da5da9581b4f86115c9d1663aca0f9` |
| `evidence/scripts/p03e.cjs.txt` | `055beb220a6a8cfced8af9104107765af8d116f5` |
| `evidence/scripts/p04.cjs.txt` | `de7b40cccb6c5c68f42d47551dbc701fdcf6f612` |
| `evidence/scripts/p05.cjs.txt` | `1222310bf40a05707f83c6f93e83691a8fe2d0cb` |
| `evidence/scripts/p06.cjs.txt` | `0e899bdd30cd2126b434ebc262b5e6e131632fb5` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/int-walk-300-1.0.jpg` | `ff4a517531f4081893145ba895d5657f37f14fcf` |
| `screens/int-walk-300-order-0.9.1.jpg` | `dd156e62de65e4a6947879cd9288f93164e10d30` |
| `screens/int-walk-320-0.9.1.jpg` | `624a6b3314298cd48ecb3dde37d68b7d8c6aa61a` |
| `screens/int-walk-dialog-0.9.1.jpg` | `5e69889ea52f14fb4aace1c044cb2310a726560d` |
| `screens/int-walk-send-focused-1.0.jpg` | `c1c0890b5e8194ec4e0d6d45f764b1ed2c773d37` |
| `screens/int-walk-step2-0.9.1.jpg` | `3cd37ddc04ba631d931ca124a7f0207ea1d9bf77` |
| `screens/sweep-overview-1440-1.0.jpg` | `2795e1663bbb9e1dbd07e61b873cb1371ee310ea` |
| `screens/sweep-screen-390-0.9.1.jpg` | `7d7694bb87a050c1ee1b418954e0a3009f35d70e` |
| `screens/sweep-storyboard-1440-0.9.1.jpg` | `dd082aa1aedb775a96d6be69c69013ca90395fe6` |
| `screens/sweep-walk-last-1440-1.0.jpg` | `a51464ea2b68be759e449e8d1f7be7af0e28cec3` |
| `screens/v1-build-390.jpg` | `5758cf263baef0db894e6e2a0843067907a7bde4` |
| `screens/v1-bw-open-preview-1440.jpg` | `55e66d69bf8841e9cffa714574b7b40adbca5271` |
| `screens/v2-new-journey-1440.jpg` | `84fba2e10747ee28a9a359d475ae838cdd321e51` |
| `screens/v2-new-journey-390.jpg` | `a557600d59675c63ffd0e901676a2ceef3298668` |
| `screens/v3-native-0.9.1-project-workspace-panels.jpg` | `4df76cf1960e0c31e601e2337376453724c1dadc` |
| `screens/v3-sheet-walk-0.9.1.jpg` | `a6c7a05d6ac08589b37f225f1571c72fa3b3d73d` |
| `screens/v3-ticked-earlier-0.9.1.jpg` | `7ea2ac29c5e358d2081158029e2a6c2d26df1f16` |
| `screens/v3-ticked-earlier-walk-1.0.jpg` | `d04c84e09f54e7d2d75174f606d9475a6a9abcdf` |
| `screens/v3-wireframe-1.0-invite-teammates-dialog.jpg` | `5a979f51b2a86263143e33ba51c27685a3c83dc3` |
