# CSA-0: evidence

For [../CONFIRMATION-SAFETY.md](../CONFIRMATION-SAFETY.md). Read-only: git, the source, the assessment's own observations, and GET requests to production and to the Cloudflare API. Nothing was pressed in production.

The assessment's raw evidence is separate, unedited and sealed: [../../confirmation-safety-assessment/](../../confirmation-safety-assessment/).

| Path | What it holds |
|---|---|
| `verification/preserved.txt` | The assessment and its evidence as delivered, against what is committed |
| `verification/recount.txt` | Every figure of the assessment, recounted from its raw observations |
| `verification/loader-check.txt` | What an ordinary draft edit accepts or refuses, for the recovery contract. Run in a scratch copy of `2cbb171` |
| `production/before*`, `served-before-sha256.txt` | Production before the push: deployment, settings, authority, models, the 29 served files |
| `production/after*` | The same after the push |
| `production/journey-delete.txt` | That production serves the journey delete, and that nothing outside the application names it |
| `identity/` | Every manifest under `docs/`, verified from a clean extract, at the start and at the checkpoint |
| `tools/` | The scripts. `cf.sh`, `authority.sh`, `mirror.py` and `manifests.sh` are the last closure's, unchanged |

In `recount.txt`, "sequences" are counted per control, size and place; a case can hold several presses.
