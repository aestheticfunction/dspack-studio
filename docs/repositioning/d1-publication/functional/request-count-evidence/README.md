# Evidence for H4, the request count

For [../REQUEST-COUNT.md](../REQUEST-COUNT.md). Everything ran on one machine, in the local Worker runtime, with made-up people and a stand-in for the model. `before.mjs` takes the Worker as it was from git (`725d84a6`), file by file.

- `before-worker.txt`, `before-script.txt`: the tests on the base's own sources. Four of the failures say "Build failed": those tests break a line that was not there yet, and could fail in no other way. `after-worker.txt`, `after-script.txt`: with the change.
- `controls.txt`: the negative controls. The script is `apps/composer/worker/pilot/test/controls.mjs`.
- `session.mjs`: the scripted session. `session.txt`, and `session-before.txt` on the version before the count. The names of the requests are the script's; on the earlier version "pressed while paused" meets no pause at 24 and 25.
- `rollback.mjs`, `rollback.txt`: this version deployed over the earlier one's ledger, and back.
- `spending.mjs`, `spending.txt`: every spending result on both versions. With `--control`, one price differs by a nanodollar, and 17 of the 18 cases say so; the other makes no call.
- `local-verification.txt`: the wider checks.

## The skill texts

Read as text from shallow copies outside the repository, on 1 January 2027. Nothing was installed or run.

| Pack | Revision | File | SHA-256 |
|---|---|---|---|
| pstack (`github.com/cursor/plugins`) | `6806285b` | `tdd` | `eeb868e2dfebee528d730a67d7b17498fac4bb85dec2e38bc5c5176aca4d5d2f` |
| pstack (`github.com/cursor/plugins`) | `6806285b` | `principle-boundary-discipline` | `c02c26cca3906bfd57829535f8fa7ee9e00df037b4dbb24e5f85ec9e12710b48` |
| pstack (`github.com/cursor/plugins`) | `6806285b` | `principle-make-operations-idempotent` | `76ad0a99b6ff2a05a159accfeee48412d62f62774eb8d05bbff26a1f3aa3eab5` |
| pstack (`github.com/cursor/plugins`) | `6806285b` | `principle-subtract-before-you-add` | `8c93bb9d1a7f38e2ef37655d93f0e790fa59903105af3d500cc8a663ebe45f3f` |
| gstack (`github.com/garrytan/gstack`) | `1be97c98` | `review/gate-integrity.md` | `83b147a9d2cdde2717f7cca3e6ff96af557b4cc53fb813e947b3452e40ae4957` |
| tstack (`github.com/t3dotgg/tstack`) | `b4260d88` | `full-stop` | `47845d55b7fadc34205e7f58ed79188b14bd2110bf057cd48c65fd458d0cdb04` |
