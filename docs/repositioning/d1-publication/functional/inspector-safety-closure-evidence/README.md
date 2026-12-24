# Inspector Interaction Safety's closure: the merge, main CI, production and the closure summaries

The evidence for the formal closure ([../INSPECTOR-SAFETY.md](../INSPECTOR-SAFETY.md), section 51). Every reading is read-only: git, GET requests to GitHub, Cloudflare and the live
site, and the repository's own verifier and specs, unmodified (the verifier also sends the one POST that shows `/api/propose` refused). The only writes were the two authorized calls:
marking #200 ready, and merging it pinned to the accepted head. Nothing was deployed by hand and nothing was rerun.

| Path | What it holds |
|---|---|
| `identities.txt` | Every identity, read directly |
| `merge/` | `premerge.txt` (`tools/premerge.sh`); `manifests-premerge.txt`, every manifest from clean extracts of the accepted head and of the final review; production before the merge; the two calls' responses; `merge.txt` |
| `preserved/` | The final review committed unedited at `9bdd193` |
| `ci/` | `pr/`: the accepted head's run. `main/`: the merge's run, with the Workers Build's summary. `red/`: the complete `test` logs of the eight red pull-request runs. `ci-history.txt`: every run, candidate to `main` (`tools/ci_row.py`) |
| `production/` | Deployment, settings and authority after the merge and after main CI; the hosted-AI verifier, twice; the served files against the merged default build, and their SHA-256, twice; `mirror-vs-c52fc021.txt`, against the last closure's; the guard over the served files; spot checks; the live-site specs |
| `isolation/` | The merge's three artifacts and `main`'s earlier default (`tools/build-merge-main.sh`); the default against `main`'s, and the experimental and local-only against the accepted head's |
| `post-merge/` | The unrequested automatic review of #200 |
| `tools/` | Adapted from interaction readiness's closure: `premerge.sh`, `build-merge-main.sh`, `prod-closure.config.ts`. Unchanged: the rest |
| `SHA256SUMS` | SHA-256 of every other file here |

Redaction: the Cloudflare account id is `<account>` wherever it would appear, and the Workers Build summary has no dashboard links. The mirrored files are not committed; their SHA-256 are.
