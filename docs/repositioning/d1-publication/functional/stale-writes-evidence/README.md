# SW-1, stale writes: evidence

Evidence for [../STALE-WRITES.md](../STALE-WRITES.md). Everything was run on 1 and 2 January 2027 in this session's container, on synthetic data in disposable
browser contexts. No model was called, nothing was deployed, and no Cloudflare address was asked for anything.

| Path | What it holds |
|---|---|
| `fail-first/` | The page tests as committed, against unchanged `main`'s own experimental build, at both A2UI versions (`pages-0.9.1.txt`, `pages-1.0.txt`); and the seven writers' unit tests at `main` (`writers-at-main.txt`: `stale-writes.test.ts` without the parts that test modules `main` does not have) |
| `negative-controls/` | Each comparison and guard taken out of a scratch copy, one at a time, and what failed: `unit.txt`, `page.txt`. The scripts hold every change made |
| `locks/` | Whether a lock makes the comparison and the write one step. `turns.mjs`, `margin.mjs` and `delay.mjs` with their output, and `first-round.txt` |
| `default-build/` | `main` and this branch, the public site's artifact built in one folder: every file's SHA-256, and what differs |
| `regression/` | What was run here on the candidate, with the runners' own counts |
| `ci-53082826924/` | CI's first run on this increment, which failed: its whole log, GitHub's answers, and the diagnosis with the script that made it |
| `corrections/` | The corrections after that run. The first two (`corrections.diff`); their tests failing on the candidate CI refused (`fail-first.txt`), passing on the corrected one (`corrected.txt`), and on `main` (`on-main.txt`); the same interactions repeated, with the processor slowed too (`repeat.*`); the protections taken out again (`negative-controls-unit.txt`); the public site's artifact (`default-build.txt`); everything run on those two (`results.txt`). What the first did not cover (`not-covered.*`; the file it calls `not-applied-save-copy.diff` is the third correction, since applied: `save-copy.diff`), and that correction's tests before and after (`opened-only.txt`). The notice corrected for H3 (`notice.txt`) |
| `integration/` | The integrated candidate, with H3 and H4: everything run on it (`integrated.txt`), the protections taken out again (`negative-controls-unit.txt`), and the public site's artifact against `main` at `9b24f67d` (`default-build.txt`) |
| `skills.md` | gstack, pstack and tstack: what was read, and where it shows |

The browser was Chromium 159.0.8154.112 and its headless shell, as this container has them. CI installs its own.
