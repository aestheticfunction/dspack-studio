# Provenance of this review

This folder is the independent, targeted acceptance review of M1 and the retry's focus in V6b (pull request #180),
preserved unedited. Every file here except this one is byte-identical to the review commit, including its raw outputs
under `evidence/out/`, which the earlier two reviews' commits had lost (see
[../v6b-review/PROVENANCE.md](../v6b-review/PROVENANCE.md)).

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with its 11 [screens/](screens/) and 17 files of [evidence/](evidence/): ten raw outputs, six scripts as `.txt`, and `SHA256SUMS` |
| Reviewed head | #180 at `58842760483d40f7e8c28ba465af221c99a1c8b0`, on `main` at `82a0f394dd885d973cabb143c1a1051b7becd1f9`; CI run [48401376086](https://github.com/aestheticfunction/dspack-studio/actions/runs/48401376086) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `6ca47fb5dd0739e3b675156482bbf72e70868e22` (parent `a688afc`, the independent review of V6b); it adds only this folder, 29 files |
| Brought onto the B1 branch | `git checkout bace600 -- <each file>` on `main` after #180's merge (`28cf4cb`). `bace600` is the review branch's next commit; it holds this folder unchanged from `6ca47fb` (`git diff 6ca47fb bace600` over it is empty). Each of the 29 files was then checked against `6ca47fb`'s blob, then this file was added. It travels in the first documentation commit after the merge, so the accepted head was not changed |
| Verified | `sha256sum -c evidence/SHA256SUMS`, run in this folder: all 28 listed files match. The manifest's blob is the review commit's |
| Decision | **Accepted without conditions** by the product owner. M1 is closed. #180 merged by merge commit `28cf4cb` at the accepted head, with the production checks recorded in [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md). The review's six refinements (section 7) are accepted as non-blocking: R1 and R4 go with B5 (names); R2, R3 and R6 go to the V6 close with the deferred-focus correction; R5 is closed within the remaining V6 work. No further M1 review is needed unless integration changes the implementation materially; it did not (the merge's tree is `5884276`'s) |

## The files here

The blobs, as `git hash-object` reports them here and `git rev-parse 6ca47fb:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `499d2ed0a8d20fd8e46bc9c2389bf6b3c3bf1743` |
| `evidence/SHA256SUMS` | `a63bf8842b7514077b61c5c74b10530ccb85857f` |
| `evidence/out/ci-48401376086-extract.txt` | `905a91870c2966a89af9d18193c6037044b8c7c7` |
| `evidence/out/isolation-default-artifact.txt` | `3d283082ba9f6a3b9c3426e4bab31dbd18f9ddb1` |
| `evidence/out/isolation-marker-checks.txt` | `c1f1c9a0998264483ab69c94d1e4b8e0955e3c7d` |
| `evidence/out/local-failing-first.txt` | `0eb5b4f22f5d3bd775b0d92f2ba39b78e4949eb1` |
| `evidence/out/local-v6b-spec.txt` | `cec676a963b96372b242d2908308a1399ee0db67` |
| `evidence/out/q01-what-is-sent.txt` | `6f41b84c9b4890a7ddb162b051e3bc0ccbb3a02f` |
| `evidence/out/q02-outcomes.txt` | `b54e9b6dab35dd36c9324abf9f9bac043e498cf6` |
| `evidence/out/q03-focus.txt` | `97d8681c07710c7a4d7910928c5a0e96fe95b3d0` |
| `evidence/out/q04-followups.txt` | `fa83c6a3209781afd2b131ab67a49e39df66a04b` |
| `evidence/out/q05-words.txt` | `73be45dfcdd7e9e84d3709e8b46fc27f557e6dd7` |
| `evidence/scripts/lib.cjs.txt` | `e6a93303cf3aa7288159b4c42ea1605fe597e8c2` |
| `evidence/scripts/q01.cjs.txt` | `2832e118954fb48922ad877c11dae9e7fe291f5f` |
| `evidence/scripts/q02.cjs.txt` | `0207ea6f23258f3af6c9629a15116354cc8a7b10` |
| `evidence/scripts/q03.cjs.txt` | `c0d63fdc0d04ab71e352b8672ba1311fed88ccf9` |
| `evidence/scripts/q04.cjs.txt` | `fc3eb2a0acb5369eec8411d68cbecdb99f985f4f` |
| `evidence/scripts/serve.mjs.txt` | `28694b670b28118b0ad8442f865ae769dc094869` |
| `screens/q01-rows-after-retries-and-changes-1440.jpg` | `b07450d9d18c6943e7cf3419522b695b7f7dd1ce` |
| `screens/q02-a-passed-then-passed-both-kept-1440.jpg` | `4755d287549f9596b696cf2a61e00e3e667e8155` |
| `screens/q02-b-passed-then-refused-note-1440.jpg` | `68d0283a591d12700b889f3651a3348e0a13fc86` |
| `screens/q02-d-refused-then-passed-1440.jpg` | `21fbff1964dffa2a63fa745406490dd14a28924a` |
| `screens/q03-01-typing-name-kept-1440.jpg` | `c0a63d846a7432aa46e30a5c226c460e1693ae7c` |
| `screens/q03-17-typing-name-kept-390.jpg` | `3efe2e2d615a48cef1060fdb3b105dcf46e01c49` |
| `screens/q04-04-selection-changed-beneath-open-dialog-1440.jpg` | `5cf688cb925a7f0e0c1e6bb7b11fce8346ce591d` |
| `screens/q04-07-retried-draft-on-stage-390.jpg` | `77ee88c88dc57a4013e1c0357ffbcefede0ae71e` |
| `screens/q04-10-try-label-lost-after-leaving-build-1440.jpg` | `1c175b991a73e201e6caf0561e3c75506720fb06` |
| `screens/q04-12-change-retried-after-source-kept-1440.jpg` | `b7477a4631e577a66978bcf46bee33343f8a7d30` |
| `screens/q04-12-two-alternates-1440.jpg` | `364f9ba69149dc4b822dfe1e4761476962f8233e` |
