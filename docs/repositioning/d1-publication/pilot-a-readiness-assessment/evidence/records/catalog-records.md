CATALOG AND TYPED-INPUT RECONCILIATION (read-only; HEAD 0e343c52)

Method: static reading of docs, code, emitted catalog JSON and test sources. No test suite, build or browser was run. "Tests assert X" means the test source says so, not that I saw it pass. Nothing here comes from stored memory.

Path shorthand:
- DOC = /home/user/dspack-studio/docs/repositioning/d1-publication
- WS = /home/user/dspack-studio/apps/composer/experimental/workspace
- EXP = /home/user/dspack-studio/apps/composer/experimental
- CORE = /home/user/dspack-studio/packages/composer-core/src/compositions
- PKG = /home/user/dspack-studio/packages

## Headline findings

1. **No C1–C6 item is recorded as a Pilot A prerequisite.** ROADMAP.md:91-92 says "Pilot A does not depend on the whole catalog, portability or live-agent programmes".
   - The typed-input *assessment* (not its implementation) is recorded as needed before Pilot A readiness: ROADMAP.md:730, A5.md:803-804.
2. **Only one node type can collect typed input: `text-input`, which is Astryx's** (CORE/load.ts:172). Its kinds are text, date and integer (CORE/schema.ts:71). shadcn/ui's text field is `input`, so shadcn/ui collects no typed value, at A2UI 0.9.1 or 1.0.
3. **Astryx has only one input control, TextField.** It has no checkbox, switch, select, radio or textarea. shadcn/ui draws all of those natively in the experimental build, but read-only ("shown").
4. **The product's words about the shadcn/ui text field contradict each other** (section 2.6). This is the one live disclosure gap I found, and I did not find it recorded as a finding.

---

# PART 1. RECORDS

## 1.1 C1–C6 (DOC/functional/ROADMAP.md, section 3, table at 239-244)

| # | Definition (line) | Depends on | Production |
|---|---|---|---|
| C1 | "C5c. Collected values: booleans, choices and long text; the runtime version raised…; the shadcn/ui overlay profile" (239) | A2's emitter release; the owner's architectural decision | No |
| C2 | "shadcn/ui's native controls in the default build" (240) | C1; A8's screen-reader results | Yes |
| C3 | "Astryx tranche 1, forms and feedback (10 components)" (241) | C1 | No |
| C4 | "DSPack portability" (242) | C1; A6; A1 | Experimental first |
| C5 | "shadcn/ui group B, then Astryx tranche 2, then shadcn/ui group C"; native Tabs (243) | C2 and C3 | Experimental first |
| C6 | "Importing a design-system repository" (244) | C4; a renderer strategy | No |

- Order: C1, then C2 and C3 in either order, then C4, C5, C6. "Pilot A's evidence may reorder C3 to C6" (257-258).
- C1/C5c status: "Design note…; planning only, on #176, awaiting architectural acceptance" (111).
- R-7: "C5c is not a Pilot A prerequisite" (78).
- Diagram: A2→C1, and A9 -.-> C3 (dotted, i.e. order only). Nothing runs from C to A9 (305-319).
- **Naming collision:** DOC/d13a/CATALOG.md:191-196 has its own decision ids C1, C1b, C2–C5. CATALOG's C5 is input collection; ROADMAP's C5 is catalog groups. A4 also uses "C1" for a duplicate-dispatcher regression (A3.md:714).

## 1.2 What "typed input" means

- It is a person's typing sent back by an action, kept apart from a data field, which an agent fills. A3.md:721-722: "a data field is what an agent fills; a typed input is what a person's typing sends back."
- CATALOG.md:46-49: typed input binds only to `text-input`; kinds are `text`, `date`, `integer`. "A control drawn natively whose value nobody reads is decoration that looks like input."

## 1.3 Native shadcn/ui typed-input limitation

- **Decision A3-I = I1** (ROADMAP.md:581; A3.md:83-102; v5/CONVERSION.md:178). A shadcn/ui text field is carried as is, with no typed input declared, and listed as not sent.
- **Rejected options** (A3.md:101-102): I2, admit `input` now (needs a shared acceptance change plus a runtime and toolchain transition); I3, refuse such screens.
- **The loader rule is the only refusal.** A3.md:90-93: with the node rule alone set aside, the governed pipeline accepts a shadcn/ui `input` at both A2UI versions. That is the records' measurement; I did not repeat it.
- **What the decision must settle** (A3.md:419; CONVERSION.md:191-195): the loader acceptance rule; password safeguards (`authority/safety.ts` reads `text-input` only); values kept across re-render (D1.3a O5, d13a/DESIGN-REVIEW.md:43); runtime version and toolchain; prepared-gates locks and approval transitions.
- **The records already note their own discrepancy.** v4/C5.md:90 says the shadcn/ui Text field is collected "When bound" and "Conforms". CATALOG.md:185 says its value "can be bound and sent". A3.md:420 and CONVERSION.md:181-184 say the merged loader does not admit it and leave the old records unedited.

