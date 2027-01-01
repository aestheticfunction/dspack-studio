# Evidence for the closure of H4

For [../REQUEST-COUNT.md](../REQUEST-COUNT.md), section 10. Everything at Cloudflare was read with a session's read-only credential: by GET, and one analytics query, which changes nothing. Settings and identifiers are given as short digests.

- `merge/`: the check just before the merge, the merge, and the pull request's description. Copilot's review and its six comments, and what the merged code does with each (`copilot-claims.txt`).
- `before/`, `after/`, `final/`: every Worker, hostname, gateway, Access application and the credit, and public Composer's 29 served files: before the merge, after its deployment, and after `main`'s CI. `after/public-version-before-after.txt` and `after/served-before-against-after.txt` explain every difference. `after/pilot-off.txt`: the pilot's own checks.
- `after/reached.txt`, `final/reached.txt`: whether anything ran the pilot's Worker or its ledger. What the ledger holds needs the operator's sign-in and was not read. For comparison, the same query for 31 December until 16:00 UTC, the day of the rehearsal, gives 157 and 56 (`final/reached-on-the-rehearsal-day.txt`).
- `main-ci/`: run 53096956655, each job's steps and log.
- `review-preserved.txt`: the independent review's folder is the reviewer's, byte for byte.
- `tools/`: what made these. `state.sh`, `mirror.py`, `cf.sh` and `main-ci.sh` are those of H1's closure.
