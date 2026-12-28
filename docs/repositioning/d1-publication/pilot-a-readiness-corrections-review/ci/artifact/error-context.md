# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-v6d.spec.ts >> V6d, criterion 13: Agents in the shell >> 13 and 26: Ask again keeps keyboard focus while it asks, and says so
- Location: e2e/composer-v6d.spec.ts:102:3

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected value: "Checking… (unavailable)"
Received array: ["Ask again"]
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - alert [ref=e2]
  - generic [ref=e3]:
    - link "Skip to content" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - banner [ref=e5]:
      - generic [ref=e6]:
        - button "Aesthetic Function Composer — projects home" [ref=e7] [cursor=pointer]:
          - img [ref=e8]
          - generic [ref=e11]: Composer
        - button "Projects" [ref=e12] [cursor=pointer]
        - generic [ref=e13]: /
        - generic [ref=e15]:
          - generic [ref=e16]: Astryx sample
          - generic [ref=e17]: ·
          - generic [ref=e18]: This device only
      - navigation "Primary" [ref=e19]:
        - group "Workspace" [ref=e21]:
          - button "Compositions" [ref=e22] [cursor=pointer]
          - button "Playground" [ref=e23] [cursor=pointer]
          - button "Agents" [ref=e24] [cursor=pointer]
      - button "Settings" [ref=e27] [cursor=pointer]:
        - generic [ref=e28]: Settings
    - main [ref=e29]:
      - generic [ref=e31]:
        - region "Agents on this device" [ref=e32]:
          - generic [ref=e33]:
            - generic [ref=e34]:
              - heading "Agents on this device" [level=1] [ref=e35]
              - generic [ref=e36]:
                - 'generic "Switching starts new sessions in that version: nothing on screen is carried over" [ref=e37]':
                  - generic [ref=e38]: A2UI
                  - 'combobox "A2UI Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for." [ref=e39]':
                    - option "0.9.1 (default)"
                    - option "1.0 (experimental)" [selected]
                  - generic [ref=e40]: "Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for."
                - button "Ask again" [active] [ref=e41] [cursor=pointer]
            - generic [ref=e42]:
              - paragraph [ref=e43]: Evaluated from this device’s approvals when asked; nothing is published, and no agent outside this page sees it.
              - region "Could use now · 4" [ref=e44]:
                - heading "Could use now · 4" [level=2] [ref=e45]
                - list [ref=e46]:
                  - listitem [ref=e47]:
                    - generic [ref=e48]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Hotels in Lisbon
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic: 3 nights. Compare and choose one.
                                        - generic:
                                          - generic:
                                            - generic:
                                              - list:
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Casa do Rio
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Alfama
                                                                - term: Price per night
                                                                - definition: $142
                                                                - term: Guest rating
                                                                - definition: 8.9 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Casa do Rio
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Hotel Miradouro
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Graça
                                                                - term: Price per night
                                                                - definition: $188
                                                                - term: Guest rating
                                                                - definition: 9.2 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Hotel Miradouro
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Lumen Chiado
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Chiado
                                                                - term: Price per night
                                                                - definition: $231
                                                                - term: Guest rating
                                                                - definition: 9.0 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Lumen Chiado
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: New search
                    - generic [ref=e49]:
                      - heading "Hotel results v1" [level=3] [ref=e50]:
                        - text: Hotel results
                        - generic [ref=e51]: v1
                      - paragraph [ref=e52]: Approved on this device · not published
                      - generic [ref=e53]:
                        - button "Open Hotel results v1" [ref=e54] [cursor=pointer]: Open
                        - button "More for Hotel results v1" [ref=e56] [cursor=pointer]:
                          - img [ref=e57]
                  - listitem [ref=e61]:
                    - generic [ref=e62]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Hotels in Lisbon
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic: 3 nights. Compare and choose one.
                                        - generic:
                                          - generic:
                                            - generic:
                                              - list:
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Casa do Rio
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Alfama
                                                                - term: Price per night
                                                                - definition: $142
                                                                - term: Guest rating
                                                                - definition: 8.9 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Casa do Rio
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Hotel Miradouro
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Graça
                                                                - term: Price per night
                                                                - definition: $188
                                                                - term: Guest rating
                                                                - definition: 9.2 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Hotel Miradouro
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Lumen Chiado
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Chiado
                                                                - term: Price per night
                                                                - definition: $231
                                                                - term: Guest rating
                                                                - definition: 9.0 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Lumen Chiado
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: New search
                    - generic [ref=e63]:
                      - heading "Hotel results v3" [level=3] [ref=e64]:
                        - text: Hotel results
                        - generic [ref=e65]: v3
                      - paragraph [ref=e66]: Approved on this device · not published
                      - generic [ref=e67]:
                        - button "Open Hotel results v3" [ref=e68] [cursor=pointer]: Open
                        - button "More for Hotel results v3" [ref=e70] [cursor=pointer]:
                          - img [ref=e71]
                  - listitem [ref=e75]:
                    - generic [ref=e76]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Hotels in Lisbon
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic: 3 nights. Compare and choose one.
                                        - generic:
                                          - generic:
                                            - generic:
                                              - list:
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Casa do Rio
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Alfama
                                                                - term: Price per night
                                                                - definition: $142
                                                                - term: Guest rating
                                                                - definition: 8.9 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Casa do Rio
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Hotel Miradouro
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Graça
                                                                - term: Price per night
                                                                - definition: $188
                                                                - term: Guest rating
                                                                - definition: 9.2 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Hotel Miradouro
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Lumen Chiado
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Area
                                                                - definition: Chiado
                                                                - term: Price per night
                                                                - definition: $231
                                                                - term: Guest rating
                                                                - definition: 9.0 / 10
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Choose Lumen Chiado
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: New search
                    - generic [ref=e77]:
                      - heading "Hotel results v4" [level=3] [ref=e78]:
                        - text: Hotel results
                        - generic [ref=e79]: v4
                      - paragraph [ref=e80]: Approved on this device · not published
                      - generic [ref=e81]:
                        - button "Open Hotel results v4" [ref=e82] [cursor=pointer]: Open
                        - button "More for Hotel results v4" [ref=e84] [cursor=pointer]:
                          - img [ref=e85]
                  - listitem [ref=e89]:
                    - generic [ref=e90]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Find a hotel
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic: Destination
                                                - generic:
                                                  - generic:
                                                    - textbox:
                                                      - /placeholder: City or area
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic: Check-in date
                                                - generic:
                                                  - generic:
                                                    - textbox:
                                                      - /placeholder: YYYY-MM-DD
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic: Check-out date
                                                - generic:
                                                  - generic:
                                                    - textbox:
                                                      - /placeholder: YYYY-MM-DD
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic: Guests
                                                - generic:
                                                  - generic:
                                                    - textbox:
                                                      - /placeholder: 1 to 8
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: Search hotels
                    - generic [ref=e91]:
                      - heading "Hotel search v2" [level=3] [ref=e92]:
                        - text: Hotel search
                        - generic [ref=e93]: v2
                      - paragraph [ref=e94]: Approved on this device · not published
                      - generic [ref=e95]:
                        - button "Open Hotel search v2" [ref=e96] [cursor=pointer]: Open
                        - button "More for Hotel search v2" [ref=e98] [cursor=pointer]:
                          - img [ref=e99]
              - region "Not yet · 4" [ref=e103]:
                - heading "Not yet · 4" [level=2] [ref=e104]
                - list [ref=e105]:
                  - listitem [ref=e106]:
                    - generic [ref=e107]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Review the conversion
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic:
                                                  - term: Estimate
                                                  - definition: E-1042, Harbor Clinic fit-out
                                                  - term: Client
                                                  - definition: Harbor Clinic
                                                  - term: Project name
                                                  - definition: Harbor Clinic fit-out 2027
                                                  - term: Project owner
                                                  - definition: Avery Lindqvist
                                                  - term: Start date
                                                  - definition: 2027-02-01
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic:
                                                - generic:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - generic:
                                                          - generic:
                                                            - heading [level=2]: Convert E-1042 to a project?
                                                            - text: “Harbor Clinic fit-out 2027” is created for Harbor Clinic, and the estimate is marked converted. This cannot be undone.
                                                      - generic:
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Not now
                                                            - button:
                                                              - generic:
                                                                - generic: Convert to project
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: Change project details
                                        - generic:
                                          - generic:
                                            - generic:
                                              - button:
                                                - generic:
                                                  - generic: Cancel the conversion
                    - generic [ref=e108]:
                      - heading "Conversion review v1 · Draft" [level=3] [ref=e109]:
                        - text: Conversion review
                        - generic [ref=e110]: v1 · Draft
                      - list [ref=e111]:
                        - listitem [ref=e112]: Only an approved version can be used by agents; this is a draft.
                      - button "Open v1 in Compositions" [ref=e113] [cursor=pointer]
                  - listitem [ref=e114]:
                    - generic [ref=e115]:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - heading [level=1]: Estimates
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic: Choose an estimate to review before converting it to a project.
                                        - generic:
                                          - generic:
                                            - generic:
                                              - list:
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Harbor Clinic fit-out
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Estimate
                                                                - definition: E-1042
                                                                - term: Client
                                                                - definition: Harbor Clinic
                                                                - term: Total
                                                                - definition: €48,200
                                                                - term: Status
                                                                - definition: Approved
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Review E-1042
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Riverside office move
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Estimate
                                                                - definition: E-1043
                                                                - term: Client
                                                                - definition: Riverside Partners
                                                                - term: Total
                                                                - definition: €12,900
                                                                - term: Status
                                                                - definition: Approved
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Review E-1043
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Warehouse lighting retrofit
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Estimate
                                                                - definition: E-1051
                                                                - term: Client
                                                                - definition: Northgate Logistics
                                                                - term: Total
                                                                - definition: €31,450
                                                                - term: Status
                                                                - definition: Awaiting approval
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Review E-1051
                                                - listitem:
                                                  - generic:
                                                    - generic:
                                                      - generic:
                                                        - checkbox
                                                        - generic: Café terrace extension
                                                        - generic:
                                                          - generic:
                                                            - generic:
                                                              - generic:
                                                                - term: Estimate
                                                                - definition: E-1060
                                                                - term: Client
                                                                - definition: Mill Street Café
                                                                - term: Total
                                                                - definition: €9,800
                                                                - term: Status
                                                                - definition: Converted
                                                        - generic:
                                                          - generic:
                                                            - button:
                                                              - generic:
                                                                - generic: Review E-1060
                    - generic [ref=e116]:
                      - heading "Estimate review v1 · Draft" [level=3] [ref=e117]:
                        - text: Estimate review
                        - generic [ref=e118]: v1 · Draft
                      - list [ref=e119]:
                        - listitem [ref=e120]: Only an approved version can be used by agents; this is a draft.
                      - button "Open v1 in Compositions" [ref=e121] [cursor=pointer]
                  - listitem [ref=e122]:
                    - generic [ref=e125]:
                      - heading "Hotel search v1 · Asks for a private value" [level=3] [ref=e126]:
                        - text: Hotel search
                        - generic [ref=e127]: v1 · Asks for a private value
                      - list [ref=e128]:
                        - listitem [ref=e129]: It asks for a private value (member number). Agents can't be offered screens that do.
                        - listitem [ref=e130]: A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it.
                      - button "Open v1 in Compositions" [ref=e131] [cursor=pointer]
                  - listitem [ref=e132]:
                    - generic [ref=e135]:
                      - heading "Project setup v1 · Draft" [level=3] [ref=e136]:
                        - text: Project setup
                        - generic [ref=e137]: v1 · Draft
                      - list [ref=e138]:
                        - listitem [ref=e139]: Only an approved version can be used by agents; this is a draft.
                      - button "Open v1 in Compositions" [ref=e140] [cursor=pointer]
              - group [ref=e141]:
                - generic "Machine-readable result" [ref=e142] [cursor=pointer]
        - generic [ref=e143]: Showing Hotel results, version 4, with Three hotels.
