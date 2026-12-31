# The independent review of H1 (pull request 208): its evidence

The review itself is [REVIEW.md](REVIEW.md). Candidate `a9c5c57aef78e6a43b54e05d7fdfd703bbb4831e`, tree `c491951c`, baseline `eb54539a`. Made on 31 December 2026 (UTC), in a scratch copy of the candidate; nothing in the candidate was changed.

| | |
|---|---|
| `probes/repro.mjs` | The pinned tool's real `deploy`, against a server on this machine that records the requests itself. The baseline's and the candidate's configurations, from git objects. `node probes/repro.mjs <absolute path of a checkout of the candidate>` |
| `probes/challenge.mjs` | 39 answers given to `checkPilotHostname`, with a stub of this review's own. Same argument |
| `probes/my-controls.mjs` | 16 negative controls beyond the author's 30. From the root of a clean checkout of the candidate, with its dependencies installed. It puts each file back |
| `outputs/repro.txt`, `challenge.txt`, `my-controls.txt` | What each printed |
| `outputs/candidate-tests.txt` | The reviewer's commands of H1, section 7 |
| `outputs/failing-first.txt` | The candidate's tests against the baseline's configuration, check script and workflow |
| `outputs/author-controls-rerun.txt` | The author's `controls.mjs`, run again |
| `outputs/live-read.txt` | Cloudflare, read by GET with this session's credential, without identifiers. Not the pilot's token |
| `outputs/github.txt` | The pull request, the commit CI tested, the runs, the ruleset, and what GitHub would not show this session |
| `ci/run-53001555643-*.log` | The two job logs of the candidate's only CI run |
| `ci/run-52855770672-deploy-step-excerpt.txt` | The deployment step of the original failed run, without the uploaded files' names |

The three probes need the npm registry once, to fetch `wrangler@4.146.0`. They reach nothing else: the tool is given an address on 127.0.0.1 and a closed port as its proxy.

`sha256sum -c SHA256SUMS` from this folder.
