# H3: the page says what is saved, what is sent, and to whom

1 January 2027. Increment 3 of [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md), with disposition P-6 of [A6-DECISIONS.md](A6-DECISIONS.md), section 57. **Accepted by the owner, merged as `9b24f67d` and closed as an implementation (section 18); not released.** The sections before 18 are as they stood when written. Two checks are a person's and are **not done**: the designer's reading, and the owner's look at the signed-in pilot (section 9). An [independent review](https://github.com/aestheticfunction/dspack-studio/blob/659d9c30a34066e4f96fe02b9ed9b261561c9fd5/docs/repositioning/d1-publication/h3-disclosures-review/REVIEW.md) of `0b9917fd` returned **REVISE** for one defect, R-1, corrected since (section 17); **a focused re-review of it is still to come.** Of the three CI runs before that correction, the first failed on an intermittent test inherited from `main`, since corrected, and the other two passed (section 13). The two ways past the sending line that were found afterwards, in the outline editor (section 12) and in a draft's Try again and Change it (section 15), are corrected. Evidence: [disclosures-evidence/](disclosures-evidence/).

## 1. One thing the facts did not hold

**The screens a person keeps are sent to the model, with the requests that made them.** The verified list named the request, the rules and components and, for a change, the screen. Each draft also carries **every example screen of the same purpose**, and a screen that is kept becomes one (`acceptedExampleEntry`; dspack-gen's `compileContext` makes a user turn and an assistant turn of each).

Read from what the page posts: after one screen is kept, the next request for the same purpose carries the first request word for word and the first screen (`e2e/composer-a7-hosted.spec.ts`, "H3, what is sent"). That test passes on `main`: **nothing about what is sent changed here, only what is said.** The starting words would have left it out. It is now said, for hosted and local models.

A journey's outline sends less. A hosted model is sent the goal and the design system's purposes; a local model is not asked for the outline at all.

## 2. What the page says

| Where | Words |
|---|---|
| Start page | Your projects are saved in this browser. Nothing to install. |
| New screen and New journey, with a hosted model; between the box and the button. The same in Settings | *{Model}* drafts on its provider’s servers. It is sent your request, your design system’s rules and components, and example screens for the same purpose, including ones you have kept, with their requests. When you change a screen, it is also sent that screen and the request that made it. The checks run in this browser. |
| **The pilot only:** under the button there; under the words above in Settings | This pilot’s servers don’t keep what you write or what comes back. What you keep is saved in your project, in this browser. Under a code, the pilot keeps your session’s times, request and refusal counts, and costs. Cloudflare keeps the time, model, size and cost of each call to the model, and your email address and sign-ins. We ask the provider not to keep your text, but we can’t check that. |
| The outline editor, above “Create the journey and draft its steps” | The words for the model in use, as in New…; on the pilot, its paragraph under the button |
| A draft: above its Keep bar, and above “Change it” where that bar is covered or not stuck (section 15) | *Try again and Change it:* then the hosted words; or *Try again and Change it use {model}.* then the local words. “Try again” alone where there is nothing to change |
| … an Ollama draft with no local model chosen | … goes through the local agent to Ollama at the agent’s own address, which may not be the one in Settings … |
| … an OpenAI-compatible draft with no local model chosen | *{Model}*, which is not the model chosen now, so nothing is sent to a model. |
| Settings, where hosted AI is not offered | Not available here, so nothing is sent to it. |
| New…, with a local or own model | To draft, your request goes through the local agent to the address in Settings, with your design system’s rules and components, and example screens for the same purpose, including ones you have kept, with their requests. When you change a screen, that screen and the request that made it go too. |
| … Ollama adds | If the model there runs on this computer, what you send stays on it. |
| … an Ollama model with no address saved in Settings (section 17) | “to the address in Settings” becomes “to Ollama at the agent’s own address, which may not be the one in Settings”, in New…, the outline editor and beside a draft |
| Settings, local, with no Ollama address saved | … through the local agent to the address saved for its provider, … No Ollama address is saved, so an Ollama model is reached at the agent’s own address, which may not be the one shown below. *Then the Ollama sentence.* |
| … OpenAI-compatible adds | The key you enter is passed to the agent and not saved in this browser. |
| Settings, local | Use a model you run yourself, or your own provider, through the local agent on this computer. *Then the local words above, “to the address set below”, and the Ollama sentence.* The address and the model you choose are saved in this browser. A key you type is held in this page’s memory, passed to the agent and not saved. |
| The key’s placeholder | sk-… (not saved in this browser) |
| Settings, “Page visits” | Cloudflare measures visits to this site. |

Example replay's words are unchanged. The words are in one place, `apps/composer/app/disclosure.ts`, which Build and Settings both read. The start page's sentence is on its own line in `projects-home.tsx`, so only that line changed there.

**How the page tells the sites apart:** the pilot's paragraph shows only where `/api/models` speaks for the caller (`useHostedAccess()` is not null), with a session or without. No hostname is tested.

## 3. Where this differs from the starting words

| Starting words | Here | Why |
|---|---|---|
| Request, rules, and for a change the screen | Adds example screens, including kept ones, with their requests | Section 1 |
| “drafts the screen” | “drafts” | The same words stand in New journey |
| “If that address is this computer, nothing leaves it.” | “If the model there runs on this computer, what you send stays on it.” | An Ollama `-cloud` model is called at an address on this computer and runs on ollama.com ([Ollama's documentation](https://docs.ollama.com/cloud)) |
| Nothing of the pilot's own record | “Under a code, the pilot keeps your session’s times, request and refusal counts, and costs.” | The ledger keeps it. Without it the paragraph reads as if the pilot keeps nothing |
| “each request” | “each call to the model” | A draft is two calls or more, and on this page a “request” is what the person typed |
| “your sign-in” | “your email address and sign-ins” | That is what is kept |
| “in your project, in this browser” | For a project opened from a folder: “your project’s folder, on this computer” | Such a project is not kept in the browser |
| *{Model}*, always | “The hosted model” where the endpoint names none (no session) | The pilot's may be Haiku or Sonnet; the fallback name “Claude Haiku” would be a guess |
| The pilot line under the hosted one | In New…, under the button | Section 6 |

**Page visits: nothing was added.** The public page's source carries the tag (read by GET on 1 January). The tag's script is on a host that this session's network does not allow, so **what it sends was not read**, and the sentence claims only that visits are measured. The local demonstration's artifact (`out-local`, never deployed) does not show the sentence.

## 4. Other sentences in the redesigned interface

**Corrected**, being about what is sent. Drafting with hosted AI from a repository project sends its design system to the provider, so the first and third were untrue on the pilot.

| Where | Was | Now |
|---|---|---|
| Connect a repository | “…and any provider keys stay on your machine — nothing is uploaded.” | “…your edits are written to them. Drafting with a model sends it your request and your design system.” |
| The same page, the folder | “The agent reads it in place; nothing is uploaded.” | “The agent reads it in place.” |
| Repository | “…— nothing leaves your machine.” | “These steps run on your machine.” |

**Reported, not changed:**

- A notice in `state.tsx` about a local model. Carried forward as a release correction (section 14).
- **“This device only”** (application bar, project panel, sample card). True of where the project is saved. Beside hosted AI it can be read as “nothing leaves”. The reading asks about it.
- “Local”, in “Local: *model*” and “Local AI & your own provider”, names the way through the local agent, not where the model runs.
- Example replay's “nothing leaves this machine”, kept as instructed: true of the request; the visit is measured all the same.
- The public site's present interface keeps its words, the two about local models among them. Not in scope.

## 5. The facts, one by one

| Fact | Where the page says it, or why not |
|---|---|
| Hosted AI is sent the request, the rules and components and, for a change, the screen and its request | New screen, New journey, Settings. **Also said: kept screens** (section 1) |
| The pilot's Worker, ledger and gateway keep none of that text | The pilot's paragraph, first sentence |
| The gateway asks the provider to keep nothing; whether it complies can't be checked | “We ask the provider not to keep your text, but we can’t check that.” |
| Cloudflare keeps the time, model, size and cost of each paid call | The pilot's paragraph |
| The ledger keeps, under a code, when a session was open and what it cost | “times … and costs”. It also holds each call's model and token counts, which Cloudflare's sentence names, and a salted digest of the address, by which it knows a person again: not named |
| After H4, also how many requests it made and how many were refused | “request and refusal counts”, at the owner's preference. H4 merged as `a59efe3f`; it keeps both counts for each session, and no text. “Refused” there includes a request the model was too busy to answer |
| The sign-in keeps the person's address and sign-ins | “your email address and sign-ins” |
| Web Analytics is on for the zone; the public page carries its tag; the pilot's is inferred | “Cloudflare measures visits to this site.” **The pilot's tag has not been seen** (section 9) |

## 6. New… at 390 px

On `main`, the fullest dialog (a first run, with the guided card) leaves 159 px below “Draft it” in a 390 × 667 view, which a phone browser's bars can leave of a 390 × 844 screen. Both paragraphs above the button took more than that, and the button left the view (755 of 667).

So what is **sent** stands above the button, and what the pilot **keeps** directly under it (below the notes a press can give). Both describe the request box, so a screen reader is given both when the box takes focus, before Enter or the button. In view in all 16 cases measured, with 22 px to spare at the tightest: [main](disclosures-evidence/button-in-view-main.txt), [this change](disclosures-evidence/button-in-view-candidate.txt). Measured at the default text size and density.

## 7. Verification

| | Result |
|---|---|
| **Failing first, on `main`** | Words: 9 of 11 fail; the two that pass are controls. Pages: 11 fail, 14 pass (the 12 earlier tests, “what is sent”, and the default artifact's control). The build scan lists all 13 replaced sentences ([fail-first/](disclosures-evidence/fail-first/)) |
| After it | Words 16 of 16 with H-5's; the hosted page tests 27 of 27 |
| **Negative control** | The pilot's paragraph shown unconditionally: 4 tests fail, among them the public answer with no `hosted` part ([control/](disclosures-evidence/control/)) |
| **The default artifact, `main` against this** | 26 files identical; 4 differ only in the build id, Next's render key, chunk names and 87 local variable names in the webpack runtime; **0 unexplained.** A build of `main` against another, and one hand-changed string that fails it, are kept beside it ([artifacts/](disclosures-evidence/artifacts/)) |
| The public artifact's words | `composer-build.spec.ts`'s line passes untouched; the scan finds none of the new words in it |
| Accessibility | No axe violation in New screen, New journey or Settings, at 1440 and 390 px |
| Every workspace's unit tests; type checks | Pass, but for one known intermittent test (`withdrawal.test.ts`, F2-IMPLEMENTATION.md §11.4): it failed once and then passed 10 of 10 alone |
| Every page suite that builds from these files | All 2,338 redesigned tests ran (5 skipped), and the local-only (97), smoke (294) and real-agent suites (91, 10). **One failed once:** RO-4 (`composer-v6a.spec.ts:611`, recorded as unresolved in RECOVERY-UX.md), with four runs sharing the machine; 10 of 10 alone ([local/](disclosures-evidence/local/verification.txt)) |

**The default build needed one correction to get there:** a flag that a default build does not define was read at run time and brought Next's `process` polyfill into a chunk. It is now read behind the literal experimental flag.

## 8. The expected answers (not for the reader)

The reader's page is [disclosures-evidence/reading.md](disclosures-evidence/reading.md); site A is the public one, site B the pilot.

| | A | B |
|---|---|---|
| **Sent** | Nothing: no model is connected. One's own model would be sent the request, the design system and its example screens | The request, the design system's rules and components, example screens with kept ones and their requests; for a change, the screen and its request |
| **Where to** | Nowhere | The model's provider |
| **Saved** | Projects, in this browser | Projects, in this browser. The pilot: no text; times, counts and costs under a code. Cloudflare: time, model, size, cost, email and sign-ins. The provider: asked not to keep, unchecked |
| **Measured** | Visits, by Cloudflare | Visits, by Cloudflare |

**Accepted when** a designer who has not seen the pilot says this from the pages alone.

## 9. Not done, and not claimed

- **The designer's reading.**
- **The owner's look at the signed-in pilot's page source for `cloudflareinsights`.** If it is absent, the sentence on page visits is decided again.
- No screen reader, no real device and no live site. The screenshots are the built artifact served locally, with `/api/models` answering as each site's Worker does.
- gstack, pstack and tstack were not read in this session.
- Nothing at Cloudflare was read or changed. The pilot's settings are as the table of facts gives them (31 December).
- A refusal code that the page does not know hides the pilot's paragraph, as it already hides the message (`hosted-access.ts`, `SAID`). The only one today is `invalid-request`, which `/api/models` does not give. H4, as merged, adds none.

## 10. For the independent reviewer

```bash
git diff 725d84a6 -- apps e2e
pnpm install --frozen-lockfile && pnpm build:contracts && pnpm build
pnpm --filter composer exec vitest run app/disclosure.test.ts app/hosted-access.test.ts
pnpm --filter composer build && pnpm --filter composer build:experimental
pnpm exec playwright test --config playwright.composer-experimental.config.ts composer-a7-hosted
# The default artifact: build main into a copy of apps/composer/out, then the candidate, in the same directory.
python3 -I docs/repositioning/d1-publication/functional/disclosures-evidence/artifacts/compare-artifacts.py <main out> <candidate out>
```

Worth attacking: whether anything else is sent that the words leave out (the e2e test reads one path); whether the local-name comparison could pass a real change; whether “the model there runs on this computer” can still be untrue; and whether a designer reads “This device only” against the words.

## 11. Accepted by the owner, 1 January 2027

The owner accepted, with the authorization for the test correction:

| Accepted | What it is |
|---|---|
| The revised disclosure layout | What is sent stands above the button; what the pilot keeps, directly under it (section 6) |
| The Ollama wording | “If the model there runs on this computer, what you send stays on it.” |
| The hosted-model fallback | “The hosted model”, where the endpoint names none |
| The additional privacy corrections | The connect-a-project page's two sentences and the Repository page's one (section 4) |

Accepted with the authorization for the outline correction, the same day:

| Accepted | What it is |
|---|---|
| The kept-screen disclosure | That example screens, including kept ones, are sent with their requests (section 1) |
| The pilot-record paragraph | The pilot's sentence about its own record, preferring “request and refusal counts” if the layout permits. It does: the paragraph stands under the button, and the button's place is unchanged |

## 12. Is the sending line read before the generation action?

**Yes: from New…, in the outline editor, and beside a draft's Try again and Change it (section 15).** In New… the line is wholly on screen above the button in all 24 cases measured, before anything is pressed ([sent-before-press.txt](disclosures-evidence/sent-before-press.txt)).

**The way past it, found and corrected.** On the Build page a ready-made journey outline opens without New…, and “Create the journey and draft its steps” sends from there: each step's sentence, with the design system and kept screens of the same purpose ([unshown-path.txt](disclosures-evidence/unshown-path.txt), taken at `657c911b`). The words now stand above that button and describe it, so a screen reader is given them with it; on the pilot what is kept stands under it. They appear only where pressing would send: a model that is sent words, and a step left to draft. Change the model while the outline waits and the words change with it.

| | |
|---|---|
| Failing first | The six new tests all fail on the editor as it was ([outline-bypass-before.txt](disclosures-evidence/fail-first/outline-bypass-before.txt)) |
| A2UI 0.9.1 and 1.0, at 1440 × 900 and 390 × 667 | Before the button in the document; said with it; whole and uncovered on screen with the button at the foot and with it focused; no axe violation. Nothing under `journeys/` reads the A2UI version |
| Every way to a first generation | New… from the list, from the Build page's two buttons and from the guided build; “Outline the journey”; each way into the outline editor (a ready-made outline, one chosen in New journey, one returned to from the list); a waiting step's “Draft this screen…”, which opens New… |

At 390 × 667 the notice that a project was opened stands over the foot of the screen for a few seconds, as it did before this; it covers the button, not the words.

## 13. The first CI run, and the one test correction

**Run [53077533406](https://github.com/aestheticfunction/dspack-studio/actions/runs/53077533406), on `a07810ed`, attempt 1: failed.** In the exhibit suite 110 tests passed, 1 failed and 4 were skipped. Every later step was skipped, so **that run never built or page-tested Composer**. `protocol-p0` passed. Kept: [the run](disclosures-evidence/ci/run-53077533406.txt) and [the failed job's log](disclosures-evidence/ci/run-53077533406-job-164359336111.txt).

**The cause is inherited from `main`.** `e2e/usefulness-sheet.spec.ts`, which arrived with the sheet in `b71cdac9` (29 December), read the sheet's message with `getByRole("status")`. Two of the sheet's 24 screens (H0/1/S4 and H1/1/S4) draw a spinner, which has that role ([spinner-screens.txt](disclosures-evidence/ci/spinner-screens.txt)). The order is drawn anew for every sheet, and the spec reads the message on the third screen and on the last: with a spinner screen in either place the locator matches two. By that, one run of the spec fails about 16% of the time (1 − 22/24 × 21/23), and CI runs it twice. The spec, the sheet and the harness are the same on `main`, and no file that had changed here is in the sheet's bundle ([sheet-inputs.txt](disclosures-evidence/ci/sheet-inputs.txt)).

**The correction is to the test alone:** both places now read the status in the sheet's own header. The two expected texts, the timeouts and the absence of retries are unchanged.

| | Result |
|---|---|
| `main`'s spec, each of the 24 screens standing third and last | 4 fail, the two spinner screens in both places, with CI's error; 44 pass ([matrix-original.txt](disclosures-evidence/ci/matrix-original.txt)) |
| The corrected spec, the same 48 orders | 48 pass ([matrix-corrected.txt](disclosures-evidence/ci/matrix-corrected.txt)) |
| The sheet's message broken six ways: absent or wrong, half done or complete, or not a status | Each fails all 6 of its runs, spinner screens among them ([controls.txt](disclosures-evidence/ci/controls.txt)) |
| The exhibit suite, and the spec under the redesigned config | 111 pass, 4 skipped; 2 pass |

`forced-order.cjs` beside them sets the order: it runs a copy of the spec in which only the order the page reads is changed, and removes it.

**Run [53083672919](https://github.com/aestheticfunction/dspack-studio/actions/runs/53083672919), on `657c911b`, attempt 1: passed.** Every suite ran: the redesigned one 2,333 passed and 5 skipped, smoke 294, agent 91, local-only 97 and 10, exhibit 111 and 4 skipped. It tested that commit merged into `main` at `725d84a6`, **before H4 merged**. Kept: [the run](disclosures-evidence/ci/run-53083672919.txt) and [the test job's log](disclosures-evidence/ci/run-53083672919-job-164379013110.txt).

**Run [53157041748](https://github.com/aestheticfunction/dspack-studio/actions/runs/53157041748), on `0b9917fd`, attempt 1: passed.** It tested that commit merged into `main` at `a59efe3f`, H4 included: the redesigned suite 2,365 passed and 5 skipped, smoke 294, agent 91, local-only 97 and 10, exhibit 111 and 4 skipped, Composer's unit tests 2,739 and 4 skipped. Kept: [the run](disclosures-evidence/ci/run-53157041748.txt) and [the test job's log](disclosures-evidence/ci/run-53157041748-job-164608897119.txt). It did not see R-1.

## 14. Carried forward: a release correction in `state.tsx`

*(Made on 2 January 2027, with SW-1, merged as `ad63f44a`: section 18. What follows is as it was carried forward.)*

The notice shown when a local model is chosen and the agent is not running says: “This model **runs on your machine** through the local agent, which isn’t running.” It is not so for a model at another address, or an Ollama cloud model. **To be corrected before release, together with SW-1** (on 1 January SW-1 reported the correction made, in these words, committed and not pushed; not seen here), which changes that file (the line is 1606 on `main` and 1715 on its branch, its words unchanged). Proposed, for redesigned builds only, so that the public site's present artifact stays as it is: “This model is reached through the local agent, which isn’t running.”, with the rest of the notice unchanged. The file is not edited here.

## 15. Try again and Change it

Found while checking them, **reported before the push, and corrected with the owner's authorization** of 1 January: words only, which model is used is unchanged.

**Where they send.** Two rules, neither of them “the model chosen now”: the draft's own model is used while it is offered (`workspace.tsx`), and for the local agent the provider of the model chosen now goes with the request and is taken first (`state.tsx`; `apps/agent/src/project.ts`). So, on the app before the words ([follow-up-destinations-before.txt](disclosures-evidence/follow-up-destinations-before.txt), [follow-ups.txt](disclosures-evidence/follow-ups.txt)):

| A draft, then | Both controls send to |
|---|---|
| Hosted, reopened; or Example replay or a local model chosen | The hosted model |
| Local, its provider set up anew so the model is gone, Hosted chosen | The hosted model |
| Local, reopened | Its own model |
| Local, **another local model** chosen | **The one chosen**, not the draft's |
| Local Ollama, Hosted or Example replay chosen | Ollama at **the agent's own** address, not the one in Settings |
| Local OpenAI-compatible, Hosted or Example replay chosen | The agent, which reaches no model |

The last three were found in this pass: the first report had the draft's own model deciding.

**What was done.** The words for where the press will go stand above the Keep bar, naming the controls, and both buttons are described by them. The Inspector repeats them above “Change it” only where the bar cannot be relied on: a narrow window, where the Inspector covers it, or a short one, where it does not stick. One function gives the model to the press and to the words (`followModel`). The routing after it is written out a second time in `disclosure.ts` (`followUpTo`), because `state.tsx` is not to be edited: **the page tests are what hold the two together**, by comparing the words with what is then posted. Example replay drafts, which send nothing, have no words. The pilot's paragraph is not repeated here: each hosted draft or choice of Hosted has shown it.

**What it costs in room, and two corrections the existing tests found before the push.** At 390 px the bar grows from 111 to about 223 px. Stuck at that size on a tall 320 px screen (320 × 720) it covered focused controls whole, which `composer-blocks-a11y` found ([keep-bar-covers-focus.txt](disclosures-evidence/fail-first/keep-bar-covers-focus.txt)). So **on a narrow window where words and bar are over 30% of the height, the bar no longer sticks**: it stays under the screen, directly below the words, as it already does on a window 600 px tall or less. At 390 × 844 it stays stuck; at 390 × 667 it does not, and Keep is reached by scrolling to the screen's end.

Asking about a discard then found the second: the question, with the words above it, passed that 30% at 390 × 844 and unstuck the bar as it opened, moving the button from under the finger (`composer-confirmations`, two tests at both versions; [discard-question-unstuck.txt](disclosures-evidence/fail-first/discard-question-unstuck.txt)). **On a narrow window the words now leave the bar while it asks** (Try again is not offered then, and the Inspector has its own), and whether the bar sticks is decided by the bar alone.

Screens: [desktop](disclosures-evidence/shots/follow-up-1440x900.png), [short window](disclosures-evidence/shots/follow-up-1440x560-short-window.png), [phone, 667 tall](disclosures-evidence/shots/follow-up-390x667-bar.png), [844 tall](disclosures-evidence/shots/follow-up-390x844-bar.png), [phone Inspector](disclosures-evidence/shots/follow-up-390x667-inspector.png).

| | |
|---|---|
| Cases tested | The four asked for (hosted, then Example replay; hosted, then a local model; a local draft falling back to hosted; reopened unchanged) and the other routes above: 8, each pressing each control, 16 tests |
| A2UI 0.9.1 and 1.0, at 1440 × 900, 390 × 667 and 1440 × 560 | Words before each button, on screen with it, part of its description; no axe violation; no sideways scroll; reading and typing send nothing |
| The bar's room | Stuck at 390 × 844, not at 320 × 720, where no control of the screen is covered when focused; asking about a discard leaves it as it was, at 390 × 844 and 390 × 667 |
| Failing first | All 23 of the words' tests fail without them ([follow-ups-before.txt](disclosures-evidence/fail-first/follow-ups-before.txt)) |
| Control | Words that follow the model chosen now: 8 tests fail, the cases where it is not the one used ([follow-ups-selected-model.txt](disclosures-evidence/control/follow-ups-selected-model.txt)) |
| After | The same probe, words beside each control, the same destinations ([follow-ups-after.txt](disclosures-evidence/follow-ups-after.txt)) |

**Reported, not changed:** a draft's Technical details name the model reference the draft was made with (`turn.modelRef`), whichever provider the request went to.

## 16. The combined candidate

| | |
|---|---|
| `main` incorporated | `a59efe3f` (H4, pull request 209), merged in `b3fc572b`; no rebase, no conflict |
| H4's implementation | Unchanged: `apps/composer/worker` is `main`'s tree (`786733ef`) |
| Candidate code | `9ebe1c97`, with R-1 corrected (section 17). Trees: `apps` `02970b40`, `packages` `46505b61`, `e2e` `487e732c`. Commits after it change documents only |
| Difference from `main` outside documents | This change's files alone: the words and their places in `apps/composer`, three specs (one new), and one entry in the real-agent test configuration |
| SW-1 (pull request 211, at `9459ea2a`) | A trial merge with the candidate is clean, though both change `workspace.tsx` and `workspace-css.ts`. It was not built or tested |
| Default artifact against `main`'s | 27 files identical; the other three differ only in the build id, render key and chunk names; **0 unexplained** ([the comparison](disclosures-evidence/artifacts/default-main-vs-candidate-r1.txt)) |
| Run here before this push | Unit tests and type checks; the real-agent suite, 18; 472 of the redesigned specs at both versions; local-only 97; exhibit 111 (4 skipped). All pass. The other redesigned specs were left to CI ([local/](disclosures-evidence/local/verification-4.txt)) |

## 17. R-1: the agent's own address, called the address in Settings

The independent review's one blocking finding ([REVIEW.md](https://github.com/aestheticfunction/dspack-studio/blob/659d9c30a34066e4f96fe02b9ed9b261561c9fd5/docs/repositioning/d1-publication/h3-disclosures-review/REVIEW.md), section 2, on branch `claude/kind-edison-6nvtge`, left as it is). The owner accepted the REVISE disposition and authorized this bounded correction.

**The defect.** The agent lists the Ollama models found at its own address, so one can be chosen with nothing set up in Settings. No address then goes with the request (`state.tsx`, `providerConfig`), and the agent uses `OLLAMA_URL`, or `localhost:11434`. The page said “to the address in Settings”, and Settings shows `http://localhost:11434` there, a default and not a saved address. Section 15 had this route wrong too: it treated a chosen local model as always having its address in Settings.

**Reproduced first,** with the review's own probe and the real agent: 8 sentences false ([review-probe-before.txt](disclosures-evidence/fail-first/review-probe-before.txt)).

**The correction is to words.** An Ollama address is “in Settings” only when one is saved (`ollamaSaved`: none, or a blank one, sends none). Otherwise New screen, New journey, the outline editor, Try again and Change it use the agent-address words that Try again already had for one route, and Settings' paragraph says no address is saved. The saved address is read from `configuredProviders`, which the page was already given. Which model is used, where a request goes, the agent and `state.tsx` are unchanged. The condition “If the model there runs on this computer …” stays, as the review found it right: it states a condition and claims nothing of where the model is.

| | |
|---|---|
| Failing first | A new spec, `composer-h3-agent-address.spec.ts`: the built page against the real agent, every model server a stub. No address saved with `OLLAMA_URL` on another address, the local default, and a blank saved address: 6 fail at every place, at both A2UI versions; the 2 cases with a saved address pass ([agent-address-before.txt](disclosures-evidence/fail-first/agent-address-before.txt)) |
| After | 8 of 8. Each checks the words at the outline editor, New journey, New screen, Try again, Change it and Settings, and that each request reached the expected server. “Draft this screen…” and the guided build open New… |
| Control | Every address counted as unsaved: the 2 saved-address cases fail ([agent-address-never-saved.txt](disclosures-evidence/control/agent-address-never-saved.txt)) |
| The review's probes, after | `real-agent.cjs` with `OLLAMA_URL` set and unset: every sentence true. `folder.cjs`: 9 of 9. `routing.test.ts`, its words given the saved flag: 364 combinations, no disagreement, where the review counted 44 ([review-probes-after.txt](disclosures-evidence/r1/review-probes-after.txt)) |
| The default build | A new parameter to `providerCopy`, and then a new read in the Build page, each changed its compiled code though no string. Both were undone; the helper and a small component give the redesigned interface its words, and the comparison finds nothing but generated names |
| In CI | The spec is added to the real-agent configuration that CI already runs; about a minute |

The spec runs in one configuration only, so its A2UI 1.0 cases set the version's session key themselves. It passes each test's requests for `localhost:8787` on to an agent of its own, which lets each set its own `OLLAMA_URL`.

**Examined and left:** an OpenAI-compatible provider saved with a blank address goes to the agent's built-in `http://localhost:1234/v1`, which is what that field shows as its placeholder. It does not depend on the agent's environment.

The reading's four Settings screenshots were retaken. The other screenshots are unchanged by this.

## 18. Accepted, merged and closed (1 January 2027)

| | |
|---|---|
| Accepted | The implementation, with the focused re-review `5af0e7f1` ([h3-disclosures-rereview/](../h3-disclosures-rereview/README.md)); the conditional local-processing wording; the 320 × 720 observation as nonblocking ([A6-DECISIONS.md](A6-DECISIONS.md), section 60) |
| The reviews | `659d9c30` (REVISE) and `5af0e7f1` (ACCEPT), brought in as the reviewer's commits, unmodified |
| Candidate | `f6d9068f`; its tree `89c7f734`, which is also what CI tested and what `main` now has |
| Merge | `9b24f67d`, pull request 210, 1 January 23:48 UTC |
| `main`'s CI | Run [53218592720](https://github.com/aestheticfunction/dspack-studio/actions/runs/53218592720), push, attempt 1: **passed**, all three jobs; finished 2 January 02:01 UTC. Redesigned 2,365 passed and 5 skipped; real agent, redesigned and local-only, 18; smoke 294; agent 91; local-only 97; exhibit 111 and 4 skipped; Composer's unit tests 2,741 and 4 skipped |
| Public Composer | Redeployed by Cloudflare's build of `main`: version `ef6579a8`, the Worker's code unchanged, the served files the same program (26 of 29 identical, the rest generated names), none of the new words in them, hosted AI off |
| The pilot, its Access policy, ledger and gateway | Unchanged: every Worker's settings, the hostnames, gateways and their policies, both Access applications, the ledger's namespace and the credit read the same before the merge and after `main`'s CI, but for public Composer's version. The pilot's hosted AI is off. Nothing ran its Worker or its ledger from 23:47 UTC to 02:30 UTC. What the ledger holds was not read |
| Evidence | [disclosures-closure-evidence/](disclosures-closure-evidence/README.md) |

**Every CI run of the change,** each on its first attempt:

| Run | On | Result |
|---|---|---|
| 53077533406 | `a07810ed` | Failed: one intermittent test inherited from `main`, since corrected (section 13) |
| 53083672919 | `657c911b` | Passed |
| 53157041748 | `0b9917fd` | Passed; the review then found R-1 |
| 53195182700 | `f6d9068f` | Passed ([the log, kept by the re-review](../h3-disclosures-rereview/ci/run-53195182700-job-164729471336.txt)) |
| 53218592720 | `9b24f67d`, `main` | Passed |

**Outstanding before release**, and not done:

1. **The designer's comprehension check** ([reading.md](disclosures-evidence/reading.md), with the corrected Settings screenshots).

**Closed on 2 January 2027: the notice in `state.tsx`.** SW-1 made it in section 14's words, for the redesigned interface only, with two page tests; merged as `ad63f44a` and accepted by the owner ([STALE-WRITES.md](STALE-WRITES.md), section 12). The public site's present interface keeps its own words.

**Closed on 2 January 2027: the signed-in analytics check.** The owner verified that the signed-in pilot's page source carries the Cloudflare Web Analytics beacon (`static.cloudflareinsights.com/beacon.min.js`, `data-cf-beacon` version 2024.11.0), and accepts keeping Web Analytics on both sites with the sentence “Cloudflare measures visits to this site.” This settles what sections 5 and 9 call inferred or unseen about the pilot's tag. It is the beacon's presence only: what it collects and how long that is kept has not been verified ([the note](disclosures-closure-evidence/owner-analytics-check.md)).
