# A1, structured provenance: focused independent acceptance

**Verdict: ACCEPT WITH CONDITIONS** for pull request #186 at `14af99fab1bb4681a99b44fe9adbd648c2c4da3f`.

There is one condition, and no blocker. The marker-attribution finding is real and is the condition: a small
correction to one comparison, before the merge. Everything else I checked holds.

| | |
|---|---|
| Repository | `aestheticfunction/dspack-studio` |
| Pull request | #186, draft, open, mergeable |
| Head reviewed | `14af99fab1bb4681a99b44fe9adbd648c2c4da3f` |
| Base | `e3160cfba05e0be3b3447b697389dc8dcfeed7ca`, which is `main` |
| CI on the head | run 48822668527: success, first attempt |
| Read | The pull request description, `functional/STRUCTURED-PROVENANCE.md`, `functional/A1.md`, the implementation and its evidence |
| Compared against | My own builds of the head and of `e3160cf` |
| Date | 2026-12-11 |

This is a bounded review of functional correctness and compatibility. V6's visual acceptance is closed and is not
reopened. The unpushed F2 plan is not part of the reviewed head, and I did not see it.

## 1. Summary of findings

| Class | Finding |
|---|---|
| Blockers | None |
| **Condition** | **C-A1-1.** The replay comparison ignores a marker-shaped ending on every string, not only where scripted refinement writes it. A screen a designer changed can be named after the sample, and the next Keep stores a record that names the sample (section 2) |
| Recommended with the correction, owner's call | The head's Composer with an older local agent keeps a replay with no record and no sentence, and says nothing about it (section 3.4) |
| Future refinements | Seven small items (section 7) |
| Holds as documented | The record's shape, strict writing, tolerant reading, every writer and reader I exercised, export and import, model context, governance and artifact boundaries, the test changes |

## 2. Replay attribution

### 2.1 The finding is reproduced

Opus's finding is correct, and it is wider than the two rows in the pull request.

**What scripted refinement writes.** I ran real scripted refinements through the agent's own `/project/run`. One
refinement changed one thing: the first text node, "Deployment status" to "Deployment status (refined)". A second
made it "(refined 2)". Nothing else in the surface changed. Only when a surface has no text node does it set the
top-level `id` instead.

**What the comparison ignores.** `canonical(surface, true)` removes " (refined)" or " (refined N)" from the end of
every string value in the surface: text, labels, property values, component ids, component names. It also drops a
top-level `id` of "refined" or "refined N" whether or not the surface has text.

**Through the real interface.** In the default build, scripted mode only: keep a replay of Astryx's Plan comparison,
change the kept screen in the Surfaces editor, replay again, keep again.

| Change to the kept screen | `e3160cf` names the next replay after | `14af99f` names it after | Second Keep at `14af99f` stores |
|---|---|---|---|
| None | The sample | The sample | Record of the sample |
| Heading reworded | The sample (problem 5) | The kept screen | Record of the kept screen |
| A later text given " (edited)" | The sample | The kept screen | Record of the kept screen |
| **A later text given " (refined)"** | The sample | **The sample** | **Record of the sample** |
| **A later text given " (refined 3)"** | The sample | **The sample** | **Record of the sample** |
| The heading's marker changed to " (refined 7)" | The sample | The sample | Record of the sample |
| The heading's marker removed | The sample | The sample | Record of the sample |

So A1 closes problem 5 for ordinary edits, and the head is better than `main` in every row. The two bold rows are
the defect. The screen drawn carries the designer's sentence, the turn says it "started from “Plan comparison”
(ex.plan-comparison)", and the second kept screen's record names Astryx's sample
(`screens/01-marker-edit-named-after-sample-14af99f.png`).

**In the core, 53 cases.** I called the head's own `scriptedReplaySource` on fixtures of my own. Fifteen cases name
a changed screen after the sample:

| Where the marker-shaped change is | Cases named after the sample |
|---|---|
| A later text: " (refined)", " (refined 3)", on the second or third text, on every text, or with no scripted marker at all | 5 |
| A property: a label, a variant, a component's id, a component's name | 4 |
| A top-level `id` of "refined" or "refined 4" on a surface that has text | 2 |
| The sample itself has "Olive oil (refined)"; the designer changes it to "Olive oil" or to "Olive oil (refined 2)" | 2 |
| The source example changed by such an ending | 1 |
| A legacy entry edited by such an ending | 1 |

