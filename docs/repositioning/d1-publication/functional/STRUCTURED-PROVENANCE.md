# A1: structured provenance for screens made from examples

**Authorized as A1** at the functional planning checkpoint (FR-3, [ROADMAP.md](ROADMAP.md), section 7.1), with SP-1 to
SP-6 and the further requirements in that page's section 7.2. Written at the V6 closure, against `main` at `e3160cf`;
what the implementation found and changed is recorded in [A1.md](A1.md).

The owner approved the direction at V6b's review
([../v6b-review/REVIEW.md](../v6b-review/REVIEW.md), section 6; [../v6/ACCEPTANCE.md](../v6/ACCEPTANCE.md), section 7,
"B2"):

- use the existing `x-` extension mechanism, not a plain property or a specification release;
- distinct `example-copy` and `example-replay` kinds;
- the original example's id and name, and the design system's name and version;
- a fixed, validated shape;
- preserved through browser storage, export, import and agent writes;
- the description-based record kept as a read fallback;
- unchanged example material sent to a model once, and changed copies still sent as new material;
- **verify how older writers actually behave**, rather than assume an unrecognized key survives a save;
- provenance never confused with approval standing.

It was scheduled after V6 and before the conversion and save and restore, and does not block anything already merged.

**Corrected after implementation.** Where the work found this page wrong or too broad, the text below says so in place
("Corrected at A1"), and [A1.md](A1.md) gives the evidence: the older editor's Duplicate (sections 1.1, 3.1, 8), the
replay walk (sections 1 and 3.2), the Inspector's wording (section 3.2), the model-context rule (section 4), and the
older builds now exercised (section 1.1). *Corrected after the independent review* ("C-A1-1"): the replay walk's
marker exception (section 3.2), and the mixed-version warning (section 1.1); [A1.md](A1.md), section 14.

---

## 1. What is wrong today

Make it my screen (V6b) saves a copy of an example as if it were a kept demo replay: `acceptedExampleEntry` with the
example as the replay's root, so the copy's `description` is the sentence "Saved from a demo replay of ‹id›. It was not
generated from a request." `replayRootOf` reads the id back. Everything below was read in the code at `e3160cf`; the
items marked *review* were also reproduced in V6b's review.

| # | Problem | Where | Evidence |
|---|---|---|---|
| 1 | **Each unchanged copy is sent to a model again.** Zero, one and two copies give 3,405, 6,753 and 10,101 characters of context for the same request | `hosted-build.ts` and the agent pass the whole contract to `runPipeline`; dspack-gen 0.5.0's context compiler does not de-duplicate | *Review*, `p22-model-context.txt` |
| 2 | **Only the example's id is recorded.** No name, no design-system version. If the example is renamed or removed, the Inspector's "From the … example" line disappears without a word | `journeys/inspector.tsx:84` resolves the id against today's screens | *Review* |
| 3 | **The description is not the designer's.** The schema defines it as "What the example shows and why it is correct"; the replay sentence is neither | dspack-spec 0.4.4, `exampleEntry` | *Review* |
| 4 | **A copy is reported as a kept replay** by the example-integrity report | `findProbableReplays` (`composer-core/src/build.ts:639`) | *Review*; not shown in the interface today |
| 5 | **A demo replay can play a changed copy under the example's name.** A replay plays the *last* example of a purpose, which after Make it my screen is the copy, then follows the copy's description back and names the original example. If the designer has changed the copy, the replay shows their screen labelled as the design system's example | `scriptedReplaySource` (`build.ts:474`), used by `hosted-build.ts:467`, `state.tsx:385`, `build-starters.ts:77`, `blocks-runtime.ts:360` and the agent's `project.ts:522` | **New at this checkpoint, from reading the code.** Corrected at A1: reproduced in the **default build**, through a kept replay edited in Surfaces, so SP-4 alone does not close it ([A1.md](A1.md), section 3) |
| 6 | **Copies and kept replays cannot be told apart**, so nothing can treat a deliberate copy differently | Both write the same sentence | *Review* |

### 1.1 How the older writers actually behave

The owner asked for this to be verified, not assumed. Read at `e3160cf`:

