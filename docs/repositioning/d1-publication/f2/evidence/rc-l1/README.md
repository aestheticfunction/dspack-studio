# F2 under L1: the emitter release candidate's checks

Evidence for the release-candidate checkpoint the owner set when deciding F2-L (L1). The record is
[../../F2-IMPLEMENTATION.md](../../F2-IMPLEMENTATION.md), section 11.

## The candidate

| | |
|---|---|
| Package | `@aestheticfunction/dspack-emit` 0.10.0, not published |
| Repository and branch | `aestheticfunction/dspack-emit`, `claude/f2-button-emphasis`, from main `86b55d5` (0.9.0) |
| Head | `9e23116` |
| Packed | `aestheticfunction-dspack-emit-0.10.0.tgz`, 131 files, sha256 `8d2fcb208aedb9c77144311f2829e45cb028657b42ec2d98a4e2b61c0ac43826`. Packing `9e23116` again gives the same bytes |
| Dependencies | Unchanged from 0.9.0: `ajv ^8.17.1`, `ajv-formats ^3.0.1` |

## In the emitter's repository

| File | What it shows |
|---|---|
| [emitter-failfirst-e18c86c.txt](emitter-failfirst-e18c86c.txt) | The L1 tests against the first candidate (`e18c86c`): 36 of 42 fail. The six that pass are the E6 misspelling control, both E7 locks, both E5 Switch cases and "requires must name the compound's own sub-components" |
| [emitter-npm-test.txt](emitter-npm-test.txt) | 28 files, 432 tests pass at `9e23116` |
| [emitter-tsc.txt](emitter-tsc.txt) | Types check |
| [emitter-transform.txt](emitter-transform.txt) | The CLI transforms the packaged contract at A2UI 0.9.1 and 1.0 with the delete-account surface |
| [emitter-json-render.txt](emitter-json-render.txt), [emitter-check-sync.txt](emitter-check-sync.txt), [emitter-test-pack.txt](emitter-test-pack.txt) | The rest of the emitter's CI steps |

## In a scratch copy of this repository (`07b6cdf`), with the packed candidate installed

The candidate was installed for the six packages on `^0.9.0` only, through a scratch override; `block-bench` stayed on
0.7.0 (F2-T5). Nothing here was committed to this repository.

| File | What it shows |
|---|---|
| [f2-identity.ts](f2-identity.ts), [identity-0.9.0.json](identity-0.9.0.json), [identity-0.10.0.json](identity-0.10.0.json), [identity-compare.txt](identity-compare.txt) | **36 of 36 identical.** Catalog, report (JSON and Markdown), mapping and every packaged example's messages, warnings and fidelity, for Astryx, the older shadcn contract and today's production shadcn/ui v3 pair, at both A2UI versions |
| [locks-compare.txt](locks-compare.txt), [authority-prepare-without-update.txt](authority-prepare-without-update.txt) | **The prepared gates' artifact digest is unchanged** (`038449ff…`) in both locks, the authority's and `worker-runtime`'s. Only `inputs.toolchain.emit` changes, 0.9.0 to 0.10.0, once `TOOLCHAIN` moves and the lock is rebuilt deliberately |
| [authority-guard-before-pin.txt](authority-guard-before-pin.txt), [authority-boundaries-after-pin.txt](authority-boundaries-after-pin.txt) | Installing the emitter without moving the pin is caught by the authority's own test; after the pin moves, 17 of 17 pass |
| [f2-transition.test.ts](f2-transition.test.ts), [transition-result.txt](transition-result.txt) | **The toolchain identity changes, and approvals do not carry over.** `toolchainSha256` goes from `42eae5b4…` to `47e0106a…`, with contract and profile digests unchanged. An approval made under 0.9.0 reads "needs re-check", with only "toolchain" changed; the host refuses to show it until it is re-checked; gates prepared under one version are refused by a governor running the other |
| [old-emitter.mjs](old-emitter.mjs), [old-emitter.txt](old-emitter.txt) | **The published 0.9.0 refuses the revised profile at load.** Each new route feature (a route's `valueMap`, `default`, `requires`) and F2's whole profile. The candidate loads them, and still refuses a route that cannot translate every contract value. The Button's six values alone are profile-only and load under 0.9.0, as F2.md section 2 found |
| [e5-c5c.mjs](e5-c5c.mjs), [e5-c5c.txt](e5-c5c.txt) | **E5 is enough for C5c.** C5c's verbatim `Switch.checked` route: 0.9.0 already carries the bindable slot but reports it `cannot-represent` with a false dropped-property warning; the candidate reports `maps-cleanly`, "carried verbatim", with no warning, at both versions. The catalog slot is the same under both |
| [f2-forecast.mjs](f2-forecast.mjs), [f2-forecast.txt](f2-forecast.txt) | What F2's revised pair will change in the 14 packaged examples' messages: only the emphasis properties (six Buttons; `triggerVariant` on the two delete dialogs, `destructive`, and on Invite's dialog, `primary`; both deletes' `confirmVariant: "destructive"`). Every other property of every instance, the confirm action included, is identical. The three declared casualties are refused the same way |
| [consumer-unit-tests.txt](consumer-unit-tests.txt) | The six consumers' unit suites against the candidate: composer-core 1,019, contracts 2, shadcn-renderers 51, shadcn-form-renderers 37, agent 66, Composer 1,319 of 1,320. The one failure is a timing-dependent withdrawal test, explained in the file |