The other 38 cases are attributed honestly. That includes every genuine case: one, two and three generations, a
generation whose record names the previous kept screen, legacy entries, changed key order, missing, renamed and
replaced sources, copies, cycles, and malformed records.

### 2.2 What the record proves, and what is inferred

| | |
|---|---|
| **What the stored record proves** | That an entry was written with a claim: this kind, that example's id and name, that design system and version. Composer's writers set it truthfully at the moment of Keep or Make it my screen |
| **What it does not prove** | That the entry's surface today is the surface that was kept. The record holds no digest, and the Surfaces editor keeps the record while the surface is edited, by decision SP-6 |
| **What it cannot vouch for** | Its own truth when it arrives from elsewhere. The agent checks the record's shape only: it accepted a well-formed record naming an example the project never had. Import and whole-document saves carry any record as it is |
| **What is inferred** | That a kept screen is "the sample, apart from scripted refinement". This comes only from comparing the two surfaces. At the head the comparison is too loose |
| **What no comparison can establish** | Whether a marker on the first text node was written by scripted refinement or typed by a person |

### 2.3 Is restricting the marker to the first text node sufficient?

Yes, as far as the stored data allows, and I recommend it.

I ran the same 53 cases through a reference version of the narrowed rule, written in the probe only. It changed
exactly the 15 false cases to "named as itself" and changed no other case.

What remains after narrowing is three kinds of edit, all at the one place scripted refinement writes:

| Remaining case | Why it is acceptable |
|---|---|
| The designer removes the marker from the first text | The screen is then identical to the sample. Naming the sample is true of what is drawn |
| The designer changes the marker's number, or types the marker there | The result is exactly a surface scripted refinement produces from the sample. Nothing in the project distinguishes it, and it differs from the sample in nothing but that marker |
| A surface with no text: the designer sets the top-level `id` to "refined 9" | The same, for the fallback |

Closing these would need the record to hold a digest of the surface as it was kept. That is a change to the record's
shape, which the scope excludes, and the harm does not justify it. I recommend recording them as a known limit.

### 2.4 Classification: a condition

| Question | Answer |
|---|---|
| Is it a real attribution defect? | Yes. A screen the designer changed is shown under the design system's name, which is what problem 5 was |
| Is it a regression against `main`? | No. `main` names the sample after every edit; the head does so only after a marker-shaped one |
| Why not an accepted limitation? | Three reasons. A1.md and the pull request say "a screen a designer changed is never named after the example", which is not true at the head. The wrong name is also written into stored data, in the next kept screen's record, which the conversion and save and restore will read. And the correction is small and leaves every genuine case as it is |
| Why not a blocker? | The trigger is narrow, nothing about approval or governance is involved, and the head is already more accurate than production |

### 2.5 The correction: C-A1-1

The smallest credible change, in `scriptedReplaySource`'s walk only:

1. Remove the scripted marker only where scripted refinement writes it:
   - from the first text node, found by the same depth-first walk the two adapters use;
   - from a top-level `id` of that form, and only when the surface has no text node.
2. Compare everything else exactly.
3. Put that walk in one place. `firstTextNode` exists twice today, in `hosted-build.ts` and the agent, each with a
   note to keep them in step. The comparison must use the same walk, so a third copy would be a new way to drift.
4. Add tests on a surface with more than one string. Every replay test today uses a single-text fixture, which is
   why the loose comparison passed. Cover at least: a later text, a property value, a top-level `id` on a surface
   with text, and a sample that itself has such an ending.
5. Keep the two existing A-1 tests as they are. They should pass unchanged: generations named after the sample, and
   no stacked suffix.
6. Correct the sentence in A1.md and the pull request to state the limit in 2.3.

Not needed: a new kind, a digest, ancestry, version history, a specification change, or a change to the record.

`findProbableReplays` uses the same loose comparison. It only reports, and runs only in tests today, so narrowing it
can wait. If it is left, say so beside it.

