# N7 at a51cdd4: bounded local investigation (Option A)

Local only. No tracked file was changed, nothing was pushed and GitHub CI was not rerun. The original CI evidence is in
../ci-a51-original/ (write-protected copy; its SHA256SUMS verify) and ../ci-a51/.

Artifact: apps/composer/out-experimental rebuilt at a51cdd4 (code identical to 3b678be): n7-build.log.
Browser: /opt/pw-browsers/chromium through specs/exp.config.ts and specs/pw.config.ts (the repository's config read
unchanged; only the browser path, trace and output directory differ), as in the A6.3b evidence.
Machine: 4 cores, 15 GB; the CI runner was ubuntu-latest (public repository: 4 vCPU, 16 GB), 2 workers.

| Folder | What | Result |
|---|---|---|
| p0-invalid-browser-launch | Unmodified N7 x20 with the repository config | Invalid: browser executable missing (no test ran) |
| p1 | Unmodified N7 x20, 2 workers (N7 beside N7), traces retained on failure | 20 passed |
| p2 (+ p2-load) | Unmodified N7 x30 in one worker, the experimental suite in another (CI's shape) | 30 passed |
| d0 | Instrumented copy (specs/n7-diag.spec.ts: N7 parts 1-2, observation only) x2 | 2 passed |
| d1 (+ d1-load) | Instrumented copy x40 beside the experimental suite | 40 passed; diag.jsonl has every look at the staged restore's lock |
| probe-v1 | Probes A (2 s) and B (1.5 s) x3, first version (no precondition check; next showing read too early) | Kept; superseded |
| probe-v2-server-stopped-after-4 | Probes x6, stopped when the background server reached its time limit | 4 valid results before the stop |
| probe | Probes A (2 s) and B (1.5 s) x6 with preconditions recorded | A: 0/6 symptom (this tab's second look came after the hold); B: 5/6 symptom |
| probe-a4 | Probe A with a 4 s hold x5 | 5/5 symptom |
| what-b*.jsonl, what-b-shows.png | What the reloaded tab shows; when Projects mounts in each tab | The reloaded tab reopens "Pilot copy" on Build; each reloaded document looks at the lock before Projects is shown |

No unmodified or instrumented run failed, so no trace was retained (traces were set to retain on failure).
"Symptom": no "did not finish" row within the test's 5 seconds, with the journal "staged", the id not listed and the
restored content intact; in every such case the row was offered on the next showing.