Adjacent limitation: shadcn/ui table cells, head and caption cannot be bound to data (A4.md:492, 496-497, 1115; ROADMAP.md:730).

## 1.4 "The typed-input assessment" and "the catalog assessment"

**Typed-input assessment: has a defined scope.**
- Origin: A3 (commit 83d06795, 2026-12-13). ROADMAP.md:593 and A3.md:419: "To be revisited before Pilot A, preferably after A4 and before A5's evaluation scenarios are final".
- Question, per CONVERSION.md:197-198: to be revisited "when it is known whether the designer-to-agent demonstration needs a shadcn/ui form that collects text".
- Owner decision at A5 (ROADMAP.md:730): "not in A5; kept as a separate, high-priority architectural assessment before Pilot A readiness, covering the loader, sensitive and password inputs, rendering, runtime identity, toolchain changes, locks and approval transitions… Neither capability is a prerequisite of A5."
- A5.md:803-804: "the typed-input assessment is a high-priority prerequisite before Pilot A readiness."
- The exact phrase "typed-input assessment" first enters `functional/` in commit e9009412 (L-2, 2026-12-19). It has been carried unexecuted since (e.g. ROADMAP.md:1056, 1169; INTERACTION-READINESS.md:1500, 1556).

**Catalog assessment: no recorded scope or question found.**
- First appears in commit 626a9eaa (Recovery UX, 2026-12-20): RECOVERY-UX.md:16, A6-DECISIONS.md:662, ROADMAP.md:1104. Only ever listed as "separately authorized" or "carried".
- Latest form: "A bounded reliability and catalog readiness assessment, which requires its own authorization" (ROADMAP.md:1429; A6-DECISIONS.md:1203; CONFIRMATION-SAFETY.md:345).

## 1.5 Conversion refusals and authoring-needed paths (A3)

**Refused, nothing made** (A3.md:216-222; CONVERSION.md:76-82): shared ids (D1); radio group; does not pass the rules now; built from a block; undrawn action-bearing part. Wording is in 2.3.

**Made, authoring needed.** For the packaged examples, the cause in every case is action-sending parts with no id (A3.md:199-203).

**Outcomes, recorded as identical at 0.9.1 and 1.0** (A3.md:185-192). They match the expected matrix in WS/conversion.test.ts:123-148:

| | Astryx (6) | shadcn/ui (14) |
|---|---|---|
| Made, checks pass | 5: book-consultation, recipe-creator, support-ticket-triage, signup-basic, plan-comparison | 2: support-ticket-queue, orders-table-loading |
| Made, authoring needed | 1: delete-project-confirmation | 6: delete-account-confirmation, delete-project-confirmation, order-detail-summary, invite-teammates-dialog, customer-context-sheet, import-run-status |
| Refused, radio group | 0 | 2: expense-report-form, notification-preferences |
| Refused, rules | 0 | 3: workspace-members-directory, docs-article-trail, usage-help-affordances |
| Refused, shared ids | 0 | 1: project-workspace-panels |

- A3.md:208: "This is not complete shadcn/ui form support." The two radio-group refusals are shadcn/ui's packaged structured-input and preference-settings examples.
- A3.md:386-387: "today the drafts that pass at once and collect typed text are Astryx's."
- Known gap: A3's refusal dialog shows no reason for a screen whose intent the design system does not know (A4.md:503-504, 1118).

## 1.6 Wireframe and unsupported-interaction disclosure

- v4/C5.md:47-66, the contract: the workspace says where a wireframe is used; a value-entry control is operable **only if its value is collected**; its insert entry says "… is not sent".
- c5/C5-RECORD.md:28-37: C5a/C5b draw Switch, Checkbox, Textarea, Separator, Label and RadioGroup natively, experimental only, shown and not operable.
- CATALOG.md:90-97: "native appearance must not imply input."
- v6/V6c-COVERAGE.md:66-86: shadcn/ui 34 declared, 22 drawn, 8 wireframe, 4 gaps, 1 of 25 "collects a value". Astryx 12 declared, 11 drawn, 0 wireframe, 1 gap, 1 of 11 collects.
- CONVERSION.md:94 and A3.md:238: wireframed parts are listed in the conversion report.

## 1.7 Other records

