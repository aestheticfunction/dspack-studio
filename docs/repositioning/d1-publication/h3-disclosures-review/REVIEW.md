# H3 disclosures: independent acceptance review (pull request 210)

1 January 2027 (UTC). Candidate `0b9917fd8884c1ab3b897953c2f518236fb06228`, against `main` `a59efe3f0445d7ee90536049a58cd001321d57f3` and CI run 53157041748, attempt 1. The reviewer did not write the change. Nothing was changed on the candidate, rerun in CI, merged, deployed, switched on or paid; every model here was a stub on this machine.

## 1. Verdict: REVISE

**One blocking defect, R-1.** When an Ollama model is used that was found by the local agent and never given an address in Settings, and the agent's own Ollama address is another computer, the page says the request goes "to the address in Settings". It does not. New screen, a ready-made outline, Try again and Change it all say it, and Settings then shows `http://localhost:11434`.

Everything else examined is acceptable as built, the button bar that does not stick included. The correction is to words, in files H3 already changes. It needs no change of routing and none to `state.tsx`.

| | |
|---|---|
| **Implementation** | Not accepted until R-1 is corrected, or the owner accepts it as a stated limitation (section 2) |
| **Release** | Not ready in either case: section 9 lists what a person or a later step still has to do |

## 2. R-1: the local agent's default address is described as the address in Settings

**What happens.** The agent lists the Ollama models found at its `OLLAMA_URL`, and New… offers them ("Local: found-model") with nothing set up in Settings. The page then sends no address with the request (`state.tsx`, `providerConfig`), and the agent uses its own (`apps/agent/src/providers.ts:21`, `:29`). `providerCopy` is given only the model's name, so it always says "the address in Settings" (`build-view.tsx:77`).

**Shown with the real agent,** with `OLLAMA_URL` set to a server at another network address ([output](outputs/real-agent-other-address.txt), [probe](probes/real-agent.cjs)):

| Pressed | The page says | Settings shows | The request went to |
|---|---|---|---|
| New screen, "Draft it" | to the address in Settings | `http://localhost:11434` | `http://192.0.2.2:18434` |
| Try again | the same | the same | the same |
| Change it | the same | the same | the same |
| A ready-made outline, "Create the journey and draft its steps" | the same | the same | the same |

It is also so where Ollama was set up with the address left blank. New journey reads the same words; its first press sends nothing with a local model, and its outline is the last row.

**Controls.** With Ollama set up at an address, all four are true. With `OLLAMA_URL` unset, all four are true, because the agent's default is the address Settings shows ([output](outputs/real-agent-default-address.txt)).

**Why it blocks.**

- It names a wrong destination before sending, which is what H3 exists to prevent. The next sentence, "If the model there runs on this computer, what you send stays on it", then invites the reader to conclude that nothing leaves.
- `OLLAMA_URL` is documented (`README.md:64`, `docs/COMPOSER.md:92`), and pointing at another computer is its purpose.
- The candidate already has the true words, "Ollama at the agent's own address, which may not be the one in Settings". It uses them for one route and not for this one.
- It can happen on both sites.

**In its favour:** it needs a setting that whoever runs the agent made; the routing is `main`'s, and `main`'s words there ("nothing leaves your machine") are also untrue.

**What a correction must do**

1. Where the Ollama model in use has no address set in Settings (none, or blank), New screen, New journey, the outline editor, Try again and Change it name the agent's own address. `configuredProviders` is already given to the page, so `state.tsx` is not needed.
2. Settings' local paragraph ("to the address set below") is true in that state too.
3. Which model is used, and where a request goes, do not change.
4. Page tests fail first: a model the agent lists, with nothing set up in Settings, at each of those places. Control: the same model with an address set. Today every follow-up case starts with Ollama set up, so none can see this.
5. The default artifact is compared again, and one CI run is authorized for the new candidate.

**The alternative is the owner's:** accept R-1 as a stated limitation. It is not recommended; the correction is small, and the sentence is the deliverable.

## 3. Every place that generates, and what it says first

Only three files start a generation (`workspace.tsx`, `outline.tsx`, `build-view.tsx`), and only `planFlow` and `runBuild` send. The older Build page is reached in the redesigned interface only when a project is not ready, where it offers nothing to press.

