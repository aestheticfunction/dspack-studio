# Provenance of this review

This folder is the targeted independent acceptance of condition C-1 on pull request #185 (the V6 close), preserved
unedited. Every file here except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with 20 files of [evidence/](evidence/): 13 raw outputs under `evidence/out/`, six scripts as `.txt` under `evidence/scripts/`, and `SHA256SUMS`. It has no screens |
| Reviewed head | #185 at `c61a24bd4f0c4397cb123decaf7ff253fe858a75`, on `main` at `ed8c481930110d7276941330a884d2a3412465d4`; CI run [48767502400](https://github.com/aestheticfunction/dspack-studio/actions/runs/48767502400) |
| Verdict | **ACCEPT**, no conditions. One nonblocking observation (focus when a notice changes its dock), recorded as N-10 in [../v6/V6-CLOSURE.md](../v6/V6-CLOSURE.md) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `ea9319e8092b8f63504f617d1ff685d7eed69d02` (parent `2efce6c`, the final V6 review, preserved in [../v6-final-review/](../v6-final-review/)); it adds only this folder, 21 files, and changes nothing else |
| Brought onto `main`'s history | After #185 merged (`e3160cf`), not on the accepted head, as the owner directed: `git checkout ea9319e -- docs/repositioning/d1-publication/v6-c1-review` on a branch from `e3160cf`, then each of the 21 files checked against the review commit's blob (`git hash-object` against `git rev-parse ea9319e:<path>`): all equal. Then this file was added |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 20 listed files match (the manifest lists every file but itself). The manifest's blob is the review commit's |
| Decision | **Accepted** by the product owner without conditions. #185 was merged at the accepted head with a merge commit, `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`, whose tree equals the head's. The integration checks are in [../v6/V6-CLOSURE.md](../v6/V6-CLOSURE.md), section 3 |

## The ignored directory, checked

The repository's `.gitignore` ignores every directory named `out/` (its third line). That rule matches this review's
`evidence/out/`: `git check-ignore --no-index -v` names `.gitignore:3:out/` for its files.

Nothing was lost. The review commit holds all 13 files under `evidence/out/` (`git ls-tree ea9319e`), and `git
checkout <commit> -- <folder>` stages a tracked file whatever the ignore rules say: `git diff --cached --name-only`
listed all 13 before the commit, with the other eight files of the folder.

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse ea9319e:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `ee1838ae2b448852b01ae48232aa7cb724e0e2c0` |
| `evidence/SHA256SUMS` | `20ffd2b01743fe69bbdbdd9a5b59551c4a3096c5` |
| `evidence/out/c1-tests-against-69183f4.txt` | `4905c8d29e5cf0c1c62a454e9f3c29e27523d0b4` |
| `evidence/out/ci-48761902150-deafe80-extract.txt` | `ae07e85e4a1dfcdc865fbd857f7dd597b5ae5fa0` |
| `evidence/out/ci-48767502400-extract.txt` | `8dcaf98c98f643acf57aa558f372d0960dc9177e` |
| `evidence/out/default-and-local-artifact-compare.txt` | `151f0f6c4c9b7487b92f15a450c991a3a47b4e69` |
| `evidence/out/p1-abc.txt` | `166afd609e7c4719a87b14d33701cd35e84476b8` |
| `evidence/out/p1-def.txt` | `c8ed6839466048ca17eef7fd542628b69e9c8049` |
| `evidence/out/p1-gh.txt` | `724fe95e9d528ec771e2746d2db02754066850fb` |
| `evidence/out/p1-ijk.txt` | `6d9873443dc4257402ae5aa137e572e6869289d9` |
| `evidence/out/p1-lm.txt` | `b7664d9f936e2dc886b8d56c5b791f1c77505320` |
| `evidence/out/p1-n.txt` | `64572aab7dd3268e0b94243b1d15de05804bde36` |
| `evidence/out/p2-v6c-gap.txt` | `a5cde37992a5ba7ab70055c5d88c5cbd50bb6361` |
| `evidence/out/provenance-spot-check.txt` | `04616f504a5985aeb0b0187d04d5f9867318df58` |
| `evidence/out/tests-at-head.txt` | `a9c8148f5d087ac33c55e5578598160f415b5feb` |
| `evidence/scripts/build.sh.txt` | `e17b6ac8a85f7846926e2f7394d169e12cdc99b3` |
| `evidence/scripts/dump.cjs.txt` | `70041d5feb699ee0c53ec32291f1b59088cc0987` |
| `evidence/scripts/lib.cjs.txt` | `190c948e0ba39afe7470abc45acbd08cd566b693` |
| `evidence/scripts/p1.cjs.txt` | `b5117ad665d4613762a26951a900f8801600afbc` |
| `evidence/scripts/p2.cjs.txt` | `4320d0a1686439bb4b6df56d1bffd390801d66df` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
