# Content inventory: every persistent sentence in the D1.3a workspace

Part of the [visual reassessment](README.md), section 5. Owner instruction, section 6: classify every persistent explanatory sentence as Essential, Contextual, Technical or Redundant.

**How the list was made.** The capture script drove the corrected experimental build through the states in [screens/](screens/) and read every visible paragraph, list item, hint, note, label and status outside the canvas with six words or more, then removed duplicates and texts that only concatenate others. 100 texts remain. 12 are labels, headings or list rows rather than sentences, and are marked **Label**; the other 88 are classified.

**The four classes.**
- **Essential**: needed to act correctly or to know the truth of a state. Stays visible where it is, often shorter.
- **Contextual**: right at one moment (a dialog, a refusal, an empty state, a field in use). Shown at that moment only.
- **Technical**: implementation detail (ids, gates, versions, commands). Behind the existing "Technical details" disclosure.
- **Redundant**: says what another element on the same screen already says. Removed.

| Class | Sentences | Words |
|---|---|---|
| Essential | 49 | 987 |
| Contextual | 15 | 284 |
| Technical | 6 | 211 |
| Redundant | 18 | 323 |
| Label (not classified) | 12 | 101 |

Removing the Redundant sentences and moving the Contextual and Technical ones to their moment takes 818 of the 1805 words of classified prose off the persistent surfaces. No Essential sentence is removed, and nothing that states a limit truthfully (this device only, not approved, not published, nothing runs) is lost: each such statement survives once, in the status or at the decision.

**What the redundancy is made of.** Four patterns account for most of it:
1. **Status said three times.** The check pill, the "Passes the design rules" chip and the inspector's footer ("Checks pass under the shadcn/ui rules. It can be approved; it is not approved yet.") on one screen (rows 34, 53, 93, 99).
2. **Scope said on every view.** "Opened … This project works in your browser" (rows 18, 86) and the four-line "Kept in this browser for this project…" paragraph (rows 24, 88) sit under every Compositions screen, beside a "This device only" chip that already says it.
3. **Instructions in place of controls.** "Make one with New composition, in the Compositions list" (row 25) describes a button on another panel.
4. **Generated filler.** "Notification settings, made in Composer on this device" (rows 29, 87) repeats the name.

## The sentences