If the comparison's walk and a later reordering of keys ever disagree about which text is first, the comparison
fails and the screen is named as itself. That errs toward honesty, which is the right direction.

**Re-check after the correction:** the core tests, the two A1 browser specs, and the seven interface cases in 2.1.
Rows 4 and 5 should then read "the kept screen".

## 3. Structured provenance

### 3.1 Writers

| Writer | What I did | Result |
|---|---|---|
| Make it my screen (experimental) | Made copies in the real interface | Stores `example-copy`, the example's id and name, "shadcn/ui" 3.2.0, no description; the surface equals the example's |
| Build's Keep, in the browser (default build) | Kept replays in the real interface | Stores `example-replay` of the sample, "Astryx" 0.1.4, no description |
| Build's Keep, connected, head's agent | Real agent process, real files | The record is on disk and in the answer; a second generation records the sample and does not stack its name |
| Agent `save-example` | Its own route handler | A well-formed record is kept exactly; the same save again is recognised; the same id with another record, or none, is refused with 409 and the stored record is untouched |
| Agent `save-example`, malformed | Ten malformed shapes | Each refused with 422 `example-source-invalid`; nothing written |
| Agent `save-example`, other keys beside the record | `x-note`, `x-approval`, `approved` | Dropped. The record is not a general pass-through |
| Whole-document save | Good, extra-key and malformed records | All kept as sent. This path does not check the record, as documented |
| Surfaces editor, head | Edited three entries | The record is kept as it was, including one with later keys and a malformed one |
| Export, then import | Six entries, into the head and into `e3160cf` | Byte for byte in the file and after both imports |

### 3.2 Readers

| Reader | Result |
|---|---|
| Browser storage and reload | The copy's stored bytes are unchanged by a reload; the Inspector names the source afterwards |
| Inspector, sixteen kinds of entry | Each line is correct (`screens/04-inspector-14af99f.png`). It names a renamed source "(now “…”)", a removed one from the record with the recorded version, says "It differs from that example now" when surfaces differ, and shows legacy entries as V6 did. Reading rewrote nothing |
| Tolerant reading | Keys a later version might add are ignored and the source still reads. A malformed record reads as absent, and the legacy sentence is then used if present. A record wins over a sentence |
| Other meanings of `x-source` | A URL string and an `{evidence, amendment}` object, as the packaged contracts carry elsewhere, read as no source |
| Legacy sentence | Read as kind unknown, id only. A designer's description that extends the sentence, and a model's "Refined by a model…" sentence, read as no source |

### 3.3 Edge shapes

| Shape | Result |
|---|---|
| A contract with a name and no version, a blank version, or a numeric version | The record is written without a version, and is well formed |
| A contract with no name or a blank name | No record; the sentence is written as before |
| A block's example call as the replay's root | No record; the sentence is written as before, naming `block:…` |
| No known root | No record; the sentence as before |
| An example name over 200 characters | Keep falls back to the sentence. Make it my screen keeps nothing and says why |
| A model's refinement of a replay (SP-5) | No record; its own sentence, which is not read as a source |

### 3.4 Older writers, and a mixed pair

I ran the older code itself: the agent and the default build of `e3160cf`.

| Path | Result | Kind of failure |
|---|---|---|
| Older agent, `save-example` with a record | 200; the record is dropped from the answer and from disk | Loss |
| Older agent, malformed record | 200; written without it | Loss |
| Older agent, whole-document save | Records kept | None |
| Older build, Surfaces editor saves an entry | That entry's record is dropped; an entry it did not open keeps its record | Loss |
| Older build imports a newer file | Records kept byte for byte | None |

These match A1.md. None of them mislabels a screen. Each loses the source and leaves an ordinary screen.

**The mixed pair: the head's Composer with the older agent.** I ran this in a browser against the real older agent.

| | Head's Composer, head's agent | Head's Composer, older agent |
|---|---|---|
| What Composer says | "Saved “Basic deployment status (demo replay)” (ex.chat-1) to your repository…" | The same words |
| On disk | The record | **No record and no description** |
| The next replay is named | After the sample | After the kept screen |
| Kept again | "… (demo replay)", record of the sample | "… (demo replay) (demo replay)", no record |

