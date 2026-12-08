# Provenance of this review

This folder is the independent targeted review of #173's conditions L1 to L4, preserved unedited. Every file here
except this one is byte-identical to the review commit.

| | |
|---|---|
| Review | [REVIEW.md](REVIEW.md), with 11 files of [evidence/](evidence/): the default spec's run, the seven mutations repeated on an untracked copy and the script that made them, the probes of the page-change check and their specs, the measurement of the workspace spec's wait, the workspace spec's runs quiet and under load, and the two temporary configurations used |
| Reviewed head | #173 at `c610fff9813a4a6442472a1b8c9981f80aa2c948` (CI run [48051822375](https://github.com/aestheticfunction/dspack-studio/actions/runs/48051822375)), against L1 to L4 of the checkpoint review at `8b1623c` ([../v5-review/REVIEW.md](../v5-review/REVIEW.md), section 2.4) |
| Review branch | `claude/af-composer-d1-critique-kt764z` |
| Review commit | `549371044500367f496e9aa307e1e15ac899e3c1` (parent `8b1623c`, the checkpoint review; it adds only this folder, 12 files) |
| Brought onto `main`'s line | Carried by #174, the next integration, as the owner allowed, rather than by another push to #173's accepted head. `git checkout 5493710 -- docs/repositioning/d1-publication/173-l1-l4-review` on #174's branch after `main` (with #173's merge, `bc507da`) was merged into it; each of the 12 files then checked against the commit's blob, then this file |
| Decision | **Accepted** by the product owner: L1 to L4 are closed and no merge blocker remains. #173 merged at its accepted head by merge commit (`bc507da`); its integration and production verification are in [../layer-order/ACCEPTANCE.md](../layer-order/ACCEPTANCE.md). The three refinements of section 5 are recorded there as nonblocking maintenance, with no CI cycle started for them alone. The correction in section 6 to the checkpoint review's F1 screens is kept and applies to F1's own pull request: its before-and-after evidence must show the overflow |

The blobs, as `git hash-object` reports them here and `git rev-parse 5493710:<path>` in the review commit:

| File | Blob |
|---|---|
| `REVIEW.md` | `2c35cbd5d7a981a8c04ec6110142d40dd445d93e` |
| `evidence/default-spec.txt` | `9db429497cb6971c748a74bdf2add133231722cc` |
| `evidence/mutate-copy.py` | `291c769d56b3f4a28cc124862b2451b4c3ee679f` |
| `evidence/mutations.txt` | `3df067b66ce989bf4140e56a500161c3629c7ff5` |
| `evidence/probe-controls.spec.ts.txt` | `0315eaa974988336d21a11430ece01de4f548695` |
| `evidence/probe-wait.spec.ts.txt` | `5b5876954a10b1e58375bb8aaf9a27faf71e4658` |
| `evidence/probes.txt` | `c0d2a72a650bda30feb294ad5e0efcd5f6ef6c6e` |
| `evidence/tmp-exp.config.ts.txt` | `efcbdb85b7ae2d3d916763914923ce8a01cf534c` |
| `evidence/tmp-smoke.config.ts.txt` | `3eb48e6e5ebc0d6b1ef5b92c6f4776ef8c5a04ef` |
| `evidence/wait-probe.txt` | `c8dba8c9e03e79f025e79b1d1601eba705472102` |
| `evidence/workspace-load.txt` | `888381298380ea045b091fe341210246849eeb77` |
| `evidence/workspace-quiet.txt` | `cebdd2f7ebe1bb3f43b719b4d8d3c9520bbd31f8` |
