# Independent acceptance review of CSA-2 (pull request 204)

Made on 27 December 2026 at `main` (`d1a0f92d`), on its own branch, apart from the candidate (`35803639`). Nothing here changes the application, the candidate's branch or its records.

| | |
|---|---|
| `REVIEW.md` | The verdict and everything it rests on. Start here |
| `skills.md` | gstack, pstack and tstack: the revisions read and what was really applied |
| `ci/` | The job logs of both CI runs as GitHub served them: the failed run 52037814039 and the passing run 52056601705, attempt 1 of each |
| `probes/` | The reviewer's own Playwright probes and their configurations, as run from a scratch worktree of the candidate. `rv-q2-control.spec.ts.txt` is a scratch copy of the candidate's own test with the page covered, used once as a control and kept as text so that nothing runs it |
| `outputs/` | What the probes wrote: one JSON line per case, the cleaned logs of each run, the summary made by `probes/summarize.py`, the two page snapshots Playwright kept for the Withdraw cases that did not complete, the default-artifact comparison, the manifest check and the read-only production check |
| `SHA256SUMS` | Every file here but itself. Verify with `sha256sum -c SHA256SUMS` in this folder |

The probes ran with this session's Chromium (build 1243), not the build CI pins, and with this machine's fonts. `REVIEW.md` section 3 lists what was planned and not run.
