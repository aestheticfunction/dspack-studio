# H3: the page says what is saved, what is sent, and to whom

1 January 2027. Increment 3 of [PRE-ACTIVATION-ASSESSMENT.md](PRE-ACTIVATION-ASSESSMENT.md), with disposition P-6 of [A6-DECISIONS.md](A6-DECISIONS.md), section 57. **Implemented and verified locally; not independently accepted, not merged, nothing deployed.** Two checks are a person's and are **not done**: the designer's reading, and the owner's look at the signed-in pilot (section 9). Evidence: [disclosures-evidence/](disclosures-evidence/).

## 1. One thing the facts did not hold

**The screens a person keeps are sent to the model, with the requests that made them.** The verified list named the request, the rules and components and, for a change, the screen. Each draft also carries **every example screen of the same purpose**, and a screen that is kept becomes one (`acceptedExampleEntry`; dspack-gen's `compileContext` makes a user turn and an assistant turn of each).

Read from what the page posts: after one screen is kept, the next request for the same purpose carries the first request word for word and the first screen (`e2e/composer-a7-hosted.spec.ts`, "H3, what is sent"). That test passes on `main`: **nothing about what is sent changed here, only what is said.** The starting words would have left it out. It is now said, for hosted and local models.

A journey's outline sends less. A hosted model is sent the goal and the design system's purposes; a local model is not asked for the outline at all.

## 2. What the page says

| Where | Words |
|---|---|
| Start page | Your projects are saved in this browser. Nothing to install. |
| New screen and New journey, with a hosted model; between the box and the button. The same in Settings | *{Model}* drafts on its provider’s servers. It is sent your request, your design system’s rules and components, and example screens for the same purpose, including ones you have kept, with their requests. When you change a screen, it is also sent that screen and the request that made it. The checks run in this browser. |
| **The pilot only:** under the button there; under the words above in Settings | This pilot’s servers don’t keep what you write or what comes back. What you keep is saved in your project, in this browser. Under a code, the pilot keeps your session’s times, counts and costs. Cloudflare keeps the time, model, size and cost of each call to the model, and your email address and sign-ins. We ask the provider not to keep your text, but we can’t check that. |
| Settings, where hosted AI is not offered | Not available here, so nothing is sent to it. |
| New…, with a local or own model | To draft, your request goes through the local agent to the address in Settings, with your design system’s rules and components, and example screens for the same purpose, including ones you have kept, with their requests. When you change a screen, that screen and the request that made it go too. |
| … Ollama adds | If the model there runs on this computer, what you send stays on it. |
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
| Nothing of the pilot's own record | “Under a code, the pilot keeps your session’s times, counts and costs.” | The ledger keeps it. Without it the paragraph reads as if the pilot keeps nothing |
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

- A notice in `state.tsx`: “This model runs on your machine through the local agent, which isn’t running.” Not so for an address elsewhere, or an Ollama cloud model. The file is outside this change.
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
| The ledger keeps, under a code, when a session was open and what it cost | “times, counts and costs”. It also holds each call's model and token counts, which Cloudflare's sentence names, and a salted digest of the address, by which it knows a person again: not named |
| After H4, also how many requests it made and how many were refused | “counts” is true before H4 and after it; **refusals are not named.** H4 (pull request 209, open) adds the two counts for each session, and no text. Whether to name them is to be decided |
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
- A refusal code that the page does not know hides the pilot's paragraph, as it already hides the message (`hosted-access.ts`, `SAID`). The only one today is `invalid-request`, which `/api/models` does not give. H4 at `03b52857` adds none; it changes no file that this changes, and a trial merge was clean.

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