Answers to the question asked:

- **Does it present a save as retaining provenance when it was dropped?** It makes no claim about provenance either
  way. The confirmation is the same sentence in both columns, and the default build shows no source line. So nothing
  false is shown, but the loss is silent.
- **Is it loss or false attribution?** Loss only. The kept screen becomes an ordinary screen, named as itself.

Two facts A1.md does not state:

1. **This pair is worse than before A1.** The older Composer sent the sentence, which the older agent kept. The
   head's Composer sends the record instead, which the older agent drops. Nothing is left.
2. **This pair is the ordinary situation after the merge.** The production Composer is redeployed at once, and
   anyone running a local agent from an earlier checkout has the older agent until they update it.

The owner has accepted the older-writer limitations, and this is within them. I still recommend one small addition,
which fits in the same change as C-A1-1: when the agent's answer lacks the record Composer sent, say so in the
confirmation, and say that updating the local agent fixes it. Composer already holds both entries at that moment.
This is the owner's call, not a condition.

I did not run the reverse pair, an older Composer with the head's agent. By the code, the older Composer sends the
sentence and no record, and the head's agent stores it as a legacy entry.

## 4. Model context

**The reported reduction is correct.** With my own stub answering the model call, in the experimental builds:

| Unchanged copies made by Make it my screen | `e3160cf` | `14af99f` |
|---|---|---|
| 0 | 3 messages, 3,405 characters | 3 messages, 3,405 characters |
| 1 | 5 messages, 6,753 characters | 3 messages, 3,405 characters |
| 2 | 7 messages, 10,101 characters | 3 messages, 3,405 characters |

**The comparison is exact, and stays conservative.** At the head:

| Entry beside its source | Sent to the model? |
|---|---|
| A copy whose surface changed | Yes |
| A copy whose words (prompt) changed | Yes |
| A copy whose text gained " (refined)" | Yes. No marker is ignored here |
| A kept replay, which carries the scripted marker | Yes, as before A1 |
| A copy that was only renamed, or given a designer's description beside the same prompt | No. Neither is part of what the model reads |
| A copy differing only in key order | No |
| An unchanged legacy entry | No |
| A copy of an unchanged copy | No. One of the three is sent |
| A copy under another purpose | Yes |
| A copy whose source is missing | Yes |
| An ordinary duplicate with no record, or with a malformed record | Yes |
| Copies that name each other, with no other source | One is sent |
| Order of what is sent | Unchanged |

**Only the model's view changes.**

| Check | Result |
|---|---|
| The stored contract after the call | Unchanged; a new object is returned and every other key is the same value |
| Browser storage after a request | Unchanged in all eight variants |
| Replay selection | Reads the whole contract, not the model's view, in the browser and in the agent |
| Governance | dspack-gen's lint reads only the example ids a rule names, never the examples list |

One edge, for the record: dspack-gen's repair prompt quotes "A correct example" by looking up an id a rule names. If
a designer's rule named an unchanged copy, that copy is not in the model's view and the quote is left out. It affects
only words sent to a model, and needs a rule that names a copy.

Retain the exact comparison, as decided.

## 5. Governance and artifact boundaries

| Check | Result |
|---|---|
| `COMPOSITIONS_RUNTIME_VERSION` | `r1a-3` at the base and at the head |
| Paths changed under compositions, authority, discovery, tasks, prepared, the authority and runner apps, packaged contracts, renderers, A2UI versions, the lockfile, any `package.json`, workflows | None |
| Readers of the record under compositions, authority, discovery, tasks, prepared, blocks, the authority or the runner | None |
| Reuse (start a composition from a screen) | Passes the screen's id, name and purpose only. The record cannot enter a composition's definition |
| Can a record carry authority? | No. The strict writer refuses any extra key (`approved`, `standing`, `digest`). The tolerant reader drops keys it does not know. A recorded name is only ever shown in quotation marks |
| Default artifact, head against base | 30 files each; the composer core's chunk grows from 685,531 to 689,110 bytes; the rest differ by build identifiers and chunk names |
| Marker checks on my build | `check-default-artifact`: 30 files clean of 98 markers. `out-local` carries all 4 runner markers; `out-experimental` none |
| Experimental wording in the default build | "Made from" appears in the experimental artifact only |
| Production impact | Within SP-1: what a kept replay stores, the editor keeping the record, the model's view, and the problem 5 correction. No source line is shown in the default build |