- PROJECT-AGENTS.md:132: "Input values beyond text: no… it collects no values". Line 133: P1 inherits C5c's radio-group refusal.
- A5.md:117-121, 323: the shadcn/ui agent journey (J2) is display only, with one action that sends no typed value.
- pilot-a/SAVE-AND-RESTORE.md: no typed-input decision found.
- ROADMAP.md:246-251: DSPack gives a compound's sub-components no design properties of their own. Recorded for C5 and C6 only.

---

# PART 2. CODE

## 2.1 Component catalogs

- Contracts: PKG/contracts/astryx.dspack.json, shadcn-v3.dspack.json. Emitted catalogs: PKG/contracts/out/.
- apps/composer/{astryx,shadcn-v3}-project are the project copies. Both contracts are byte-identical to PKG/contracts.
- PKG/composer-core/src/tasks/catalog.ts is the agent-facing *composition* description, not a component catalog. apps/composer/app/catalog-export.ts only downloads the emitted catalog.
- Also emitted: an older 8-name `catalog.shadcn.*`. The project uses v3.

**Names are identical at 0.9.1 and 1.0 for both systems** (key lists compared).

**Astryx, 12, all native** (PKG/astryx-renderers/src/registry.tsx:23-36): AlertDialog, Badge, Button, Card, Column, Dialog, List, MetadataList, SelectableCard, Table, Text, TextField. The contract also has dropdown-menu, which is not emitted.

**shadcn/ui v3, 27:**
- Native in both builds (11), PKG/shadcn-renderers/src/registry.tsx:29-46: Text, Button, Card, TextField, Badge, Table, AlertDialog, Column, Dialog, Select, Alert.
- Native in the experimental build only (8): Label, Separator, Textarea, Checkbox, Switch, RadioGroup (PKG/shadcn-form-renderers/src/index.ts:22-31); Spinner, Skeleton (PKG/shadcn-renderers/src/native-loading.ts). Activated at WS/registries.ts:30-33.
- **Wireframe in the experimental build (8):** DropdownMenu, Popover, Sheet, Avatar, AspectRatio, Tabs, Progress, Sonner. Pinned for both versions by WS/registries.test.ts:15-21.
- Default build: 16 wireframe (those 8 plus the 8 experimental-only names).
- Declared but not representable (gaps): tooltip, accordion, breadcrumb, pagination (V6c-COVERAGE.md:108-121).

**Insert lists are much narrower than the catalogs** (WS/template-editing.ts):
- Astryx, 279-288: Text, Badge, Button, Text field, Card, Selectable card, Dialog, Confirmation dialog. No List, Table or MetadataList.
- shadcn/ui, 294-306 and 324: Description, Text field, Long text field, Checkbox, Switch, Select, Button, Badge, Separator, Alert, Footer with a button, Option. No RadioGroup, Dialog, AlertDialog or Table.
- So a blank composition cannot complete these purposes: Astryx record-collection (needs table) and transactional-review (needs list); shadcn/ui destructive-action (needs alert-dialog) and record-collection (needs table). Computed from the contracts' component-choice rules. The UI says so ("…can't be added here yet", WS/new-composition.ts:54-66). These purposes can still be reached by converting a screen.

## 2.2 Input components

| Input | Astryx | shadcn/ui v3 |
|---|---|---|
| Single-line text | TextField. catalog.v0_9_1.json:179, v1_0:175. Contract `text-input`, astryx.dspack.json:210; types text, password, email. **Collectable** | TextField. catalog.shadcn-v3.v0_9_1.json:268, v1_0:291. Contract `input`, shadcn-v3.dspack.json:794. Native, editable on the canvas, **not collectable** |
| Number | No control. A typed-input *kind*, "Whole number", on the text field | No control. The catalog has a `number` variant, but the renderer draws only password or text (shadcn-renderers/src/components/TextFieldRender.tsx:36) |
| Date | No control. A *kind*, "Date (YYYY-MM-DD)", on the text field | None |
| Boolean | None | Checkbox :971 / :891, Switch :1039 / :950. Shown |
| Choice | None as an input. SelectableCard shows data-delivered selection | Select :1209 / :1102, RadioGroup :1140 / :1042. Shown; RadioGroup not insertable |
| Longer text | None | Textarea :864 / :793. Shown, `readOnly` |

(shadcn/ui pairs are 0.9.1 / 1.0 lines in the two catalog files.)

