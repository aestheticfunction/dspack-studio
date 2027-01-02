# Evidence for the closure of SW-1

For [../STALE-WRITES.md](../STALE-WRITES.md), section 13. Everything at Cloudflare was read with a session's read-only credential: by GET, and one analytics query, which changes nothing. The check that hosted AI is off also sends the one request that CI sends, which is refused before any provider is called. Settings are given as short digests.

- `merge/`: the checks just before the merge, the merge, and the pull request's description as it stood.
- `before/`, `after/`, `final/`: every Worker, hostname, gateway, Access application and the credit, public Composer's 29 served files and its deployments, the pilot's own checks and hosted AI off: before the merge, after its deployment, and after `main`'s CI.
  - `before/state.txt` and the served files are the same as H3's closure left them.
  - `after/served-compared.txt`: public Composer before and after is the same program, no difference unexplained.
  - `after/public-version-before-after.txt`: the Worker's code is unchanged.
- `main-ci/`: `main`'s run, each job's steps and log.
- `review-preserved.txt`: the review is the reviewer's commit, byte for byte, and the implementation's evidence is as accepted.
- `after-merge-s8-at-1.0.txt`: the Back button's test, which as merged runs at 0.9.1 in both suites, run at 1.0.
- `tools/`: H3's closure tools, unchanged, and `snapshot.sh`, which runs them.
