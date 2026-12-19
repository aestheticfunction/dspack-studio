# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: composer-authority.spec.ts >> agent eligibility (R4) >> one gate in the inspector: Hotel search v1 asks for a private value, Hotel results v1 is eligible, a withdrawal makes it ineligible at once; none of it is publication
- Location: e2e/composer-authority.spec.ts:131:3

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  getByTestId('agent-eligibility')
Expected: "true"
Received: "false"
Timeout:  5000ms

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('agent-eligibility')
    14 × locator resolved to <div data-eligible="false" class="cl-eligibility" data-testid="agent-eligibility">…</div>
       - unexpected value "false"

```

```yaml
- paragraph:
  - strong: "Simulated agents on this device:"
  - text: Not eligible for agents.
- list:
  - listitem: A person has not approved it for A2UI 1.0. Passing checks at 1.0 does not approve it.
- paragraph: Each A2UI version is approved separately. v1 is approved in the sample for A2UI 0.9.1; that approval does not carry over.
- button "Approve v1 for A2UI 1.0…"
- group: Technical details
```

# Test source

```ts
  58  |     expect(await createDraft(b)).toBe(5);
  59  |     await inspector(b);
  60  |     await b.getByTestId("draft-run-checks").click();
  61  |     await expect(b.getByTestId("version-status")).toHaveAttribute("data-checks", "pass");
  62  |     await b.getByTestId("draft-approve").click();
  63  |     await b.getByTestId("approve-confirm-button").click();
  64  |     await expect(b.getByTestId("version-status")).toHaveAttribute("data-standing", "device");
  65  |     await startWithdraw(b);
  66  |     await b.getByTestId("withdraw-confirm-button").click();
  67  |     await expect(b.getByTestId("approval-withdrawn")).toBeVisible();
  68  |     // Tab A, which never saw that version approved, withdraws Hotel search v2.
  69  |     await startWithdraw(a);
  70  |     await a.getByTestId("withdraw-confirm-button").click();
  71  |     await expect(a.getByTestId("approval-withdrawn")).toBeVisible();
  72  |     // After a reload, both withdrawals hold: Hotel results v5 did not come back as approved.
  73  |     await a.reload();
  74  |     await ready(a);
  75  |     await choose(a, "hotel-results");
  76  |     await expect(a.getByTestId("version-select")).toHaveAttribute("data-version", "5");
  77  |     await expect(a.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
  78  |     await expect(a.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  79  |     await choose(a, "hotel-search");
  80  |     await expect(a.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  81  |     await context.close();
  82  |   });
  83  | 
  84  |   test("concurrent withdrawals in two tabs are both kept", async ({ browser }) => {
  85  |     const { context, a, b } = await twoTabs(browser);
  86  |     await choose(a, "hotel-search");
  87  |     await chooseVersion(b, 1);
  88  |     await ready(b);
  89  |     await startWithdraw(a);
  90  |     await startWithdraw(b);
  91  |     // Both confirmations at once.
  92  |     await Promise.all([a.getByTestId("withdraw-confirm-button").click(), b.getByTestId("withdraw-confirm-button").click()]);
  93  |     await expect(a.getByTestId("approval-withdrawn")).toBeVisible();
  94  |     await expect(b.getByTestId("approval-withdrawn")).toBeVisible();
  95  |     for (const page of [a, b]) {
  96  |       await page.reload();
  97  |       await ready(page);
  98  |       await choose(page, "hotel-search");
  99  |       await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  100 |       await choose(page, "hotel-results");
  101 |       await chooseVersion(page, 1);
  102 |       await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
  103 |       await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  104 |     }
  105 |     await context.close();
  106 |   });
  107 | 
  108 |   test("a restoration in another tab does not authorize this tab until it runs its own checks", async ({ browser }) => {
  109 |     const { context, a, b } = await twoTabs(browser);
  110 |     for (const page of [a, b]) {
  111 |       await chooseVersion(page, 1);
  112 |       await ready(page);
  113 |     }
  114 |     await startWithdraw(a);
  115 |     await a.getByTestId("withdraw-confirm-button").click();
  116 |     await expect(b.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  117 |     // Tab A restores, with its own passing checks.
  118 |     await a.getByTestId("refusal-restore").click();
  119 |     await a.getByTestId("restore-confirm-button").click();
  120 |     await expect(a.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
  121 |     // Tab B is told, and stays refused until it checks here.
  122 |     await expect(b.getByTestId("restored-elsewhere")).toBeVisible();
  123 |     await expect(b.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  124 |     await b.getByTestId("restored-elsewhere-check").click();
  125 |     await expect(b.getByTestId("check-pill")).toHaveAttribute("data-state", "pass", { timeout: 20_000 });
  126 |     await context.close();
  127 |   });
  128 | });
  129 | 
  130 | test.describe("agent eligibility (R4)", () => {
  131 |   test("one gate in the inspector: Hotel search v1 asks for a private value, Hotel results v1 is eligible, a withdrawal makes it ineligible at once; none of it is publication", async ({ page }) => {
  132 |     await page.setViewportSize({ width: 1440, height: 900 });
  133 |     await openLibrary(page);
  134 |     await choose(page, "hotel-search");
  135 |     // D1.1a: Hotel search opens on v2; v1 is the historical version that asks for the private member number.
  136 |     await chooseVersion(page, 1);
  137 |     await ready(page);
  138 |     await inspector(page);
  139 |     const gate = page.getByTestId("agent-eligibility");
  140 |     await expect(gate).toHaveAttribute("data-eligible", "false");
  141 |     // R22 (D1.1a): a private value is never offered to agents, masked or not, so the words never teach masking the
  142 |     // field as the way to agents.
  143 |     await expect(gate).toContainText("Not usable by agents: it asks for a private value.");
  144 |     await expect(page.getByTestId("agent-eligibility-reasons")).toContainText("It asks for a private value (member number). Agents can't be offered screens that do.");
  145 |     await expect(gate).not.toContainText("safety update");
  146 |     // Each rule with its source: the authority's is never taught as "hide the field".
  147 |     await expect(page.getByTestId("agent-eligibility-private")).toHaveText("A version that doesn’t ask for a private value can be offered to agents.");
  148 |     // Still previewed in the Library: the historical version is unchanged and usable here.
  149 |     await expect(page.getByTestId("check-pill")).toHaveAttribute("data-state", "pass");
  150 |     // Technical identities are one disclosure deeper.
  151 |     await expect(page.getByTestId("agent-eligibility-technical")).not.toHaveAttribute("open", "");
  152 |     await gate.scrollIntoViewIfNeeded();
  153 |     await shot(page, "01-needs-safety-update");
  154 |     await choose(page, "hotel-results");
  155 |     await chooseVersion(page, 1);
  156 |     await ready(page);
  157 |     await inspector(page);
> 158 |     await expect(gate).toHaveAttribute("data-eligible", "true");
      |                        ^ Error: expect(locator).toHaveAttribute(expected) failed
  159 |     await expect(gate).toContainText("Not published");
  160 |     await page.getByTestId("agent-eligibility-technical").locator("summary").click();
  161 |     await expect(page.getByTestId("agent-eligibility-technical")).toContainText("generation 0");
  162 |     await gate.scrollIntoViewIfNeeded();
  163 |     await shot(page, "02-eligible");
  164 |     await startWithdraw(page);
  165 |     await page.getByTestId("withdraw-confirm-button").click();
  166 |     await expect(gate).toHaveAttribute("data-eligible", "false");
  167 |     await expect(page.getByTestId("agent-eligibility-reasons")).toContainText("Its approval is withdrawn on this device.");
  168 |   });
  169 | 
  170 |   test("restored in another tab: said in this tab, which stays ineligible until its own checks pass", async ({ browser }) => {
  171 |     const { context, a, b } = await twoTabs(browser);
  172 |     for (const page of [a, b]) {
  173 |       await chooseVersion(page, 1);
  174 |       await ready(page);
  175 |     }
  176 |     await startWithdraw(a);
  177 |     await a.getByTestId("withdraw-confirm-button").click();
  178 |     await a.getByTestId("refusal-restore").click();
  179 |     await a.getByTestId("restore-confirm-button").click();
  180 |     await expect(b.getByTestId("restored-elsewhere")).toBeVisible();
  181 |     await inspector(b);
  182 |     await expect(b.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
  183 |     await expect(b.getByTestId("agent-eligibility-reasons")).toContainText("Run its checks here.");
  184 |     await shot(b, "03-restored-elsewhere");
  185 |     await b.getByTestId("restored-elsewhere-check").click();
  186 |     await expect(b.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "true", { timeout: 20_000 });
  187 |     await context.close();
  188 |   });
  189 | });
  190 | 
  191 | test.describe("legacy authorization migration (finding 1)", () => {
  192 |   // A device that has never kept a version-2 authorization record: at 1.0, without the packaged approval's record.
  193 |   test.use({ packagedApproval: false });
  194 |   const LEGACY = "composer.experimental.workspace.authorization";
  195 |   async function withLegacy(page: Page, value: string) {
  196 |     await page.addInitScript(([k, v]) => {
  197 |       if (!sessionStorage.getItem("seeded")) {
  198 |         localStorage.setItem(k as string, v as string);
  199 |         sessionStorage.setItem("seeded", "1");
  200 |       }
  201 |     }, [LEGACY, value]);
  202 |     await openLibrary(page);
  203 |   }
  204 | 
  205 |   test("an unreadable earlier record is never read as 'nothing withdrawn': every approval is blocked, it is said, and the record is kept as it is", async ({ page }) => {
  206 |     await page.setViewportSize({ width: 1280, height: 800 });
  207 |     await withLegacy(page, "{not json");
  208 |     await chooseVersion(page, 1);
  209 |     await ready(page);
  210 |     await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  211 |     await inspector(page);
  212 |     await expect(page.getByTestId("authority-unreadable")).toContainText("cannot be used");
  213 |     await expect(page.getByTestId("agent-eligibility")).toHaveAttribute("data-eligible", "false");
  214 |     expect(await page.evaluate((k) => localStorage.getItem(k), LEGACY)).toBe("{not json");
  215 |   });
  216 | 
  217 |   test("a readable earlier record migrates with every withdrawal kept, and is left in place as evidence", async ({ page }) => {
  218 |     await page.setViewportSize({ width: 1280, height: 800 });
  219 |     const v1 = JSON.stringify({ schema: "composer.experimental.workspace/authorization", version: 1, data: { withdrawn: [{ composition: "hotel-results", version: 1, compositionSha256: "0".repeat(64), origin: "packaged" }] } });
  220 |     await withLegacy(page, v1);
  221 |     // The legacy entry's hash is not this definition's, yet it applies: legacy withdrawals match by version.
  222 |     await chooseVersion(page, 1);
  223 |     await ready(page);
  224 |     await expect(page.getByTestId("version-status")).toHaveAttribute("data-standing", "withdrawn");
  225 |     await expect(page.getByTestId("refusal")).toHaveAttribute("data-stage", "withdrawn");
  226 |     await expect(page.getByTestId("authority-unreadable")).toHaveCount(0);
  227 |     expect(await page.evaluate((k) => localStorage.getItem(k), LEGACY)).toBe(v1);
  228 |   });
  229 | });
  230 | 
  231 | 
```