```

# Test source

```ts
  31  |   await page.goto("/");
  32  |   if (scheme === "light") {
  33  |     // Composer's appearance is its own setting (the system's colour scheme alone leaves it dark).
  34  |     await page.getByTestId("nav-settings").click();
  35  |     await page.getByTestId("theme-neutral-light").click();
  36  |     await expect(page.getByTestId("theme-neutral-light")).toHaveAttribute("aria-pressed", "true");
  37  |   }
  38  |   await openSample(page);
  39  |   await expect(page.getByTestId("check-pill")).not.toHaveAttribute("data-state", "loading", { timeout: 30_000 });
  40  | }
  41  | 
  42  | async function agents(page: Page) {
  43  |   await page.getByTestId("seg-agents").click();
  44  |   await expect(page.getByTestId("discovery")).toBeVisible();
  45  |   await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible({ timeout: 20_000 });
  46  | }
  47  | 
  48  | async function playground(page: Page) {
  49  |   await page.getByTestId("seg-playground").click();
  50  |   await expect(page.getByTestId("pg-task-reserve-hotel")).toBeVisible({ timeout: 20_000 });
  51  | }
  52  | 
  53  | /** The page's h1s outside rendered content and anything hidden; and headings that only repeat a place's name. */
  54  | const headings = (page: Page) =>
  55  |   page.evaluate(() => {
  56  |     const outside = (el: Element) => !el.closest("[data-project-canvas]") && !el.closest('[aria-hidden="true"]') && !el.closest("[hidden]") && !el.closest("[inert]");
  57  |     const h1 = [...document.querySelectorAll("h1, [role='heading'][aria-level='1']")].filter(outside).map((h) => (h.textContent ?? "").trim());
  58  |     const places = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")]
  59  |       .filter((h) => outside(h) && !h.closest('[data-testid="app-bar"]'))
  60  |       .map((h) => (h.textContent ?? "").trim())
  61  |       .filter((t) => ["Build", "Compositions", "Design system", "Projects", "Playground", "Agents", "Library", "Composition Library", "Interactive Playground"].includes(t));
  62  |     return { h1, places };
  63  |   });
  64  | 
  65  | /** Invariants 2 to 6 of the shared Thumbnail (section 8), over every frame `selector` matches. */
  66  | const quiet = (page: Page, selector: string) =>
  67  |   page.evaluate((sel) => {
  68  |     const roots = [...document.querySelectorAll<HTMLElement>(sel)];
  69  |     const tabbable = 'a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]';
  70  |     return {
  71  |       frames: roots.length,
  72  |       inTabOrder: roots.reduce((n, r) => n + [...r.querySelectorAll<HTMLElement>(tabbable)].filter((el) => el.getAttribute("tabindex") !== "-1").length, 0),
  73  |       live: roots.reduce((n, r) => n + r.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]').length, 0),
  74  |       dialogs: roots.reduce((n, r) => n + r.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal]').length, 0),
  75  |       notInert: roots.filter((r) => !r.hasAttribute("inert")).length,
  76  |       notHidden: roots.filter((r) => r.getAttribute("aria-hidden") !== "true").length,
  77  |     };
  78  |   }, selector);
  79  | 
  80  | const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  81  | 
  82  | /* ------------------------------------------------ 13: Agents ------------------------------------------------ */
  83  | 
  84  | test.describe("V6d, criterion 13: Agents in the shell", () => {
  85  |   test("13: one toolbar holds the title, the A2UI version and Ask again, and one sentence says what the page is", async ({ page }) => {
  86  |     await openTheSample(page);
  87  |     await agents(page);
  88  |     const bar = page.getByTestId("agents-toolbar");
  89  |     await expect(bar.getByRole("heading", { level: 1 })).toHaveText("Agents on this device");
  90  |     await expect(bar.getByTestId("a2ui-version-select")).toBeVisible();
  91  |     await expect(bar.getByTestId("discovery-refresh")).toHaveText("Ask again");
  92  |     await expect(page.getByTestId("agents-scope")).toHaveText(SENTENCE);
  93  |     // One sentence: the two paragraphs it replaces are gone.
  94  |     const text = await page.getByTestId("agents-view").innerText();
  95  |     expect(text).not.toContain("each time it is asked");
  96  |     expect(text).not.toContain("It is not an authority’s answer");
  97  |     // Ask again asks again.
  98  |     await bar.getByTestId("discovery-refresh").click();
  99  |     await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
  100 |   });
  101 | 
  102 |   test("13 and 26: Ask again keeps keyboard focus while it asks, and says so", async ({ page }) => {
  103 |     await openTheSample(page);
  104 |     await agents(page);
  105 |     const ask = page.getByTestId("agents-toolbar").getByTestId("discovery-refresh");
  106 |     await expect(ask).toHaveText("Ask again");
  107 |     await ask.focus();
  108 |     // Every frame from the key press until the answer is back: what holds focus, and what Ask again says.
  109 |     const watch = page.evaluate(
  110 |       () =>
  111 |         new Promise<{ focus: string[]; words: string[] }>((resolve) => {
  112 |           const focus = new Set<string>();
  113 |           const words = new Set<string>();
  114 |           const t0 = performance.now();
  115 |           const tick = () => {
  116 |             const a = document.activeElement as HTMLElement | null;
  117 |             focus.add(a?.dataset.testid ?? a?.tagName ?? "none");
  118 |             const b = document.querySelector<HTMLButtonElement>('[data-testid="agents-toolbar"] [data-testid="discovery-refresh"]');
  119 |             words.add(`${b?.textContent}${b?.getAttribute("aria-disabled") === "true" ? " (unavailable)" : ""}`);
  120 |             if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
  121 |             else resolve({ focus: [...focus], words: [...words] });
  122 |           };
  123 |           tick();
  124 |         }),
  125 |     );
  126 |     await page.keyboard.press("Enter");
  127 |     const seen = await watch;
  128 |     // Focus never leaves Ask again: it is not disabled under the designer's hand (WCAG 2.2 SC 2.4.3).
  129 |     expect(seen.focus).toEqual(["discovery-refresh"]);
  130 |     // While it asks it says so, and it cannot be pressed twice.
> 131 |     expect(seen.words).toContain("Checking… (unavailable)");
      |                        ^ Error: expect(received).toContain(expected) // indexOf
  132 |     await expect(ask).toHaveText("Ask again");
  133 |     await expect(ask).toBeFocused();
  134 |     await expect(page.getByTestId("discovery-eligible-hotel-results-1")).toBeVisible();
  135 |   });
  136 | 
  137 |   test("13: a version agents could use is a card with its picture, name, version and standing; Open is its one action, and More holds the other two", async ({ page, a2uiVersion }) => {
  138 |     await openTheSample(page);
  139 |     await agents(page);
  140 |     const could = page.getByTestId("agents-could");
  141 |     await expect(could.getByRole("heading", { level: 2 })).toHaveText(/^Could use now/);
  142 |     const card = page.getByTestId("discovery-eligible-hotel-results-1");
  143 |     await expect(card.locator("[data-thumbnail]")).toHaveCount(1);
  144 |     await expect(card).toContainText("Hotel results");
  145 |     await expect(card).toContainText("v1");
  146 |     await expect(card).toContainText(`${a2uiVersion === "0.9.1" ? "Approved in the sample" : "Approved on this device"} · not published`);
  147 |     // One visible action, Open, and More; Test in Playground and Resolve are in More, not on the card.
  148 |     await expect(card.getByRole("button", { name: /^Open/ })).toHaveCount(1);
  149 |     await expect(card.getByTestId("discovery-test-hotel-results-1")).toHaveCount(0);
  150 |     await expect(card.getByTestId("discovery-resolve-hotel-results-1")).toHaveCount(0);
  151 |     const more = card.getByTestId("agents-more-hotel-results-1");
  152 |     await expect(more).toHaveAttribute("aria-haspopup", "menu");
  153 |     await expect(more).toHaveAccessibleName("More for Hotel results v1");
  154 |     await more.click();
  155 |     await expect(page.getByRole("menuitem")).toHaveText(["Test in Playground", "Resolve as a local agent"]);
  156 |     // Resolve: the result is said where it always was, and focus comes back to More.
  157 |     await page.getByTestId("discovery-resolve-hotel-results-1").click();
  158 |     await expect(page.getByTestId("discovery-resolution")).toHaveAttribute("data-ok", "true");
  159 |     await expect(page.getByTestId("discovery-resolution")).toContainText("through the governed pipeline");
  160 |     await expect(more).toBeFocused();
  161 |     // Open: the exact version, in Compositions.
  162 |     await card.getByTestId("agents-open-hotel-results-1").click();
  163 |     await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
  164 |     await expect(page.locator("#cl-canvas-title")).toHaveText("Hotel results");
  165 |     await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
  166 |   });
  167 | 
  168 |   test("13: More works by keyboard: Test in Playground starts the exact version", async ({ page }) => {
  169 |     await openTheSample(page);
  170 |     await agents(page);
  171 |     await page.getByTestId("agents-more-hotel-results-1").focus();
  172 |     await page.keyboard.press("Enter");
  173 |     await expect(page.getByTestId("discovery-test-hotel-results-1")).toBeFocused();
  174 |     await page.keyboard.press("Enter");
  175 |     await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-results");
  176 |     await expect(page.getByTestId("pg-version")).toHaveText("v1 · exact version");
  177 |   });
  178 | 
  179 |   test("13: a version agents can't use yet keeps its reasons and opens in Compositions, at its Publish panel", async ({ page }) => {
  180 |     await openTheSample(page);
  181 |     await agents(page);
  182 |     const notYet = page.getByTestId("agents-not-yet");
  183 |     await expect(notYet.getByRole("heading", { level: 2 })).toHaveText(/^Not yet/);
  184 |     const card = page.getByTestId("discovery-excluded-hotel-search-1");
  185 |     await expect(card).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
  186 |     const open = card.getByTestId("discovery-open-hotel-search-1");
  187 |     await expect(open).toHaveText("Open v1 in Compositions");
  188 |     await open.click();
  189 |     await expect(page.getByTestId("seg-compositions")).toHaveAttribute("aria-current", "page");
  190 |     await expect(page.getByTestId("version-select")).toHaveAttribute("data-version", "1");
  191 |     await expect(page.getByTestId("tabpanel-publish")).toBeVisible();
  192 |   });
  193 | 
  194 |   test("13: Agents and the Playground say Compositions, never Library", async ({ page }) => {
  195 |     await openTheSample(page);
  196 |     await agents(page);
  197 |     expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
  198 |     await playground(page);
  199 |     // The enterprise task is blocked on a fresh device: its fix opens the exact draft in Compositions.
  200 |     await expect(page.getByTestId("pg-task-convert-estimate").getByTestId("pg-fix-in-library")).toHaveText(/ in Compositions$/);
  201 |     expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
  202 |     await page.getByTestId("pg-start-reserve-hotel").click();
  203 |     await expect(page.getByTestId("pg-frame")).toHaveAttribute("data-composition", "hotel-search");
  204 |     await page.getByTestId("pg-mode-inspect").click();
  205 |     await page.getByTestId("pg-tab-screen").click();
  206 |     await expect(page.getByTestId("pg-open-library")).toHaveText(/ in Compositions$/);
  207 |     expect(await page.getByTestId("composition-library").innerText()).not.toMatch(/Library/);
  208 |   });
  209 | });
  210 | 
  211 | /* ------------------------------------------------ 14: one Thumbnail ------------------------------------------------ */
  212 | 
  213 | /*
  214 |  * The Sample's own Publish tab holds the same Approved for facts as the connected one (composer-local-v6d.spec.ts): one
  215 |  * line per A2UI version, its label beside its words, one line under the other. Found in V6d's screens: each line had been
  216 |  * one cell of the list's two columns, so the two lines sat side by side.
  217 |  */
  218 | test.describe("V6d, criterion 13: the Sample's Approved for reads as the connected one does", () => {
  219 |   for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  220 |     test(`13 at ${width} px: the Sample's Approved for is one labelled line per A2UI version`, async ({ page }) => {
  221 |       await openTheSample(page, { width, height });
  222 |       if (!(await page.getByTestId("tabpanel-publish").isVisible())) await page.getByTestId("version-status").click();
  223 |       const list = page.getByTestId("tabpanel-publish").getByTestId("approval-by-version");
  224 |       await expect(list).toBeVisible();
  225 |       await expect(list.locator(":scope > div")).toHaveCount(2);
  226 |       expect(await unlinedApprovals(list), "labelled lines").toEqual([]);
  227 |     });
  228 |   }
  229 | });
  230 | 
  231 | test.describe("V6d, criterion 14: the Agents cards draw with the shared Thumbnail", () => {
```