My byte counts differ slightly from A1.md's (3,579 bytes in the chunk and 3,575 in total, against 3,573). The
difference is immaterial.

### Tests

| Check | Result |
|---|---|
| CI on the exact head | Success. composer-core 998, Composer 1,320, agent 66, default smoke 83, agent mode 82, experimental 810 passed and 3 skipped, local-only 59. Skip counts are unchanged from `main` |
| Skips, `only`, retries added | None |
| Test titles removed | None |
| Existing assertions changed | Four, each replacing "the description holds the sentence" with "the record is stored and there is no description", or the Inspector's new wording. Each follows SP-3 |
| The changed core fixture | Its saved replay now holds its sample's surface. The old fixture's different surface is the problem 5 case, which has its own new test |
| Failing first, browser | The five A1 browser tests fail against my builds of `e3160cf`, each on the behaviour, and pass at the head |
| Failing first, agent | Head's agent tests against base code: 6 of the A1 tests fail, 40 others pass |
| Failing first, core | The problem 5 test fails at the base: "expected 'ex.plan-comparison' to be 'ex.chat-1'" |
| At the head | The A1 unit tests I ran pass: core 125, agent 46, Composer 27 |

One note on the agent tests: tests 5 and 13 fail against base code only because they read entries that test 4
wrote. Their own subject (whole-document saves keep the record; the governance report is the same) is behaviour the
base already had, as A1.md says. The tests depend on their order.

## 6. Forward compatibility with F2

### A source example that later changes

I simulated a later release with the head's packaged shadcn/ui contract: the delete-account confirmation example's
text changed and the version raised. The change is mine, not F2's.

| | Today | After the packaged example changes |
|---|---|---|
| A replay of the purpose plays | The kept replay, named after the example | The kept replay, **named as itself** |
| Inspector, the copy | "Made from the shadcn/ui example “Delete account confirmation”." | "… It differs from that example now." |
| Inspector, the kept replay | "Kept from a demo replay of … It differs from that example now." | The same |
| If the example is also renamed | | "… (now “Delete account, confirmed”). It differs from that example now." |
| If the example is removed | | "Made from the shadcn/ui 3.2.0 example “Delete account confirmation”, which is no longer in this project." |
| Model context for the purpose | The copy is left out | **The copy is sent**, as different material |

A1 handles this correctly. Nothing is named after an example it no longer matches, and nothing claims a copy is
still the same as its source.

Two points for F2's own planning, neither a defect in A1:

- **Old copies become few-shot material again.** Once the example changes, an unchanged copy of the old one is sent
  to a model beside the new one. If F2 changes the pattern, old copies carry the old pattern. A1 gives F2 the means
  to find them: the record names the example and "3.2.0".
- **The Inspector does not say which side changed.** It could say the copy was made from an earlier version, since
  the record holds it. Today the version is shown only when the example is gone.

### The Badge renderer correction

Briefly, and without reviewing the proposal:

| Question | Assessment |
|---|---|
| Governance standing | Unaffected. A composition's identity is its definition, the packaged contract and the lint, emit and runtime versions. The renderer is not an input |
| Existing approval guarantees | Unaffected. No digest moves, so no approval is invalidated and none is forced |
| Confirmation-contract review requirements | Unaffected. Neither delete-confirmation example contains a Badge, and the confirmation contract concerns the confirm action |
| Runtime version | No rise needed. Its own rule is "any change to what an instance is accepted as". A drawing change is not that |
| What does change | How an already approved composition or example looks, where it uses a Badge variant that was drawn as the default. The definition already says which variant; the drawing would now match it |

One suggestion: with the correction, list the approved compositions and packaged examples that use a non-default
Badge variant and keep a before and after picture of each, so the owner sees once what approvals now look like. Land
it separately and before F2, so F2's visual differences are its own.

