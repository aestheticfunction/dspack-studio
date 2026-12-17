# Skill packs consulted, as text only

The same three packs at the same revisions that the A6.3 architecture record pins, fetched as shallow clones into a
scratch directory outside the repository and read as text on 17 December 2026. **Nothing was installed or executed**:
no script, binary, hook or telemetry of any pack was run; only listing, searching, reading and hashing commands were
used over the folders. No pack file is copied into this review. Each hash is the first 16 hex digits of the file's
SHA-256 at the revision read.

| Pack | Source | Revision |
|---|---|---|
| gstack | `github.com/garrytan/gstack` | `00a8d7d38b7b38b0d54641c7dbe82b0bff66e5fd` |
| pstack | `github.com/cursor/plugins`, `pstack/` | `f99500fad55ea7f3fd1e54fc392364c0762321bc` |
| tstack | `github.com/t3dotgg/tstack` | `b4260d887cf22bd26617cdf86847138577d46414` |

Topics: **a** authorization, **b** data-loss prevention, **c** asynchronous state, **d** regression boundaries,
**e** test integrity.

## Files read, and what each contributed to this review

| File | SHA-256 (16) | Topics | Guidance taken, and where it was used |
|---|---|---|---|
| gstack `review/checklist.md` | `4ccf67e9a78d7ad3` | a, c, d | Trace every consumer of a changed gate, including code outside the diff; a check and the act it guards are a time-of-check problem unless shown otherwise. Used: the enforcement inventory was built from the source, which is how `sendNow`'s finalized path and `approveProtocolNow`'s missing late read were placed; section 5's refusal to call a boundary safe because it read the gate earlier |
| gstack `review/gate-integrity.md` | `9813e8e007796492` | e | Proof-class inflation; a removed or emptied test; a bare exit 0 is not evidence. Used: every statement carries its evidence class; the narrowed browser comparison and the four harness corrections were read for lost checks; mutant failures are classified as assertion or harness |
| gstack `review/specialists/security.md` | `8e42b47bc01b1731` | a | Authorization that defaults to allow; a control enforced in the interface and not at the act. Used: unknown state must refuse; withheld controls were not counted as enforcement; the outgoing runner calls were recorded for F-2 |
| gstack `review/specialists/state-machines.md` | `7ebce51ab1a981f0` | a, c | A state-by-action matrix, each cell exercised. Used: the nine record states by consumer, design system and A2UI version in probes A and C |
| gstack `review/specialists/reliability.md` | `f6201fd8f631639c` | b, c | Partial completion and inconsistent state on failure; each changed invariant has a test that fails without it. Used: the writer probes (a failed provenance write, a failed draft removal), and the test gaps listed for F-1 to F-5 |
| gstack `review/specialists/testing.md` | `a4aff81071d6b0b3` | e | Red before the repair; negative assertions that were emptied; real storage effects. Used: the final suites were run against the checkpoint's unchanged source; the fixture was compared with what the real writers produce |
| gstack `review/specialists/testing-reliability.md` | `b2c7bdf0a173b3b8` | c, e | Timing made deterministic by controlling the boundary, not by waiting. Used: changes injected at named reads, writes and IndexedDB transactions |
| pstack `principle-test-behavior-not-implementation` | `42afc1a2c7176363` | e | Break the behaviour and the test must fail. Used: the mutation campaign, and its reading of what the implementer's suite does not detect |
| pstack `principle-boundary-discipline` | `c02c26cca3906bfd` | a | Guards belong at the boundary where data leaves. Used: F-2's correction is placed immediately before `connection.send`, not at the top of the handler |
| pstack `principle-prove-it-works` | `3d6c482e341974cf` | e | Proof drives the real path in the running thing. Used: the page and the real local runner for probes K, U and V |
| pstack `principle-fix-root-causes` | `79afd7e67d895120` | b | Correct the pattern, not the instance. Used: F-1's correction is stated for both writers and for the session's copy, from the rule the gate already follows |
| pstack `blast-radius` | `4248d03e22365207` | d | The evidence ladder; what a change can reach. Used: scope and isolation checks by tree identity; the default artifact compared byte for byte |
| pstack `principle-separate-before-serializing-shared-state` | `2e5625d686b657e0` | c | Instructions are not concurrency control. Used: the classification of two cooperating tabs (F-1) against noncooperating writers (L-1, L-3) |
| tstack `takeover` | `9f00a7c67bf82603` | d | Establish what is actually true of inherited work before judging it. Used: identities and preservation verified before any probe |
| tstack `leaving-pr-comments` | `ea7bb2e542d7eff5` | none | Read; **not applied**: this review posts nothing on the pull request |
| tstack `catch-up` | `da480666b63dcb37` | d | Read the records in their own order. Used: the reading order of the governing records |
| tstack `full-stop` | `47845d55b7fadc34` | none | Read; used only as a reminder to stop at the verdict |

## Where the packs and the owner's instruction disagree

The packs' review skills go on to apply fixes, open pull requests or post comments. The owner's instruction for this
review forbids all three, and it governs: nothing was corrected, no pull request was opened or modified, and no comment
was posted.