| Entry | Words before the press | Destination |
|---|---|---|
| New screen; the guided build; a waiting step's "Draft this screen…" (they open New…) | Yes | True, but for R-1 |
| New journey, "Outline the journey" | Yes | True for a hosted model, which is sent the goal and the purposes. A local model is sent nothing |
| A ready-made outline, from Build, from New… or reopened | Yes | True, but for R-1 |
| Try again; Change it | Yes, and each button is described by them | True, but for R-1 |
| Example replay | None on a draft; "No model is called" under Options | True |

The candidate's hosted page tests and the sheet's spec were run here: 60 passed, 1 skipped because the default artifact was not beside it ([output](outputs/hosted-page-tests.txt)). CI runs that one.

## 4. The routing written twice

**Routing is unchanged.** `state.tsx`, `apps/agent` and `apps/composer/worker` have no difference from `main`. `followUpModel` is the expression that stood in two places in `workspace.tsx`, and the press and the words now call the same one.

**The second copy was compared with a route written independently** from `workspace.tsx`, `state.tsx` and the agent, over 364 combinations of the draft's model, the one chosen, still offered or not, browser or folder project, and Ollama set up or not. **They disagree in one way only, R-1** ([output](outputs/routing-all-combinations.txt)). The 44 counted include combinations a person may not be able to reach.

**Folder projects, with the real agent.** The candidate's page tests do not cover these. Nine pairs of draft and chosen model: words and destination agree in all nine, first press and Try again ([output](outputs/folder.txt)).

| Challenge | Result |
|---|---|
| Switching provider, then reopening a draft | True in every pair tried |
| The draft's own model no longer offered | It uses the one chosen, hosted included, and says so |
| An OpenAI-compatible draft with a hosted model chosen | "nothing is sent to a model" is true; the agent refuses it, in both kinds of project |
| Hosted AI not offered | Settings says nothing is sent to it, and New… has no sending words. Without a session at the pilot, the same, with no model named |
| The local agent not running | The words say where it would go; nothing is sent. Harmless |
| **The agent's default address** | **R-1** |

**Do the page tests hold the copies together?** Yes, for what they cover. With the route in `state.tsx` changed so that the chosen provider no longer rides with another model's draft, the two tests of that case fail and 14 pass ([change](outputs/routing-mutation.diff.txt), [output](outputs/routing-mutation-tests.txt)). SW-1 changes that file, so they must be run on the two together. A trial merge with pull request 211 at `9459ea2a` is clean; it was not built.

## 5. The other statements