I read `BadgeRender.tsx`: it has no entries for shadcn/ui's four variant names and falls back to one treatment, which
agrees with Opus's report. I did not run it. Four packaged shadcn/ui examples contain Badges, eight in all, and they
use all four variants (`evidence/out/badge-in-examples.txt`). So the correction would visibly change how those four
examples are drawn, and any kept copy of them.

## 7. Future refinements

None of these is a condition.

1. **Stacked name.** Keeping a replay of a screen that is named as itself gives "… (demo replay) (demo replay)". The
   attribution is honest; the name is clumsy.
2. **A surface with no text and a top-level `id` of its own.** Scripted refinement overwrites that `id`, so the kept
   replay is named as itself. This errs toward honesty.
3. **`findProbableReplays`** keeps the loose comparison. It only reports.
4. **The repair prompt's quoted example** when a rule names an omitted copy (section 4).
5. **The Inspector and the recorded version** when the source still exists but has changed (section 6).
6. **The agent accepts a well-formed record naming an example the project never had.** The record is a claim, and
   nothing reads it for authority, so this is acceptable. A later version could check it.
7. **Agent tests 5 and 13 depend on test 4's writes** (section 5).

## 8. Limits and slips

- Chromium on Linux only. Every model answer came from my own stub on the loopback address. No paid inference.
- I did not rerun the full suites. CI ran them on the exact head.
- The "narrowed" results in section 2.3 are from a reference version written in my probe, not from repository code.
- I did not see the unpushed F2 plan, and I did not review the Badge proposal.
- Slips in my own probes, corrected before I relied on them:
  - The export and import probe first read the wrong storage key for an imported project and reported every entry
    missing. An imported project keeps its contract under another key. Re-run; the committed output is the re-run.
  - The editor probe made the same mistake and first showed no change after a save. Re-run likewise.
  - I first read the Badge variant from the wrong key and concluded the packaged examples use only the default. The
    variant is under `props`; the examples use all four. Corrected in section 6 and in the evidence file.
  - My first attempt to stop the head's agent did not stop it, so the older-agent run waited until I stopped the
    right processes. The older-agent run was made with the tree at `e3160cf`; its output shows the record dropped.
- No implementation code was changed. Nothing was merged or deployed, no emitter was released, and F2 was not begun.

## 9. Evidence

In `evidence/`, with hashes of every file in `evidence/SHA256SUMS`:

| File | What it holds |
|---|---|
| `out/p1-attribution.txt` | 53 attribution cases in the core, with the narrowed reference beside each |
| `out/p2-replay-ui-14af99f.txt`, `out/p2-replay-ui-e3160cf.txt` | The seven interface cases in the default build of each |
| `out/p3-core-boundaries.txt` | Strict writing, tolerant reading, what each writer produces, and the model-context cases |
| `out/p4-workspace-14af99f.txt`, `out/p4-workspace-context-e3160cf.txt` | Model context measured in the workspace; storage, reload and the Inspector |
| `out/p5-agent-14af99f.txt`, `out/p5-agent-e3160cf.txt` | The agent's writers, head and older |
| `out/p6-connected-agent-14af99f.txt`, `out/p6-connected-agent-e3160cf.txt` | Connected Keep with the head's agent and with the older agent |
| `out/p7-export-import.txt`, `out/p7-exported-project.json` | The round trip, and the exported file itself |
| `out/p8-source-changes.txt` | A source example that changes, is renamed, or is removed |
| `out/p9-older-editor.txt` | The Surfaces editor, head and older build |
| `out/a1-specs-head-and-base.txt` | The five A1 browser tests against both builds |
| `out/failing-first-agent-at-e3160cf.txt`, `out/failing-first-core-at-e3160cf.txt` | Head's tests against base code |
| `out/unit-tests-at-head.txt` | The A1 unit tests at the head |
| `out/boundaries-static.txt`, `out/artifact-compare.txt`, `out/test-integrity.txt` | Readers of the record, changed paths, artifacts, marker checks, test changes |
| `out/ci-48822668527-extract.txt` | Counts from CI on the exact head |
| `out/badge-in-examples.txt` | Which packaged shadcn/ui examples contain a Badge |
| `scripts/*.txt` | The build script and every probe, as text |
| `../screens/` | Four captures: the marker defect, problem 5 corrected, problem 5 at the base, the Inspector |