**Typed-input authoring, Astryx only:**
- Kind labels: WS/interaction.ts:31. Role test on `text-input`: :43. Form (name, kind, required, lengths, range, private): WS/element-inspector.tsx:397-461.
- Declaring in the editor gives kind text, max 80 (interaction.ts:215). Converting gives max 120 (CORE/conversion.ts:28).
- Maximum length 500 (interaction.ts:195), so longer text is possible only as a single-line field.
- Date and whole number are validated text, with no picker (CORE/acceptance.ts:46-64).
- "A starting value is not supported" (element-inspector.tsx:454).
- Password safeguards read `text-input` only: PKG/composer-core/src/authority/safety.ts:50; apps/authority/src/execution.ts:301.

## 2.3 Conversion code

Core CORE/conversion.ts; workspace WS/conversion.ts and WS/convert-run.ts; dialog EXP/shell/journeys/convert.tsx.

**Refusal kinds** (type at :71-80, evaluated in order at :365-390, words at :658-686):

| Kind | Message | Offer |
|---|---|---|
| `block` (returned alone) | "This screen was built from the block “…”. The block already has data fields and examples…" | "Use “From a block”, which keeps them." |
| `rules` | "It uses …, which ‹system› can't draw here…" or "This screen does not pass ‹system›'s rules now." | none |
| `radio-group` | "This screen holds a radio group. A composition cannot hold a choice between options yet, so it cannot say what choosing one sends." | "Replace it in Build, or wait until compositions can hold a choice between options." |
| `shared-ids` | Names the ids; for Tabs, "‹system›'s Tabs give each tab and its panel the same id by design…" | none |
| `undrawn` | "This screen's … is not drawn yet, so its actions cannot be declared." | none |

A sixth outcome, `unloadable`, is a safety net (WS/conversion.ts:145, 169).

**Needs-authoring lines** (no codes; report fields at :82-112, words at :591-651):
- fixed text, no data field (:515)
- rows drawn one by one, or rows inside a value (:559-573)
- button, confirmation or other sender without an id (:607-613)
- text field without an id (:621-622)
- same action sent twice (:623)
- an id that sends nothing (:624)
- 120-character limit set by the conversion (:626)
- typed field no action sends (:635)
- checks cannot pass (:469)

**Not-sent controls** (:181-188, sentence at :601). The shadcn/ui text field adds: "A text field from this design system cannot take typed input in a composition yet."

Dialog headings (convert.tsx:161-190): What carries over; Drawn, but not sent; Left for you to author; Drawn as a wireframe; Checks and approval; When agents use it.

## 2.4 Data-field authoring

- Kinds: text, number (integer only), true or false, list of items; list item fields are text or number (CORE/data-fields.ts:31-43, 64-82; labels WS/data-fields.ts:29).
- Defaults: length 80, 0 to 1,000,000, 20 items (data-fields.ts:34).
- **Not authorable:** date, enum/choice, nested object. An existing draft that holds one is still shown and its example is editable (WS/data-fields.ts:36-39; WS/data-form.tsx:46-60).
- Boolean: "Text cannot show it; an action can send it." (WS/data-fields-panel.tsx:32).
- **Data-field kinds do not map to input components.** They bind to text content through "What it shows". Typed inputs are a separate declaration.
- Works for both design systems; A4 tests cover both.

## 2.5 Where wireframe and non-operable status is disclosed

**Experimental build:**
- Insert list: "Drawn by …", "Drawn as a wireframe: … has no renderer for it here", "Partly a wireframe: …" (WS/library.tsx:2042-2049). Projects only; returns null in the Sample.
- Compositions gallery tag (WS/gallery.ts:88-91; WS/gallery-view.tsx:168).
- Build screens: "Partly a wireframe: the dashed boxes stand for components … has no drawing for here." (EXP/shell/journeys/canvas.tsx:85-89).
- Journeys: "… is drawn as a wireframe here, so it can't be pressed" (EXP/shell/journeys/model.ts:347-352).
- Conversion dialog and draft Inspector: "It is not yet what an agent's renderer will show." (CORE/conversion.ts:638; WS/conversion-panel.tsx:44-46).
- Design system: Wireframe and Gap states, filters and notes (EXP/design-system/destination.tsx:39, 193, 260-263, 283, 297).
- Shown controls: "Shown as designed. “…” doesn't change here: … is not sent by any action." (WS/shown-note.tsx:27, 34).
- Actions: "Preview only, not run." (WS/library.tsx:2806-2812).

**Default build:** Preview caption "N of M components render as wireframe (no native … visual yet)" (apps/composer/app/views/preview-view.tsx:509-520).

## 2.6 The shadcn/ui text field: contradictory statements