| Statement | Finding |
|---|---|
| Kept screens are sent, with their requests | **True.** Every example of the same purpose becomes a request and an answer (dspack-gen `compileContext`), and a kept screen is one. The page test reads it from what is posted, on a second draft and a change |
| The pilot keeps no text | **True in the source.** Logging is off (`observability`, `collectLog: false`), and the ledger's tables hold no request or answer. The pilot's 123 tests pass here. The deployed settings were not read again |
| "session's times, request and refusal counts, and costs", under a code | **True** of the `sessions`, `counts` and `calls` tables after H4. It does not name the salted digest of the address, as the record says |
| What Cloudflare keeps; what the provider is asked | Agree with the accepted facts of 31 December. **Not verified again** |
| "If the model there runs on this computer, what you send stays on it" | **The qualification is right.** By a search of [Ollama's documentation](https://docs.ollama.com/cloud), cloud models run in Ollama's cloud and stay available to local tools. The page itself could not be opened here. R-1 is about which address "there" is |
| Local or remote | "Local" names the way through the agent, not where the model runs. The sentences say so; the labels do not (W-4) |
| The key | Passed to the agent and not saved in the browser: true, and tested |
| The pilot's paragraph | Shown only where `/api/models` speaks for the caller |

## 6. The button bar: accepted

Measured by touch and keyboard with the hosted words shown ([output](outputs/layout.txt), [probe](probes/layout.cjs)); 0 failures.

| | 390 × 667 | 320 × 720 | 390 × 844 |
|---|---|---|---|
| The bar | Under the screen, 223 px | Under the screen, 292 px | Stuck, 223 px (26%) |
| Try again, Discard, Keep: on screen at opening | No; by scrolling | No; by scrolling | Yes |
| At the end: whole, uncovered, 44 px tall | Yes | Yes | Yes |
| Reached by keyboard; anything wholly hidden when focused | Yes; nothing | Yes; nothing | Yes; nothing |
| After one tap on Discard, under the finger | "Don't discard", which has the focus | The same | The same |
| The bar while it asks | Does not move | Does not move | Does not move |
| Six hurried taps, or Enters | The draft stays | The draft stays | The draft stays |
| Escape; Keep | Focus back on Discard; keeps | The same | The same |

The same holds at 360 × 740 (not stuck), 768 × 1024 and 820 × 640 ([output](outputs/layout-other-sizes.txt)). Screens: [opened](shots/390x667-1-opened.png), [end](shots/390x667-2-end.png), [question](shots/390x667-3-question.png), [320 px](shots/320x720-2-end.png). This is emulated Chromium, not a phone.

## 7. Tests, CI, H4 and the default build

| | Finding |
|---|---|
| **The sheet's test** | The cause is as recorded. With a spinner screen third or last, `main`'s spec fails 4 of 4 on two `status` elements, and passes with another screen there ([output](outputs/usefulness-original.txt)). The corrected one passes all 48 orders ([output](outputs/usefulness-corrected.txt)). Only the locator changed: same words, time limits and no retries |
| **No gate weakened** | No page test of `main` is gone or renamed; 47 are added, all in `composer-a7-hosted.spec.ts`. No workflow, configuration or dependency change |
| **Earlier CI** | The failure, run 53077533406, and the pass, 53083672919, are both attempt 1. Their kept logs equal GitHub's, line for line (2,300 and 3,008). All 66 of the candidate's evidence checksums verify |
| **This CI run** | 53157041748: `pull_request`, attempt 1, the only run on this head. It tested `7dbcf24a`, the merge of the candidate into `a59efe3f`, whose tree `a4d8c94a` **is the candidate's own** |
| Its totals, from the log | Redesigned 2,365 passed and 5 skipped (`main`: 2,318 and 5); smoke 294; agent 91; local-only 97 and 10; exhibit 111 and 4 skipped; Composer's unit tests 2,739 and 4 skipped. No step of `test` failed. `protocol-p0` passed, and never blocks |
| **H4** | `main` at `a59efe3f` is an ancestor. `apps/composer/worker` is the same tree, `786733ef`; so is `packages`, `46505b61` |
| **The default build** | Built twice in one directory: 26 of 30 files identical, the other four differing only in generated names ([output](outputs/default-artifact-compared.txt)). A separate comparison of all 60,598 string literals finds none different and none of the new words ([output](outputs/default-artifact-strings.txt)) |

The candidate's record was written before this run and does not hold its result, as the pull request says. The closure should add it; the `test` log is [kept here](ci/run-53157041748-job-164608897119.txt).

## 8. What kind of issue each one is

**A genuine disclosure defect, blocking:** R-1.

**Wording, open, nonblocking**

| | |
|---|---|
| W-1 | "Rules and components" leaves out the design system's name, the purpose's description and its patterns' guidance, which are sent too. In a connected project a person may have written them |
| W-2 | The key is "passed to the agent"; that the agent gives it to the provider at that address is not said |
| W-3 | For "Outline the journey" the words say more than that press sends |
| W-4 | "Local:" and "This device only" can be read as "nothing leaves". The designer's reading asks about the second |

**Presentation, nonblocking**

| | |
|---|---|
| L-1 | On a short or very narrow phone, Keep and the sending words are below the screen when a draft opens |
| L-2 | A draft's Technical details name the model it was made with, whichever provider answered |

**Assigned elsewhere, not reopened:** the notice in `state.tsx`, with SW-1.

## 9. Still to do, apart from this verdict

**Two checks are a person's. Neither is done, and neither is claimed.**

1. **Comprehension:** a designer who has not seen the pilot answers the four questions of the candidate's `reading.md`. R-1's correction may change Settings' local paragraph, which that page shows, so the reading belongs on the corrected candidate. It covers the start page, New… and Settings, not the words beside a draft.
2. **Analytics:** the owner, signed in at the pilot, looks for `cloudflareinsights` in the page source. If it is absent, "Cloudflare measures visits to this site" is decided again for the pilot.

`PROMPT-H3.md` made both conditions of acceptance. The owner asked for them to be recorded separately, so they did not decide this verdict. They remain conditions of release.

**Before either launch, also:** R-1 settled; SW-1 with the notice, tested together with H3 (the public launch); `main`'s CI after the merge; real devices and a screen reader; the promotion or the pilot's deployment, each with its own authorization.

## 10. Limits of this review

- Chromium only. No real phone, screen reader, live site or Cloudflare setting.
- The full redesigned suite was not repeated here; its result is CI's.
- R-1's "other computer" is this machine's own network address. What is shown is which address the agent calls.

How the skill packs were applied: [skills.md](skills.md).
