# Pilot A readiness corrections: evidence

Evidence for [../PILOT-A-READINESS-CORRECTIONS.md](../PILOT-A-READINESS-CORRECTIONS.md). Everything was run in this session's container on 28 December 2026, on synthetic data in disposable browser contexts. Production was read by GET only and not opened in a browser.

| Path | What it holds |
|---|---|
| `identities.txt` | Every commit, tree and deployment |
| `failing-first/` | The new tests at `main`'s own artifact, both A2UI versions: 11 of 12 fail, each at the first thing asked; the one that passes is the Astryx control |
| `mouse/` | RR-N1 with a real pointer in a visible browser, `main` and the candidate (`sample-and-shadcn.txt`); a second attempt at the shadcn/ui rule list, whose rows the script did not reach (`shadcn-rule-list-second-try.txt`); `fast-keys.txt` |
| `negative-controls/` | Controls f and i: each one's whole difference from the candidate (`nc-*.diff`), and what the receipt tests did with it (`results.txt`) |
| `ci-artifact/` | The controlled failure outside GitHub CI, what the upload step finds before and after the change, and the file it would upload |
| `one-tab/` | Whether one tab is enough: five rows, and the run before them that found the exception. `one-tab.spec.ts.txt` is the probe; it is not in any suite |
| `isolation/` | The default artifact, `main` and the candidate built in one folder: 30 files, none differing. The other two artifacts, for comparison |
| `regression/` | Everything CI runs for the composer, run here: `progress.txt` (order, exit codes) and `results.txt` (the runners' own counts) |
| `production/` | Before the work (`*-before`) and after it (`*-after`) |
| `tools/` | The scripts. Paths in them are this container's |
| `skills.md` | gstack, pstack and tstack: revisions and application |

The Cloudflare account id is `<account>` wherever it would appear.
