# H3: the page says what is saved, what is sent, and to whom

You are correcting the redesigned Composer's privacy and provider words in `aestheticfunction/dspack-studio`. The same artifact will serve two sites: public Composer with hosted AI off, and the restricted pilot with hosted AI on. **Every sentence must be true on both, or appear only where it is true.** Start from `main` at `725d84a606bd08a657dd2c7d0f3ab19ab6ade3f4`, on a branch of your own.

**Authorized:** implementation, local verification, one draft pull request, one CI run on the exact candidate. **Not authorized:** a merge, a deployment, a credential change, a change at Cloudflare, hosted AI, a paid call, participants, the public promotion.

## Read first

The assessment is done. Do not repeat it.

- `docs/repositioning/d1-publication/functional/PRE-ACTIVATION-ASSESSMENT.md`, section 4: what is wrong, what is sent, the proposed words.
- `docs/repositioning/d1-publication/functional/A6-DECISIONS.md`, section 57, **P-6**. It accepts the direction and asks for refinement: a project kept in the browser is one thing, a prompt or answer kept by a hosted service another. **The words must not imply that Composer stores no authored content.** Settings are verified before anything is claimed.
- `apps/composer/app/hosted-access.ts`: how the page knows it is on the pilot.

## What is verified

| Fact | How |
|---|---|
| Hosted AI is sent the request, the design system's rules and components and, for a change, the screen and the request that made it | Assessment, section 4 |
| The pilot's Worker, ledger and gateway keep none of that text | O1 and O2. Gateway: `collect_logs` false, read 31 December |
| The gateway asks the provider to keep nothing | Its `zdr` setting is true, read 31 December. **Whether the provider complies cannot be checked** |
| Cloudflare keeps the time, model, size and cost of each paid call | Assessment, section 4 |
| The pilot's ledger keeps, under a code, when a session was open and what it cost. After H4, also how many requests it made and how many were refused | `worker/pilot/ledger.mjs`; H4's prompt |
| The pilot's sign-in (Cloudflare Access) keeps the person's address and sign-ins | Assessment, section 4 |
| Cloudflare Web Analytics is on for the whole zone with no exclusion, and the public page carries its tag | Read 31 December. For the pilot this is inferred: the owner looks at the signed-in page before acceptance |

## Scope

Paths are under `apps/composer/`. Line numbers are at `725d84a6`.

| Where | Now | Must |
|---|---|---|
| Start page, `experimental/shell/projects-home.tsx:380` | "Everything stays in this browser. No account, nothing to install." | Be true on both sites. **"Your projects are saved in this browser. Nothing to install."** |
| **New screen, `experimental/shell/journeys/new-dialog.tsx:150`** | The line sits inside "Options", which is closed | **Be visible without opening anything, before the first press,** when the model in use sends words anywhere |
| **New journey, the same file, from line 288** | No such line, though "Outline the journey" already sends the words to the model | The same |
| Settings, hosted, `app/views/settings-view.tsx:146` | "No API key ever enters your browser… Immediate — nothing to set up." | Say what is sent, and to whom |
| Settings, local, the same file, from line 163, and the key's placeholder at line 250 | "it holds the endpoint and any key… the browser never stores a secret" | Be exact: the key is typed into the page, held in its memory, passed to the agent and not saved |
| Ollama and OpenAI-compatible, `providerCopy`, `app/views/build-view.tsx:70` | "nothing leaves your machine"; "never in the browser" | Be true for an address on another computer, and true about the key |
| Page visits | Nothing | One sentence in Settings, on both sites |

**Starting words**, refined from the accepted ones. You may improve them; the facts may not change.