| Writer | Behaviour with an extra `x-source` on an example | Verified how |
|---|---|---|
| **The agent's `/project/save-example`** (connected Build Keep) | **Drops it.** `exampleEntry` (`apps/agent/src/project.ts:748`) rebuilds the entry from `id`, `intent`, `name`, `prompt`, `description` and `surface` only. Its retry check compares that rebuilt entry, and Composer rebuilds the same fields to predict it (`state.tsx`, "The example exactly as the agent writes it"), so both must change together | Code |
| **The older surface editor** (the default build's Scenarios editor, also reached from a screen's Edit in the experimental shell) | **Drops it when that example is saved.** `save()` in `app/views/scenario-view.tsx` rebuilds the entry from its form's fields and the surface. Other examples in the same document are untouched. *Corrected at A1:* this page said its Duplicate copies a legacy sentence. The editor's only copy action is on reference rows, which never carry a source, so that cannot happen | Code; exercised against an `e3160cf` build ([A1.md](A1.md), section 6) |
| **The agent's `/project/save`** (whole-document saves, such as Make it my screen when connected) | Keeps it. The document is checked by `documentReport` against the specification's schema, which allows `^x-` keys on an example, and written whole | Code; a regression test below |
| **Browser storage** (`saveExamplesDelta`, `loadExamplesDelta`, `examplesDelta` in `app/projects.ts`) | Keeps it. Whole entries are serialized | Code; covered by the reload test |
| **Project export and import** | Expected to keep it: the export writes the merged contract and import copies example entries whole (`projects.ts`). Not yet exercised with an `x-` key | A round-trip test below |
| **dspack-gen 0.5.0** (model context) | Ignores it. Few-shot pairs use `prompt ?? description ?? id` and the surface; no `x-` key reaches a model | Code (`dist/core/compiler.js`) |
| **An older Composer bundle or agent** reading a newer project | Ignores the key, as the specification requires; it shows a copy as an ordinary screen with no source line. Only possible through a file exported from a newer version | *Corrected at A1:* exercised with real `e3160cf` builds. The older agent's `save-example` drops the record and accepts a malformed one; the older Surfaces editor drops the record of the entry it saves ([A1.md](A1.md), section 6). *Since the correction batch*, a current Composer says so when a connected older agent saves a screen without its record ([A1.md](A1.md), section 14) |

So the review's statement that "existing entries pass through a save untouched" holds for entries a writer does not
touch, but **two writers drop the key from the entry they write.** Both are in scope.

### 1.2 The name `x-source` already appears in the contracts

`x-source` is already used, with other meanings, elsewhere in the packaged contracts: a URL string on each Astryx
component (26 of them) and an `{evidence, amendment}` object on one shadcn/ui rule. No code reads `x-source`
generically, and every reader proposed here reads it only on an example entry. Keeping the name the owner approved is
safe; the specification's convention is that an `x-` key means what its location says. The scope records the
collision in the contract documentation so a later portability format (C4) does not merge them.

---

## 2. The field

On an example entry, the shape V6b's review recommended:

```json
"x-source": {
  "kind": "example-copy",
  "example": { "id": "ex.expense-report-form", "name": "Expense report submission" },
  "system": { "name": "shadcn/ui", "version": "3.2.0" }
}
```

| Key | Meaning | Written by |
|---|---|---|
| `kind` | `"example-copy"`: Make it my screen. `"example-replay"`: a kept demo replay | The writer that makes the entry |
| `example.id`, `example.name` | The example the screen came from, as it was named then. For a replay, the replay's root sample, after following any earlier replay back | `ReplaySource` (`build.ts`) already holds both |
| `system.name`, `system.version` | The contract's own `name` and `version` when the entry was made: "shadcn/ui" 3.2.0 or "Astryx" 0.1.4 today | The writer, from the contract it saves into |

**Validation.** One function in `composer-core`, `exampleSourceOf(entry)`, returns the source or `null`:

- every key above present, each a non-empty string, `kind` one of the two values;
- on **write**, Composer's writers and the agent accept exactly these keys and refuse anything else, so `x-source` is
  never a general pass-through for arbitrary data;
- on **read**, a malformed value is treated as absent (the legacy fallback then applies), and extra keys are ignored,
  so a later version can add a key without older readers losing the source.

**Legacy records** (every copy and kept replay made before A1) are read through `replayRootOf(description)` as a
source with **kind unknown and the example's id only**: copies and replays wrote the same sentence, so nothing can
honestly say which it was. The Inspector keeps showing them as it does today. They are not rewritten (decision SP-3).

**Not in the field:** a digest, a timestamp, approval, a person, or the request typed. Provenance says where a screen
came from; it is not approval standing, and nothing about approval, eligibility, checks or publication reads it.

---

## 3. Every writer and reader

### 3.1 Writers

