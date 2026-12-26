# CSA-1: re-review after the remediation of CFR-1

The targeted re-review of pull request 203 at `a583fe58e6f2284148fd48f60a5685c3740e0cc3`, 26 December 2026. It continues [confirmation-foundation-review/](../confirmation-foundation-review/), which is left as it was. Kept apart from the candidate: this directory is on branch `claude/great-archimedes-vj080x`, which holds nothing of the candidate.

| | |
|---|---|
| [REREVIEW.md](REREVIEW.md) | The verdict, and what it rests on |
| [LIMITATIONS.md](LIMITATIONS.md) | What was not verified, and what in the outputs is not the application's |
| [skills.md](skills.md) | The skill packs, and what of them was applied |
| `probes/` | What was run. `sticky.spec.ts` is new (probe S). The other probes are the first review's, unedited, in its `probes/`. `rr-lane*.sh` are the runs in order; `rr-run.sh` runs one; `rr-prod.sh` reads production |
| `outputs/probes/` | Each run's notes (`.jsonl`) and log (`.log.txt`). `PREV` in a name is the build of `5ea3f9b1`. `void/` holds runs cut short, kept for the record |
| `outputs/ci/` | Run 51950789935: its jobs and the test job's log |
| `outputs/builds/` | The three builds of `a583fe58` made here, their file hashes, and the comparison |
| `outputs/production/` | Production read by GET, before and after this record was pushed |
| `outputs/manifests-a583fe58.txt` | Every checksum manifest of the candidate, verified from a clean extract |
| `SHA256SUMS` | This directory's files |