| | |
|---|---|
| Hosted AI | {Model} drafts the screen on its provider's servers. Your request, your design system's rules and, when you change a screen, that screen and the request that made it are sent to it. The checks run in this browser. |
| The pilot only, under it | This pilot's servers don't keep what you write or what comes back. What you keep is saved in your project, in this browser. Cloudflare keeps the time, model, size and cost of each request, and your sign-in. We ask the provider not to keep your text, but we can't check that. |
| Ollama | Goes through the local agent to the address in Settings. If that address is this computer, nothing leaves it. |
| OpenAI-compatible | Goes through the local agent to the address in Settings. The key you enter is passed to the agent and not saved in this browser. |
| Page visits | Cloudflare measures visits to this site. |

Before you add anything to the last one, such as what is not measured, load the public page in a browser and read what the tag actually sends. Claim only that.

**Do not write:** private, secure, never, anonymous, deleted, or any promise about someone else's conduct.

**How the page tells the sites apart.** The pilot-only line shows only when `/api/models` speaks for the caller (`useHostedAccess()` is not null), also when that person has no open session. Do not test the hostname.

**Not in scope:** the public site's present interface; `worker/`; a privacy policy page; consent dialogs; a change to analytics; README or marketing text. If you find another untrue sentence in the redesigned interface, correct it if it is about what is saved, sent or measured. Otherwise report it.

## Constraints that will bite

1. **The public site's present artifact does not change.** `settings-view.tsx` and `build-view.tsx` are shared with it. Follow what they already do: a branch on the literal `process.env.NEXT_PUBLIC_COMPOSER_EXPERIMENTAL === "1"`. `composer-build.spec.ts:91` checks a line of it, and must still pass untouched.
2. Keep the words in one place in the code, so that Build and Settings cannot drift apart.
3. The visible line must not push the main button out of view at 390 px, and must reach a screen reader before the button does.
4. Use `hostedLabel()` for the model's name. The model is still to be chosen.

## Fail first

Extend `e2e/composer-a7-hosted.spec.ts` (it already imitates the pilot's Worker), and add unit tests for the words. Keep the failing output from unchanged `main`.

1. Hosted, with a session: what is sent is visible in New screen **and** New journey with "Options" closed, and in Settings.
2. The pilot-only line: present with a session and without one; **absent** when `/api/models` has no `hosted` part, as on the public site.
3. Public, with no model: the start page and Settings are true, and nothing about hosted AI's storage is said.
4. Ollama with an address on this computer, and with one elsewhere. The OpenAI-compatible key.
5. The replaced sentences appear nowhere in the built redesigned artifact. **Scan the build, not the source.**
6. Accessibility checks on the changed dialog and Settings; 390 px.

**Controls:** the scripted mode's words are as before; the old artifact still holds its own words. **Negative control:** show the pilot-only line unconditionally, and test 2 must fail.

## Accept when

1. All of that holds, and the default build before and after has the same code and strings. Differences are limited to generated ids and file names, shown by a comparison you keep.
2. Your record has a table with one row for each fact above: where the page says it, or why it does not.
3. **A designer who has not seen the pilot can say, from the page alone, what is sent, where to, what is saved and what is measured.** This is a person's check. Prepare it: four questions and screenshots of the four places, at desktop width and 390 px, for both sites. Do not claim it.
4. The owner has looked at the signed-in pilot's page source for `cloudflareinsights`. If it is absent, the sentence on page visits is decided again.

## Working beside others

SW-1 and H4 are being implemented at the same time. In `projects-home.tsx` change line 380 only. Do not edit `playwright.composer-experimental.config.ts`, `state.tsx` or `worker/pilot/`; H4 owns the pilot's refusal sentences.

Do not edit `A6-DECISIONS.md` or `ROADMAP.md`. Write one record, `docs/repositioning/d1-publication/functional/DISCLOSURES.md`, with your evidence beside it.

If you can read gstack, pstack and tstack, read them as text and run nothing of theirs: pstack `principle-prove-it-works` and `principle-test-behavior-not-implementation`; gstack `review/gate-integrity`; tstack `full-stop`.

## Deliver, then stop

One draft pull request with the record, screenshots, what failed first and the artifact comparison. If CI fails, keep its evidence and stop: no rerun and no correction without authorization. If it passes, stop for independent review and the designer's reading.
