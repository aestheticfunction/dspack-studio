# Negative controls

Every statement of absence in this review ("nothing else was read", "nothing was written", "no marker is shipped",
"no file imports it") rests on a detector. Each detector below was shown to fire on a deliberate violation **made by
the reviewer**, never by the candidate. The rows are in the named output files; this index says where.

| Statement the control supports | Deliberate violation | Where the detector fires |
|---|---|---|
| The saver reads exactly the four records | A reader wrapped so that it also reads `approvals` | `probes/output/p4d-negative-controls.txt`, rows 1 and 2 |
| The saver writes nothing; the store is byte-identical afterwards | A reader that writes during the read | same file, row 3 |
| Retired packaged-draft state is not serialized | A result into which the retired list was copied | same file, row 4 |
| No device record's sentinel reaches the section | A result into which an approvals record was copied | same file, row 5 |
| The reviewer's own hash check is able to fail | A section with one altered definition, hashes left alone | same file, rows 6 and 7 |
| Planning touches no `localStorage`, `sessionStorage`, `indexedDB`, `fetch`, `XMLHttpRequest`, `WebSocket` | Each called, or merely read, inside the trapped region | `probes/output/p5-planner-side-effects.txt`, the rows beginning "negative control" (20 rows) |
| Planning mints no identifier and uses no randomness | `crypto.randomUUID`, `crypto.getRandomValues`, `Math.random`, and an id minted the way `projects.ts` mints one | same file |
| Planning calls no storage reader or writer, no check, no library loader, no project store | Each wrapped module function called directly | same file |
| The environment the planner is given is the only thing it reaches through | A leaky environment whose functions read storage and call the network, handed to `planRestore` | same file |
| An un-recomputed alteration is refused (so the accepted limits are limits of recomputation, not of checking) | Each of the accepted-limit alterations made **without** recomputing | `probes/output/p6b-accepted-integrity-limits.txt`, the "control" rows: `content-hash-mismatch` or `item-hash-mismatch` |
| No built artifact holds a marker of the new modules | The same scan, run on the module sources (21 of 21 found) and for known experimental markers in the experimental and local artifacts (found there, not in the default) | `scope/artifact-comparison.txt` |
| No file outside the new directory imports or names it | The same graph walk applied to `storage.ts`, which does hold forbidden identifiers, and to the directory itself (14 files matched by the text search) | `scope/import-graph.txt`, `scope/scope-and-protected-files.txt` |
| The mutation harness can fail | 31 of 31 mutations fail the candidate's tests; the unmutated baseline passes before and after | `mutations/mutation-results.txt` |
| The candidate's failing-first tests could fail | 220 of 238 fail at `fe24277`; the 18 that pass are controls and characterizations of existing behavior | `test-integrity/failing-first-at-fe24277.reproduced.txt` |
| A non-finite number is refused, not hashed as `null` | `1e400`, `-1e400` and nested forms: `JSON.stringify` alone is shown to write `null` for them; the candidate's `hash.ts` refuses each (`NotRepresentable`) and the validator refuses the composition (`number-not-representable`), in Node and in Chromium; the row "the hash of [1e400] is never the hash of [null]" holds | `probes/output/p1b-specification-probes.txt` (rows 13 to 33), `probes/output/p2e-numbers.txt`, `integrity/chromium.output.txt` |
