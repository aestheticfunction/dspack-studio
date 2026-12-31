# Evidence for the closure of H1

For [../H1-DEPLOYMENT-RELIABILITY.md](../H1-DEPLOYMENT-RELIABILITY.md), section 8. Everything at Cloudflare was read by GET, with a session's read-only credential. Settings and identifiers are given as short digests.

- `merge/`: the check just before the merge, the merge, the pull request's description, Copilot's review and what the merged check does with its claim (`copilot-claim.txt`).
- `before/`, `after/`, `final/`: every Worker, hostname, gateway, Access application and the credit, and public Composer's 29 served files: before the merge, 20 seconds after the deployment, and after `main`'s CI. `after/served-before-against-after.txt` and `after/public-version-before-after.txt` explain every difference.
- `main-ci/`: run 53030651338, each job's steps and log.
- `review-preserved.txt`: the independent review's folder is the reviewer's, byte for byte.
- `tools/`: what made these.