| # | Where | Text | Class | What happens to it |
|---|---|---|---|---|
| 0 | Sample | Conversion review Shows the project an estimate will become, and asks for an explicit confirmation before the conversion runs. v1 · Draft | **Essential** | Keep, two lines at most. |
| 1 | Sample | Estimate review Lists the estimates a person can act on, shows one estimate's business details and approval status, and says when it cannot be converted. v1 · Draft | **Essential** | Keep, two lines at most. |
| 2 | Sample | Hotel results Compares the hotels a search found, lets the person choose one, and confirms the reservation. v1 · Approved in the sample v3 · Approved in the sample v4 · Approved in the sample | **Essential** | Keep the summary; one version line, not three badges. |
| 3 | Sample | Hotel search Asks where and when to stay, and for how many guests, and submits the search. v1 · Asks for a private value v2 · Approved in the sample | **Essential** | Keep, two lines at most. |
| 4 | Sample | Project setup Collects what a new project needs from an approved estimate: its name, owner and start date. v1 · Draft | **Essential** | Keep, two lines at most. |
| 5 | Sample | A block is a reusable piece of the Astryx design system. Promoting one makes a new draft composition from it; the block itself does not change. | **Contextual** | Say it in the promote confirmation, which already does. |
| 6 | Sample | Record manager Many records of one kind, scanned as a captioned table with an optional status column and collection actions. Promote to a composition… | **Essential** | Keep, two lines at most. |
| 7 | Sample | Account access Sign in, sign up, or password reset: labeled fields, one submit action, and optional provider and recovery actions. Never carries entered values. Promote to a composition… | **Essential** | Keep, two lines at most. |
| 8 | Sample | Step-by-step guide One guide read in order: what you need, then numbered steps, with optional facts and actions. Recipes, setup, repair, onboarding. Promote to a composition… | **Essential** | Keep, two lines at most. |
| 9 | Sample | The reference surfaces of both design systems, at the A2UI version previewed. | **Contextual** | The heading says it; drop the sentence. |
| 10 | Phone drawer, Populated, Sample | A2UI 0.9.1 (default) 1.0 (experimental) Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for. | **Contextual** | Say it when the version is switched (the announcement already does), not beside the menu. |
| 11 | Agents | A local evaluation, from this device’s approvals: which versions a simulated agent here could use now. It is not an authority’s answer. Nothing is published, and no agent outside this page sees any of it. | **Essential** | One sentence: "Evaluated on this device from its approvals. Nothing is published." |
| 12 | Agents | What a local agent can discover | **Label** | Heading. |
| 13 | Agents | Evaluated now, from this device's approvals, each time it is asked. Not published: no external agent can see any of this. | **Redundant** | Repeats row 11. |
| 14 | Agents | Eligible for local agent evaluation (4) | **Label** | Heading. |
| 15 | Agents | Approved in the sample · not published | **Redundant** | The section already says "not published"; each card says "Approved". |
| 16 | Agents | Only an approved version can be used by agents; this is a draft. | **Essential** | Shorter: "A draft: only approved versions can be used." |
| 17 | Agents | It asks for a private value (member number). Agents can't be offered screens that do. | **Essential** | Keep. |
| 18 | Approve, Build, Empty project, Insert, New composition, New draft, Phone drawer, Populated, Structure + Inspector | Opened “Northwind Benefits Enrollment — Employee Self-Service”. This project works in your browser; connect the local agent to work on real files. | **Redundant** | A toast when the project opens; the local agent belongs on Build. |
| 19 | Build | Describe what you want, in your own words. Composer works out the governed context, builds it from this project’s approved components only, checks it in front of you, and renders it in your design system. | **Contextual** | Build's empty state; out of this assessment's scope. |
| 20 | Build | AI generation is not available here right now. Builds replay surfaces your project already has, so they show how the checks work but do not answer what you type. To generate from your own words, connect a local model through the local agent (Settings). | **Essential** | Keep on Build. |
| 21 | Build | CONTEXT auto — inferred from your goal destructive-action record-collection structured-input preference-settings record-detail overlay-task panel-navigation wayfinding supplementary-detail status-feedback loading-state | **Label** | Chips. |
| 22 | Build | This project runs in your browser — no install. the governed pipeline — gates, rendering, checks — runs entirely in this browser. To build against your own component library, run the local agent (pnpm --filter agent dev) and connect it. | **Technical** | Repeats row 18 with implementation words ("pnpm --filter agent dev"): Technical details on Build. |
| 23 | Empty project, New composition | Compositions you make in “Northwind Benefits Enrollment — Employee Self-Service” are kept in this browser, for this project only. Start one from scratch. | **Essential** | The one empty state, on the canvas: "No compositions yet. Kept in this browser, for this project." with New composition beside it. |
| 24 | Empty project, From a block, New composition, New draft, Phone drawer, Populated, Promoted draft | Kept in this browser for this project. The project’s Export does not include compositions or their approvals. They are checked and drawn with shadcn/ui as packaged: vocabulary changes made in Catalog or Governance do not apply to them. | **Redundant** | Split: "kept in this browser" is the status ("This device"); the Export clause goes to the Export dialog; the vocabulary clause to Catalog and Governance (Contextual). |
| 25 | Empty project, New composition | Make one with New composition, in the Compositions list. | **Redundant** | An instruction to press a button that is not there; put the button there. |
| 26 | New composition | What its first screen is for | **Label** | Field label. |
| 27 | New composition | It decides which design rules check the screen. | **Essential** | Keep (condition 1). |
| 28 | New composition | A panel of settings that take effect the moment they change, with no Save step — notification preferences, workspace defaults, feature toggles. | **Essential** | Keep (condition 1). |
| 29 | From a block, New draft, Phone drawer, Populated, Promoted draft | Notification settings Notification settings, made in Composer on this device. v1 · Draft | **Redundant** | The generated summary repeats the name; show the purpose ("Preference settings"). |
| 30 | New draft | Checks pass: all 1 examples behave as expected under the shadcn/ui design rules. | **Essential** | Checks tab; fix "all 1 examples" to "the example behaves as expected". |
| 31 | Astryx, New draft | Still a draft: passing checks does not approve it for agents. Approving a version is a separate, explicit decision. | **Essential** | Checks tab, once: "Still a draft: passing checks does not approve it." |
| 32 | Astryx, New draft | On this device: these checks at A2UI 0.9.1 are recorded for the first time. Checks are evidence only. | **Technical** | Technical details in the Checks tab. |
| 33 | Astryx, New draft | The example data normally chooses the state. A state an example cannot reach is refused, with the reason. | **Contextual** | Hint on the state control when it is used. |
| 34 | New draft, Structure + Inspector | Checks pass under the shadcn/ui rules. It can be approved; it is not approved yet. | **Redundant** | The status pill and the primary action already say both halves. |
| 35 | Insert | A one-line field, labelled. Drawn by shadcn/ui | **Essential** | Keep the description; shorten the drawn line to "Drawn by shadcn/ui". |
| 36 | Insert | A field for a few lines of text, labelled. Drawn as a wireframe: shadcn/ui has no renderer for it here | **Essential** | Keep; shorten to "Wireframe: no shadcn/ui renderer". |
| 37 | Insert | An option a person ticks, saved with the form. Drawn as a wireframe: shadcn/ui has no renderer for it here | **Essential** | As row 36. |
| 38 | Insert | A setting that takes effect when it is flipped. Drawn as a wireframe: shadcn/ui has no renderer for it here | **Essential** | As row 36. |
| 39 | Insert | One value from a list of options. Drawn by shadcn/ui | **Essential** | As row 35. |
| 40 | Insert | Something a person presses. It sends an action, previewed only. Drawn by shadcn/ui | **Essential** | As row 35. |
| 41 | Insert | A short label, such as “New”. Drawn by shadcn/ui | **Essential** | As row 35. |
| 42 | Insert | A line between groups of content. Drawn as a wireframe: shadcn/ui has no renderer for it here | **Essential** | As row 36. |
| 43 | Insert | A message that stays on the page, with a title. Drawn by shadcn/ui | **Essential** | As row 35. |
| 44 | Insert | A description goes in the card’s header, under its title. | **Contextual** | Shown only when that place is refused; keep. |
| 45 | Insert | A footer goes in the card itself, after its content. | **Contextual** | As row 44. |
| 46 | Insert, Structure + Inspector | Select Select trigger Choose one Select content Daily Weekly Monthly | **Label** | Tree. |
| 47 | Insert, Structure + Inspector | Field Email me a summary Switch | **Label** | Tree. |
| 48 | Insert, Structure + Inspector | Say what this means, and what to do next. | **Label** | Tree. |
| 49 | Insert | Added a footer with a button. The checks need to run again. | **Contextual** | Transient result of an edit; keep. |
| 50 | Insert | This element has nothing to set here. | **Redundant** | Hide an empty section instead of describing it. |
| 51 | Insert, Structure + Inspector | It has no id. Give it one to bind a typed field or an action to it, or to keep track of it while the structure changes. | **Contextual** | Shorter hint under the field: "Optional. Needed to bind a typed field or an action." |
| 52 | Insert, Structure + Inspector | This element shows content only: a person cannot type into it or press it. | **Redundant** | The absence of input and action sections says it. |
| 53 | Insert, Promoted draft | Changed since its last check. Run the checks before it can be approved. | **Redundant** | The status pill ("not checked") and the primary action ("Run checks") say it. |
| 54 | Structure + Inspector | Field label: Email me a summary | **Label** | Element title. |
| 55 | Approve | Approve v1 on this device for A2UI 0.9.1? | **Essential** | Approval dialog: keep. |
| 56 | Approve | v1 becomes final: it can’t change. A further change needs a new draft. | **Essential** | Keep. |
| 57 | Approve | Recorded on this device only, for A2UI 0.9.1. A2UI 1.0 is approved separately. | **Essential** | Keep. |
| 58 | Approve | It stays in this browser, for this project. Nothing is published, and no agent gets anything. | **Essential** | Keep (condition 4). |
| 59 | From a block, Promoted draft | Saved “The auth-form block's example (demo replay)” (ex.chat-1) to this project — it is one of your surfaces now, and context the next 'structured-input' build learns from. | **Technical** | Ids and intent names in a notice: a toast, "Accepted. It is in this project's surfaces." |
| 60 | From a block, Promoted draft | From a block you accepted in Build | **Label** | Heading. |
| 61 | From a block, Promoted draft | Surfaces this project accepted in Build that are exactly a shadcn/ui block’s output. Promoting one makes a draft that opens with what you accepted; the surface and the block do not change. | **Redundant** | The promote confirmation says what promoting does. |
| 62 | From a block, Promoted draft | The auth-form block's example (demo replay) Made with the Account access block, v1. Promote to a composition… | **Essential** | Keep. |
| 63 | From a block | A new draft, “Account access” v1, with what you accepted in Build as its first example. Nothing is approved or published. | **Essential** | Keep (condition 3). |
| 64 | From a block | 4 things to resolve before it can be approved. | **Essential** | Keep (condition 3). |
| 65 | From a block | Not carried: 4 checks between fields | **Essential** | Keep (condition 3). |
| 66 | Promoted draft | Account access Sign in, sign up, or password reset: labeled fields, one submit action, and optional provider and recovery actions. Never carries entered values. v1 · Draft | **Essential** | Keep, two lines at most. |
| 67 | Promoted draft | Not shown: a button sends an action that is not declared | **Essential** | Keep. |
| 68 | Promoted draft | The “auth submit” button sends an action that the “Structured input” state does not declare, so what it sends could not be trusted. | **Essential** | Keep. |
| 69 | Promoted draft | What you can do: select the button and declare what it sends, or remove it. Then run the checks. | **Essential** | Keep. |
| 70 | Promoted draft | Promoted on this device from the shadcn/ui block “Account access” (auth-form v1). The block is unchanged. It came from the surface you accepted in Build as ex.chat-1; its first example is what you accepted. | **Technical** | Keep the first sentence; the surface id (ex.chat-1) goes to Technical details. |
| 71 | Promoted draft | 4 things to resolve before this draft can be approved. | **Essential** | Keep once; rows 85 and the primary action's count repeat it. |
| 72 | Promoted draft | ! Auth submit (to resolve) Not mapped. Its button “auth-submit” is always shown, so its action can be declared. Map to its button Select it | **Essential** | Keep. |
| 73 | Promoted draft | ! Auth forgot (to resolve) Its button is shown only when “recovery” is set, so a screen without the button would still carry the action. Remove that part, or replace it with a button that is always shown. Remove that part Select it | **Essential** | Keep. |
| 74 | Promoted draft | ! Buttons for each item in “providers” (to resolve) Auth provider google, Auth provider github, Auth provider microsoft, Auth provider apple: their ids are computed from data, so they cannot be mapped. Remove them, or add buttons of your own. Remove them | **Essential** | Keep. |
| 75 | Promoted draft | ! 4 checks between fields (to resolve) The block checks that when mode is sign-in, fields includes password; when mode is sign-up, fields includes password; when mode is reset, fields includes email; when mode is reset, fields does not include password. A composition cannot carry these checks, and this one still shows those fields, so data that breaks them would be shown. Remove what reads them. | **Essential** | Keep. |
| 76 | Promoted draft | One or two sentences: what the screen is for. | **Contextual** | Placeholder in the Summary field. |
| 77 | Promoted draft | This composition declares no parameters: everything it shows comes from its data. | **Technical** | Technical details; parameters are not a designer concept yet. |
| 78 | Promoted draft | To change, add, move or remove an element, or what a person types into it or what pressing it sends, select it on the canvas (Select) or in Structure. | **Contextual** | The Element tab's empty state, when nothing is selected; not persistent. |
| 79 | Promoted draft | 1 Structured input always, when no earlier state is chosen · Structured input | **Label** | State list row. |
| 80 | Promoted draft | How designers see this state, up to 60 characters. The name stays its identity. | **Contextual** | Hint on focus. |
| 81 | Promoted draft | Always, when no earlier state is chosen | **Label** | Guard option. |
| 82 | Promoted draft | When the data meets all of these | **Label** | Guard option. |
| 83 | Promoted draft | Shown always, when no earlier state is chosen. | **Essential** | Keep (what the guard means). |
| 84 | Promoted draft | Nothing sends an action yet. Add a button or a confirmation dialog in Structure. | **Contextual** | Empty state of the actions section; keep there. |
| 85 | Promoted draft | Not ready to approve: 4 things from the block to resolve. Review them | **Redundant** | Repeats row 71. |
| 86 | Astryx | Opened “Leave”. This project works in your browser; connect the local agent to work on real files. | **Redundant** | As row 18. |
| 87 | Astryx | Newsletter sign-up Newsletter sign-up, made in Composer on this device. v1 · Draft | **Redundant** | As row 29. |
| 88 | Astryx | Kept in this browser for this project. The project’s Export does not include compositions or their approvals. They are checked and drawn with Astryx as packaged: vocabulary changes made in Catalog or Governance do not apply to them. | **Redundant** | As row 24. |
| 89 | Astryx | Not shown: it breaks a design rule | **Essential** | Keep. |
| 90 | Astryx | "TextInput collects short-form text like names, emails, or search queries"; Button "triggers an action when clicked. Use it for form submissions, confirmations, navigation, or any interaction that needs a clear call to action". An ask without a field is not a form, and a form that cannot be submitted does not ship: a data-collection surface carries at least one input and an explicit action. No layout, field count, or form shape is mandated. — Astryx TextInput and Button docs, v0.1.4 | **Technical** | Lead with the rule in plain words ("A data-collection screen needs at least one input and an action"); the quoted catalog text goes to Technical details. |
| 91 | Astryx | What you can do: add what the rule asks for in Structure, or change this example’s data so the rule holds, or expect the rule to refuse it. | **Essential** | Keep. |
| 92 | Astryx | Checks fail under the Astryx design rules: Example does not behave as expected. Nothing runs from this version under these rules. | **Essential** | Checks tab; keep. |
| 93 | Astryx | Checks fail: 1 example does not behave as expected. Fix it in Structure or Examples, then run the checks again. | **Redundant** | The refusal's "What you can do" says it. |
| 94 | Astryx | Its id is how typed fields and actions refer to it. Renaming updates every state and every declaration that uses it, in one step. | **Contextual** | Show when renaming. |
| 95 | Astryx | No values: only the action itself. | **Essential** | Keep. |
| 96 | Astryx | For actions that commit something, such as a payment or a booking. | **Contextual** | Hint under the checkbox; keep. |
| 97 | Astryx | Pressing it in the Library only shows what it would send. Nothing runs. | **Essential** | Keep once, merged with row 98. |
| 98 | Astryx | Turn off Select and press it on the canvas: Composer shows exactly what it would send. | **Redundant** | Merge into row 97: "Press it on the canvas, with Select off, to see what it would send. Nothing runs." |
| 99 | Astryx | Checks pass under the Astryx rules. It can be approved; it is not approved yet. | **Redundant** | As row 34. |