The canvas lets a person type into it (unbound local state, TextFieldRender.tsx:24, 42) and it sends no shown-press note. Around it, the product says:
1. Insert hint: "A one-line field, labelled." (WS/template-editing.ts:296). It is the only shadcn/ui value-entry entry without "… is not sent". The test for those hints omits it (WS/template-editing.test.ts:155-166).
2. Element Inspector: `roleOf` classes `input` as content (WS/interaction.ts:43-56), so the heading reads "Content only: a person can't type into it or press it" (WS/element-inspector.tsx:143-147). The canvas contradicts this.
3. Data fields panel: typed input "is set on a text field, under “What a person types”" (WS/data-fields-panel.tsx:134). That group renders only for role `input` (element-inspector.tsx:205), so it never appears in a shadcn/ui project.
4. Design system page: `behaviourOf` returns "Collects a value: what is entered is bound to the screen's data." for any TextField (EXP/design-system/model.ts:390). V6c-COVERAGE.md:103 records it as "Collects".
5. Only the conversion report and a converted draft's Inspector say it correctly. A blank shadcn/ui composition gets none of that.

Points 2 to 4 are read from code, not observed in a browser. By v4/C5.md:50-52 (operable only if collected), the field does not conform.

## 2.7 Tests

**Typed input**
- CORE/load.test.ts:97 "refuses an input inside a repeat, and an input on a node that is not a text field"
- WS/interaction.test.ts:62, 82, 102, 128 (roles, rename, declare/constrain, private)
- WS/template-editing.test.ts:91 "a button comes with its action, and a text field with its typed input…"
- WS/conversion.test.ts:170 (Astryx), :177 (shadcn/ui delete-project), :189 "every control the emission draws is either declared or said"
- CORE/conversion.test.ts:136-175; :243-278 "A3-I = I1…"
- WS/conversion-corrections.test.ts:272-353, incl. :353 on the shadcn/ui field
- e2e/composer-interaction.spec.ts:160; e2e/composer-a3-corrections.spec.ts:126
- e2e/composer-a5-agents.spec.ts:325 (J1 Astryx), :483 (J2 shadcn/ui), :676 (J7 private field)

**Refusals**
- CORE/conversion.test.ts:291-354 (each kind, plus "says every reason at once") and :548-577
- WS/conversion.test.ts:122-168 (matrix, both versions), :205-251
- e2e/composer-a3-conversion.spec.ts:222, 265, 309, 394; e2e/composer-a3-corrections.spec.ts:251, 299

**Data fields:** CORE/data-fields.test.ts; WS/data-fields.test.ts; e2e/composer-a4-data-fields.spec.ts (A1, A2, B, C1, C2, D, E, F).

**Drawing and disclosure:** WS/registries.test.ts; WS/honest-wireframe.test.tsx; WS/new-composition.test.ts:117, 144, 189, 245; PKG/shadcn-form-renderers/src/*.test.*; e2e/composer-c5.spec.ts:146, 181, 252; e2e/composer-v6c.spec.ts:102-163; e2e/composer-v4.spec.ts:451.

---

# DISCREPANCIES BETWEEN RECORDS AND CODE

1. **shadcn/ui text field "can be bound and sent"** (CATALOG.md:185; v4/C5.md:90) vs load.ts:172. Already acknowledged in A3.md:420.
2. **The section 2.6 contradictions.** I found no record listing them as findings.
3. **CATALOG.md:27-28 counts are stale for the experimental build**: "13 of 27" native, 14 wireframe. Now 19 native, 8 wireframe. CATALOG.md:78-87 notes the change but leaves the table; :185 still calls four controls wireframes.
4. **v4/C5.md:110-111 says Build's results keep the application's registry in either build.** Build's journeys canvas now imports the workspace registry (EXP/shell/journeys/canvas.tsx:22, 137), so experimental Build draws the native form controls.
5. **CONVERSION.md:78, 80 and 82 wording is superseded** ("wait for choice fields (C5c)", "Open this screen"). The code offers neither, by A3 correction S4 (A3.md:224-225).
6. **A3.md:237 "a draft cannot be given data fields yet" is superseded by A4**; current words are at conversion.ts:515.
7. **Stale comment:** shadcn-renderers/src/registry.tsx:6-10 says coverage is "12 of the catalog's 12 names"; the v3 catalog has 27.

# UNABLE TO LOCATE

- **C5C.md**, the C5c design note. It is on PR #176 and not in this checkout, so C1's detail (including "the shadcn/ui overlay profile") could not be checked.
- Any recorded scope, question or acceptance criteria for "the catalog assessment".
- Any recorded result of the typed-input assessment.
- Any e2e or unit test title covering the Inspector or insert-hint wording for a shadcn/ui text field in a blank composition.
- A packaged example that reaches the `undrawn` refusal (A3.md:205 says fixture only).