| Writer | Change | Build |
|---|---|---|
| **Make it my screen** (`journeys/example.tsx`, `makeMine`) | Writes `x-source` with `kind: "example-copy"`; **no replay sentence** in the description, which starts empty and is the designer's | Experimental only, as today |
| **Build's Keep of a demo replay** (`acceptedExampleEntry`, the replay case; `state.tsx` for the browser and connected paths) | Writes `x-source` with `kind: "example-replay"` and the root's id and name; **stops writing** the sentence into the description (SP-3). A model's refinement of a replay is unchanged (SP-5) | **Shared**: the default build writes it too (SP-1) |
| **The agent's `/project/save-example`** | `exampleEntry` carries a well-formed `x-source` and refuses a malformed one with a finding; the retry check includes it; Composer's prediction of the stored entry includes it | Shared (the agent) |
| **The older surface editor** (`scenario-view.tsx`, `save()`) | Keeps the edited entry's `x-source` when it saves that entry, verbatim. A copy started from a reference row gets none: it is a new screen of the designer's (SP-6) | **Shared**: the default build |

### 3.2 Readers

| Reader | Change |
|---|---|
| **The screen Inspector** (`journeys/inspector.tsx`) | Reads `exampleSourceOf` first, then the legacy sentence. With a structured source it names the example and the design system **from the record**, so the line stays when the example is renamed or removed, and says so then. *Corrected at A1* to the built wording: "(now “…”)" for a rename; "…, which is no longer in this project." for a removal; and "It differs from that example now." whenever the surfaces differ. Copies say "Made from …"; kept replays "Kept from a demo replay of …" |
| **`scriptedReplaySource`** | Chooses the last example of the purpose that is **not an `example-copy`** to play. Following a replay back to its root reads `x-source` first, then the sentence. *Corrected at A1:* it follows a source only while that source's surface is the one played, apart from the scripted marker (" (refined)", " (refined N)"), so a kept replay a designer changed is played under its own name (problem 5); see [A1.md](A1.md), section 4, A-1. *Corrected after the independent review (C-A1-1):* the marker is ignored **only where scripted refinement writes it**, the end of the first text node by the same depth-first walk, or the top-level `id` when the surface has no text node; everything else is compared exactly ([A1.md](A1.md), section 14) |
| **`existingExampleFor`** (Build's "already in your project as …", `unkept.ts`, `build-view.tsx`) | Ignores `example-copy` entries, so a deliberate copy never makes Build say a replay is already kept as the designer's screen (SP-4) |
| **`findProbableReplays`** | Reports `example-replay` and legacy entries as before; never reports an `example-copy` |
| **Model context** (new helper, section 4) | Leaves out unchanged copies and kept replays |
| **Approval, eligibility, checks, publication, the authority** | **No change, and none may read it.** A test pins this (test 13) |

---

## 4. Model context

One function in `composer-core`, `examplesForModel(examples)`, applied wherever Composer or the agent hands a project's
contract to `runPipeline`:

- `apps/composer/app/hosted-build.ts` (the browser's model path);
- `apps/agent/src/project.ts`, its two `runPipeline` calls (a project's build and an inline build).

The packaged-contract path (`apps/agent/src/pipeline.ts`, `loadContract`) holds no copies and is unchanged.

**The rule.** An example is left out of the model's context when it has a source (structured or legacy), that source
example is in the same contract under the same purpose, and their surfaces are canonically equal once scripted-replay
markers (" (refined)") are removed, the comparison `findProbableReplays` already uses. Anything else, including any
change a designer made to a copy, is sent. No judgement of whether a change is "meaningful" is attempted: a changed
copy is new material.

*Corrected at A1 (narrower):* the built rule compares the exact few-shot pair the model reads (the intent, the user
turn `prompt ?? description ?? id`, and the surface as canonical JSON) and removes no marker. A kept replay, which
always carries the scripted marker, is therefore still sent, as it was before A1. Applied through `contractForModel`
at `hosted-build.ts`, `blocks-runtime.ts` and the agent's two calls ([A1.md](A1.md), section 7).

**What this does not change:** dspack-gen (no release), the contract as stored, the order of the examples that are
sent, or the scripted replay, which reads examples directly and is covered by section 3.2.

---

## 5. Where it ships, and what changes in production

`composer-core` and the agent are shared, so A1 is not experimental-only.

| | Default build | Experimental build | Local agent |
|---|---|---|---|
| Reader (`exampleSourceOf`, legacy fallback) | Yes | Yes | Yes |
| Kept replay writes `x-source`, no sentence | **Yes: a stored-data change** | Yes | Yes |
| Older editor keeps `x-source` | Yes | Yes | — |
| Make it my screen writes `example-copy` | No (not in the default build) | Yes | — |
| Model-context de-duplication | Yes (a hosted or own-key model, when connected) | Yes | Yes |
| Anything a person sees | **Nothing**: the default build shows no source line | The Inspector's wording (section 3.2) | — |

So the default build's change is what a kept replay stores and how its model context is assembled; its interface is
unchanged. The default-artifact marker check stays as it is (no new markers), the default application chunk grows by
the helper's size, and the merge gets the usual production check. This is decision SP-1.

**No migration.** Older records keep working through the fallback; nothing is rewritten in a person's browser or on
disk.

---

## 6. Tests, failing first

Each is written against `main` first, and the ones marked **fails today** must fail there.

| # | Test | Level | Fails today |
|---|---|---|---|
| 1 | Make it my screen writes `x-source` (`example-copy`, the example's id and name, "shadcn/ui" 3.2.0) and an empty description | Unit (core) and browser | Yes |
| 2 | After a reload, the Inspector names the source; after the source example is removed from the contract, it still names it from the record and says it is gone | Browser | Yes |
| 3 | Editing a copy's name or description in the older editor keeps its `x-source`; Duplicate does not carry it | Unit (view) and browser | Yes |
| 4 | `/project/save-example` keeps a well-formed `x-source`; refuses an unknown kind, an extra key and a wrong type, each with a finding; a retried identical save is still recognised | Agent unit | Yes (dropped) |
| 5 | `/project/save` keeps `x-source` on an example | Agent unit | No (regression guard) |
| 6 | Export, then import, keeps `x-source` byte for byte | Unit | Expected no; guard |
| 7 | After Make it my screen and a change to the copy, a demo replay of that purpose plays the design system's example, not the copy | Unit (core) and browser | **Yes, if problem 5 is real** |
| 8 | `existingExampleFor` ignores an `example-copy`; keeping a replay is not refused because of a copy | Unit | Yes |
| 9 | `findProbableReplays` never reports an `example-copy`; still reports legacy and `example-replay` entries as before | Unit | Yes |
| 10 | Model context: zero, one and two unchanged copies give the same context as zero (3,405 characters in the review's fixture); a changed copy is sent; a legacy copy is also left out | Unit (core) and agent | Yes |
| 11 | A legacy record (sentence only) reads as a source with kind unknown and id only, and the Inspector shows it as today | Unit and browser | No (guard) |
| 12 | Build's Keep of a demo replay, in the browser and connected, stores `x-source` (`example-replay`) and no sentence, and the connected path reports no false conflict | Unit, agent and browser | Yes |
| 13 | Approval, eligibility, discovery and checks give identical results with and without `x-source` on every example | Unit (core) | No (guard) |
| 14 | `exampleSourceOf` refuses each malformed shape on write and treats it as absent on read | Unit (core) | Yes (new) |
| — | Default-artifact check, local-only isolation, the existing suites | CI | — |

---

## 7. Exclusions

- No change to the shared specification, dspack-gen, the emitter, the authority, or any pin.
- No `x-source` on compositions; the conversion (A3) decides how a composition records the screen it came from,
  reading this field.
- No version history of screens, no ancestry beyond one source, no "update from the example". The record is a
  **source claim, not a verified editing history**: whether a screen still matches its example is worked out by
  comparing surfaces, never read from the record.
- No change to how approval, eligibility, discovery or publication behave, and no wording that suggests a copy shares
  its example's standing.
- No general pass-through of other `x-` keys through the agent's example writer.
- No rewrite of stored records.

---

## 8. Decisions

| # | Decision | Recommendation |
|---|---|---|
| SP-1 | Ship the shared parts in the default build (the reader, the kept replay's new record, the older editor keeping the key, model-context de-duplication), with no visible change and a production check | Yes. Holding them back would mean two behaviours of shared code |
| SP-2 | The shape in section 2, strict on write and tolerant of extra keys on read | Adopt |
| SP-3 | Stop writing the replay sentence into descriptions; read it as a fallback indefinitely; do not rewrite old records | Adopt. Old copies and replays cannot be told apart, so a rewrite would have to guess |
| SP-4 | Replay lookups ignore `example-copy` entries (`scriptedReplaySource`, `existingExampleFor`, `findProbableReplays`) | Adopt |
| SP-5 | A model's refinement of a demo replay gets no `x-source`; its existing description sentence stays. It is a model's new material, not a copy or a replay | Adopt. A third kind can come with the conversion if it needs one |
| SP-6 | The older editor keeps an entry's `x-source`; a copy from a reference row gets none (*corrected at A1*: the editor has no Duplicate of a project entry) | Adopt |

**Size.** Roughly: one core module with its tests, the agent's writer, two Composer writers, four readers and one
helper at three call sites. One pull request, one exact-head CI run, then the production check. Independent review is
the owner's choice; the change touches a shared writer and stored data, which is the kind of change the owner has
asked to see reviewed before.
