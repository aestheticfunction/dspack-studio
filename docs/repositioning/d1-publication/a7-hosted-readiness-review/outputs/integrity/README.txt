Section 6 of the review (integrity, regression and evidence): what each file here is. Made 29 December 2026, 23:00 to 23:15 UTC.

01-identity.txt                         candidate, tested merge and baseline: ids, trees, parents, the pull request, the checkout line of the passing run's log
03-archive-manifests.txt                the owner's archive: its three SHA256SUMS checked, what no manifest names, counts by folder
03b-archive-vs-candidate.txt            the archive's files against what the candidate already holds (by content), the candidate's three zips included
04-manifests-candidate.txt, -main.txt   every SHA256SUMS under docs/ in a clean extract; the one inherited exception; the five new manifests' coverage
05-build-*.txt, 05-guard-*.txt          clean-checkout builds (contracts, default, experimental, local-only) and guards (default artifact, local artifact, experimental deploy, pilot deploy)
05-composer-unit-tests.txt              pnpm --filter composer test, first run, on a machine at load 10: 2,641 passed, 5 timed out at 5,000 ms
05-composer-unit-tests-two-files-again.txt   the two files of those five, alone: 104 of 104
05-typecheck.txt                        composer and block-bench
06-default-artifact-main-vs-candidate.txt    the default artifact of main and of the candidate, three ways, and the candidate's own tool
06-public-worker-module-graph.txt       the public Worker imports nothing of the pilot
07-isolation-strings.txt                the pilot's strings in the three artifacts
08-diff-scope.txt                       all 281 changed paths by kind
08-gate-integrity-sweep.txt             skips, focus, retries, pragmas, timeouts in the diff outside docs/
08-pre-existing-tests-diff.txt          the two pre-existing test files that changed
09-decisions-reconciled.md              the owner's decisions in order: in the candidate, only in the archive, superseded
10-cloudflare-read-only.txt, 10-cloudflare-versions-dns.txt   Cloudflare by GET: Workers, deployments, versions and their bindings, gateway, credit, usage, Access, DNS
10-verify-hosted-ai-off-config.txt      the repository's verifier, --config-only
10-github-side.txt                      workflows, runs, dispatches, deployments
11-production-served.txt                the 29 served files against the closure's record
11-production-public-api.txt            GET and OPTIONS on the public API; the future pilot hostname today
../../ci/runs.txt                       the four CI attempts, with main's run beside them
../../probes/integrity/                 the scripts that made these
