# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: n7-fixed.spec.ts >> A6.3b: two tabs >> N7: a tab closed or reloaded before staging finished, after staging and after the commit: removed, offered back, listed
- Location: ../../../tmp/claude-0/s/011906504873/scratchpad/pw/n7-fixed.spec.ts:355:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 0
Received: 1

Call Log:
- Timeout 30000ms exceeded while waiting on the predicate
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
        - 'button "Pilot copy, This device only · shadcn/ui: project details and Save a copy" [ref=e14] [cursor=pointer]':
          - generic [ref=e15]:
            - generic [ref=e16]: Pilot copy
            - generic [ref=e17]:
              - text: This device only
              - generic [ref=e18]: · shadcn/ui
          - img [ref=e19]
      - navigation "Primary" [ref=e21]:
        - button "Build" [ref=e22] [cursor=pointer]
        - button "Compositions" [ref=e23] [cursor=pointer]
        - button "Design system" [ref=e24] [cursor=pointer]
      - button "Settings" [ref=e26] [cursor=pointer]:
        - generic [ref=e27]: Settings
    - main [ref=e28]:
      - generic [ref=e29]:
        - generic [ref=e30]:
          - generic [ref=e31]:
            - heading "Pilot copy" [active] [level=1] [ref=e32]
            - generic [ref=e33]: 1 screen · 1 journey
          - generic [ref=e34]:
            - button "List" [ref=e35] [cursor=pointer]:
              - img [ref=e36]
            - button "Inspector" [ref=e38] [cursor=pointer]:
              - img [ref=e39]
        - generic [ref=e43]:
          - region "What do you want to make?" [ref=e44]:
            - heading "What do you want to make?" [level=2] [ref=e45]
            - paragraph [ref=e46]: Say it in your own words. A draft is made from shadcn/ui’s components and checked before you keep it.
            - generic [ref=e47]:
              - button "Describe a screen…" [ref=e48] [cursor=pointer]
              - button "Outline a journey…" [ref=e49] [cursor=pointer]
              - button "Walk me through a first build" [ref=e50] [cursor=pointer]
          - region "Or start from shadcn/ui’s examples" [ref=e51]:
            - heading "Or start from shadcn/ui’s examples" [level=2] [ref=e53]
            - paragraph [ref=e54]: Each passes shadcn/ui’s checks. Use one as it is, or make your own copy to change.
            - list [ref=e55]:
              - listitem [ref=e56]:
                - generic [ref=e58]:
                  - generic:
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - button [expanded]: Invite people
                            - generic:
                              - generic:
                                - heading [level=2]: Invite people to Northwind
                                - paragraph: Each person receives an email invitation that expires in seven days.
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic: Email addresses
                                            - textbox:
                                              - /placeholder: maya@example.com, sam@example.com
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Separate addresses with a comma. Up to 20 people per invitation.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic:
                                              - generic: Role
                                              - combobox
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Everyone in this invitation gets the same role. You can change it later.
                              - generic:
                                - button: Cancel
                                - generic:
                                  - generic:
                                    - button:
                                      - generic:
                                        - generic:
                                          - paragraph: Send invitations
                - generic [ref=e59]:
                  - button "Open the example Invite teammates dialog" [ref=e60] [cursor=pointer]: Invite teammates dialog
                  - generic [ref=e61]: A short task over the page
              - listitem [ref=e62]:
                - generic [ref=e64]:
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
                                      - generic: Merchant
                                      - textbox
                              - generic:
                                - generic:
                                  - generic:
                                    - generic: Use the name printed on the receipt, not the parent company.
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic: Amount in USD
                                      - textbox
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic: Date of purchase
                                      - textbox
                              - generic:
                                - generic:
                                  - generic:
                                    - generic: Expenses older than 90 days need a manager's note.
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic: Reimbursement method
                                      - radiogroup:
                                        - generic:
                                          - radio
                                          - generic: Add to the next payroll run
                                        - generic:
                                          - radio
                                          - generic: Bank transfer within five working days
                              - generic:
                                - generic:
                                  - generic:
                                    - generic: Contractors must choose bank transfer; payroll is unavailable to them.
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - generic: Business purpose
                                      - textbox:
                                        - /placeholder: Who the expense was for and why it was necessary
                              - generic:
                                - generic:
                                  - generic:
                                    - generic: Required for anything over $75.
                              - generic:
                                - generic:
                                  - generic:
                                    - generic:
                                      - checkbox
                                      - generic: Billable to a client
                              - generic:
                                - generic:
                                  - generic:
                                    - generic: Billable expenses appear on the client's next invoice.
                              - generic:
                                - generic:
                                  - generic:
                                    - button:
                                      - generic:
                                        - generic:
                                          - paragraph: Save draft
                              - generic:
                                - generic:
                                  - generic:
                                    - button:
                                      - generic:
                                        - generic:
                                          - paragraph: Submit for approval
                - generic [ref=e65]:
                  - button "Open the example Expense report submission" [ref=e66] [cursor=pointer]: Expense report submission
                  - generic [ref=e67]: A form to fill in
              - listitem [ref=e68]:
                - generic [ref=e70]:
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
                                          - generic:
                                            - generic: Avatar
                                            - generic:
                                              - generic: AO
                                    - generic:
                                      - generic:
                                        - generic:
                                          - heading [level=3]: "Order #10482"
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Amara Okafor · placed 14 March 2026 · paid by Visa ending 4417
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Delivered
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - heading [level=5]: Partial refund issued 19 March
                                            - generic: $24.00 was refunded for the damaged desk mat. Refunds reach the card within five working days.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - table:
                                              - rowgroup:
                                                - row:
                                                  - columnheader: Item
                                                  - columnheader: Quantity
                                                  - columnheader: Unit price
                                                  - columnheader: Line total
                                              - rowgroup:
                                                - row:
                                                  - cell: Adjustable standing desk, oak
                                                  - cell: "1"
                                                  - cell: $279.00
                                                  - cell: $279.00
                                                - row:
                                                  - cell: Desk mat, charcoal
                                                  - cell: "2"
                                                  - cell: $24.00
                                                  - cell: $48.00
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Download invoice
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Start a return
                  - generic [ref=e71]: Partly a wireframe
                - generic [ref=e72]:
                  - button "Open the example Customer order detail" [ref=e73] [cursor=pointer]: Customer order detail
                  - generic [ref=e74]: One record in detail
              - listitem [ref=e75]:
                - generic [ref=e77]:
                  - generic:
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - table:
                                - rowgroup:
                                  - row:
                                    - columnheader: Ticket
                                    - columnheader: Subject
                                    - columnheader: Status
                                    - columnheader: Priority
                                - rowgroup:
                                  - row:
                                    - cell: "#4812"
                                    - cell: Cannot export billing statement
                                    - cell: Urgent
                                    - cell: P1
                                  - row:
                                    - cell: "#4809"
                                    - cell: Two-factor codes arrive late
                                    - cell: Waiting on customer
                                    - cell: P2
                                  - row:
                                    - cell: "#4801"
                                    - cell: Dark mode contrast on invoices
                                    - cell: Open
                                    - cell: P3
                - generic [ref=e78]:
                  - button "Open the example Support ticket queue" [ref=e79] [cursor=pointer]: Support ticket queue
                  - generic [ref=e80]: A list of records
              - listitem [ref=e81]:
                - generic [ref=e83]:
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
                                          - heading [level=3]: Notifications
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Changes are saved as you make them.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - paragraph: Email me when
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - switch [checked]
                                            - generic: A ticket is assigned to me
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - switch [checked]
                                            - generic: A customer replies to a ticket I own
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - switch
                                            - generic: A production deploy fails
                                    - generic:
                                      - generic:
                                        - generic:
                                          - paragraph: Weekly digest
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - radiogroup:
                                              - generic:
                                                - radio
                                                - generic: Monday morning
                                              - generic:
                                                - radio
                                                - generic: Friday afternoon
                                              - generic:
                                                - radio
                                                - generic: Do not send a digest
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Restore defaults
                - generic [ref=e84]:
                  - button "Open the example Notification preferences" [ref=e85] [cursor=pointer]: Notification preferences
                  - generic [ref=e86]: Settings someone changes
              - listitem [ref=e87]:
                - generic [ref=e89]:
                  - generic:
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic: Tabs
                              - generic:
                                - generic:
                                  - generic: Overview
                                - generic:
                                  - generic: Activity
                                - generic:
                                  - generic: Access
                  - generic [ref=e90]: Partly a wireframe
                - generic [ref=e91]:
                  - button "Open the example Project workspace panels" [ref=e92] [cursor=pointer]: Project workspace panels
                  - generic [ref=e93]: Sections in tabs
              - listitem [ref=e94]:
                - generic [ref=e96]:
                  - generic:
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic: Sheet
                              - generic:
                                - generic: Amara Okafor
                                - generic: Scale plan · customer since March 2023 · 14 tickets, 2 open
                                - generic: Customer context
                                - generic: Close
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
                                                      - generic:
                                                        - generic:
                                                          - heading [level=3]: "#4812 · Cannot export billing statement"
                                                    - generic:
                                                      - generic:
                                                        - generic:
                                                          - generic: Opened 2 days ago · waiting on engineering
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
                                                          - heading [level=3]: "#4655 · Seat count wrong after downgrade"
                                                    - generic:
                                                      - generic:
                                                        - generic:
                                                          - generic: Resolved 3 weeks ago · refunded $120.00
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
                                                          - heading [level=3]: "#4390 · SSO metadata rejected"
                                                    - generic:
                                                      - generic:
                                                        - generic:
                                                          - generic: Resolved 2 months ago · configuration error on the customer side
                              - generic:
                                - generic:
                                  - generic:
                                    - button:
                                      - generic:
                                        - generic:
                                          - paragraph: Open full profile
                  - generic [ref=e97]: Partly a wireframe
                - generic [ref=e98]:
                  - button "Open the example Customer context side panel" [ref=e99] [cursor=pointer]: Customer context side panel
                  - generic [ref=e100]: Context beside the main view
              - listitem [ref=e101]:
                - generic [ref=e103]:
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
                                          - heading [level=3]: Customer import
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Batch 3311 · started 09:42 · source northwind-crm.csv
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Needs attention
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - heading [level=5]: 312 rows were rejected
                                            - generic: Rows with no billing country were skipped; the rest of the batch continued. Fix the source file and retry only the rejected rows.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic: Progress
                                            - generic:
                                              - generic: Rows processed
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: 3,561 of 4,812 rows · about 4 minutes remaining
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Pause import
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Retry rejected rows
                  - generic [ref=e104]: Partly a wireframe
                - generic [ref=e105]:
                  - button "Open the example Import run status" [ref=e106] [cursor=pointer]: Import run status
                  - generic [ref=e107]: How something is going
              - listitem [ref=e108]:
                - generic [ref=e110]:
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
                                          - heading [level=3]: Orders
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: The 50 most recent orders
                                    - generic:
                                      - generic:
                                        - generic:
                                          - img
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - table:
                                              - rowgroup:
                                                - row:
                                                  - columnheader: Order
                                                  - columnheader: Customer
                                                  - columnheader: Status
                                                  - columnheader: Total
                                              - rowgroup:
                                                - row:
                                                  - cell
                                                  - cell
                                                  - cell
                                                  - cell
                                                - row:
                                                  - cell
                                                  - cell
                                                  - cell
                                                  - cell
                                                - row:
                                                  - cell
                                                  - cell
                                                  - cell
                                                  - cell
                - generic [ref=e111]:
                  - button "Open the example Orders table loading state" [ref=e112] [cursor=pointer]: Orders table loading state
                  - generic [ref=e113]: Loading state
              - listitem [ref=e114]:
                - generic [ref=e116]:
                  - generic:
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - generic:
                              - generic:
                                - generic:
                                  - button: Delete account
                                  - generic:
                                    - heading [level=2]: Delete your account?
                                    - paragraph: This will permanently delete your account and all associated data. This action cannot be undone.
                                    - generic:
                                      - button: Cancel
                                      - button: Delete account
                - generic [ref=e117]:
                  - button "Open the example Delete account confirmation" [ref=e118] [cursor=pointer]: Delete account confirmation
                  - generic [ref=e119]: Confirm before something is lost
              - listitem [ref=e120]:
                - generic [ref=e122]:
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
                                          - heading [level=3]: Danger zone
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: Deleting a project removes its environments, deploys, and logs for everyone in the workspace.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - heading [level=5]: Deleting Northwind Checkout is permanent
                                            - generic: 3 environments, 412 deploys, and 18 GB of build logs are destroyed immediately. There is no backup to restore from.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic:
                                            - generic: Type the project name to confirm
                                            - textbox
                                    - generic:
                                      - generic:
                                        - generic:
                                          - generic: The name must match exactly, including capitalisation.
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button:
                                            - generic:
                                              - generic:
                                                - paragraph: Cancel
                                    - generic:
                                      - generic:
                                        - generic:
                                          - button: Delete project
                                          - generic:
                                            - heading [level=2]: Delete Northwind Checkout?
                                            - paragraph: The project, its three environments, and every deploy log are deleted immediately. Anyone with a link to a preview deploy will get a 404.
                                            - generic:
                                              - button: Keep project
                                              - button: Delete project and all data
                - generic [ref=e123]:
                  - button "Open the example Delete project confirmation" [ref=e124] [cursor=pointer]: Delete project confirmation
                  - generic [ref=e125]: Confirm before something is lost
            - paragraph [ref=e126]: "Not offered here: Workspace members directory, Documentation article trail, Usage panel with on-demand explanation. They use components Composer can’t draw yet (pagination, breadcrumb, tooltip)."
          - region "Journeys to start from" [ref=e127]:
            - heading "Journeys to start from" [level=2] [ref=e129]
            - paragraph [ref=e130]: Several screens in order. You edit the outline first. Then each step is drafted.
            - list [ref=e131]:
              - listitem [ref=e132]:
                - generic [ref=e133]:
                  - 'button "Outline the journey: Bring a teammate on board" [ref=e134] [cursor=pointer]': Bring a teammate on board
                  - generic [ref=e135]: An invitation, their notifications, then the project they join.
                  - list "Steps" [ref=e136]:
                    - listitem [ref=e137]: Invite a teammate
                    - listitem [ref=e138]: → Notification settings
                    - listitem [ref=e139]: → The project
              - listitem [ref=e140]:
                - generic [ref=e141]:
                  - 'button "Outline the journey: Close a project" [ref=e142] [cursor=pointer]': Close a project
                  - generic [ref=e143]: Review the project, then delete it with a confirmation.
                  - list "Steps" [ref=e144]:
                    - listitem [ref=e145]: Project overview
                    - listitem [ref=e146]: → Delete the project
              - listitem [ref=e147]:
                - generic [ref=e148]:
                  - 'button "Outline the journey: Follow up an order" [ref=e149] [cursor=pointer]': Follow up an order
                  - generic [ref=e150]: An order, the customer behind it, and the import that brought it in.
                  - list "Steps" [ref=e151]:
                    - listitem [ref=e152]: Order detail
                    - listitem [ref=e153]: → Customer context
                    - listitem [ref=e154]: → Import status
  - status [ref=e155]
  - status [ref=e156]
```

# Test source

```ts
  4   |  * only, A2UI 0.9.1; shadcn/ui. Agent-free and local; every value is synthetic.
  5   |  *
  6   |  * A restore is held at a chosen point by this page's own means: the page's `crypto.subtle.digest` waits (the digests
  7   |  * are taken once every key is staged, before the journal says "staged"), or the other page holds the project list's
  8   |  * Web Lock (the restore waits for it to add the project). Nothing in Composer is changed.
  9   |  *
  10  |  * - R8, N4  Same-name, repeated and simultaneous restores, of the same file and of different files: a project each.
  11  |  * - N5      Another tab creates, renames, duplicates and removes during a restore: the restore ends listed, and no
  12  |  *           project's content changes.
  13  |  * - N6      A live restore in another tab is never cleaned; an old journal whose lock is held is left alone, and is
  14  |  *           cleaned once the lock is free (the negative control).
  15  |  * - N7      A tab closed or reloaded before staging finished, after staging, and after the commit: removed, offered
  16  |  *           back, and listed.
  17  |  * - N13     Storage cleared by another tab: before the commit, not restored; after it, listed with no content.
  18  |  * - D8      Another tab changes the project while Save a copy is open: nothing downloads; the dialog says so and shows
  19  |  *           the copy as it is now; the next press downloads it.
  20  |  */
  21  | import type { BrowserContext, Page } from "@playwright/test";
  22  | import { expect, test } from "/home/user/dspack-studio/e2e/a2ui-version";
  23  | import { start } from "/home/user/dspack-studio/e2e/v5";
  24  | import { PROJECTS_KEY, WORKSPACE, asUpload, closeArrived, download, keysOf, listedIds, local, newIds, openSave, restoreThroughChooser, seededCopy, storedKeys, toProjects } from "/home/user/dspack-studio/e2e/a6-3b";
  25  | 
  26  | const NAME = "Pilot copy";
  27  | const RECORDS = ["promotions", "versions", "drafts", "conversions", "restore"];
  28  | /** Every key a restore of a seeded copy leaves for its project, once listed. */
  29  | const contentOf = (id: string) => [`composer.project.vocab.${id}`, `composer.project.flows.${id}`, ...RECORDS.map((k) => `${WORKSPACE}project.${id}.${k}`)].sort();
  30  | 
  31  | async function second(context: BrowserContext): Promise<Page> {
  32  |   const page = await context.newPage();
  33  |   await start(page, { blocks: true });
  34  |   await toProjects(page);
  35  |   return page;
  36  | }
  37  | 
  38  | /** Hold this page's next restore once every key is staged, before its journal says "staged". */
  39  | async function holdBeforeStaged(page: Page) {
  40  |   await page.evaluate(() => {
  41  |     const w = window as unknown as Record<string, any>;
  42  |     const known = new Set(Object.keys(localStorage).filter((k) => k.endsWith(".restoring")));
  43  |     const digest = crypto.subtle.digest.bind(crypto.subtle);
  44  |     w.__gate = new Promise((open) => (w.__open = open));
  45  |     w.__held = false;
  46  |     crypto.subtle.digest = (async (...args: Parameters<SubtleCrypto["digest"]>) => {
  47  |       if (Object.keys(localStorage).some((k) => k.endsWith(".restoring") && !known.has(k))) {
  48  |         w.__held = true;
  49  |         await w.__gate;
  50  |       }
  51  |       return digest(...args);
  52  |     }) as SubtleCrypto["digest"];
  53  |   });
  54  | }
  55  | const held = (page: Page) => expect.poll(() => page.evaluate(() => (window as unknown as { __held: boolean }).__held), { timeout: 30_000 }).toBe(true);
  56  | const release = (page: Page) => page.evaluate(() => (window as unknown as { __open: () => void }).__open());
  57  | 
  58  | /** Hold a Web Lock in this page until `free`. */
  59  | const hold = (page: Page, name: string) =>
  60  |   page.evaluate(
  61  |     (n) =>
  62  |       new Promise<void>((granted) => {
  63  |         void navigator.locks.request(n, () => {
  64  |           granted();
  65  |           return new Promise<void>((free) => ((window as unknown as Record<string, unknown>).__free = free));
  66  |         });
  67  |       }),
  68  |     name,
  69  |   );
  70  | const free = (page: Page) => page.evaluate(() => (window as unknown as { __free: () => void }).__free());
  71  | 
  72  | const journalOf = async (page: Page, id: string) => {
  73  |   const text = (await local(page))[`${WORKSPACE}project.${id}.restoring`];
  74  |   return text ? (JSON.parse(text) as { data: { stage: string } }).data : null;
  75  | };
  76  | /** The one restore journal that was not there before. */
  77  | const newJournal = async (page: Page, before: string[]) => {
  78  |   let id = "";
  79  |   await expect
  80  |     .poll(async () => {
  81  |       id = newIds(before, (await storedKeys(page)).filter((k) => k.endsWith(".restoring")))[0] ?? "";
  82  |       return id;
  83  |     }, { timeout: 30_000 })
  84  |     .not.toBe("");
  85  |   return id;
  86  | };
  87  | /** Projects shown again in this page, so that it looks for restores that did not finish. */
  88  | async function reshow(page: Page) {
  89  |   await page.reload();
  90  |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  91  |   await toProjects(page);
  92  | }
  93  | /** No tab of this origin holds or waits for this Web Lock now (navigator.locks.query sees every tab). */
  94  | const lockIdle = (page: Page, name: string) =>
  95  |   expect
  96  |     .poll(
  97  |       () =>
  98  |         page.evaluate(async (n) => {
  99  |           const q = await navigator.locks.query();
  100 |           return [...(q.held ?? []), ...(q.pending ?? [])].filter((l) => l.name === n).length;
  101 |         }, name),
  102 |       { timeout: 30_000 },
  103 |     )
> 104 |     .toBe(0);
      |      ^ Error: expect(received).toBe(expected) // Object.is equality
  105 | /**
  106 |  * N7 only (A6.3b.md section 19.4): as `reshow`, with one precondition. A tab reloaded with a project open renders Projects
  107 |  * for a moment before it reopens the project, and that look at the restores takes each restore's lock briefly; a look
  108 |  * that finds the lock held leaves that restore alone (A6.3-ARCHITECTURE.md section 5: "Its lock is held | Live. Left
  109 |  * alone"). Projects is shown only once this page has reopened its project and no look at this restore's lock is held or
  110 |  * waiting in any tab, so that the showing asserted is one whose look finds the lock free.
  111 |  */
  112 | async function reshowOnceIdle(page: Page, id: string) {
  113 |   await page.reload();
  114 |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
  115 |   await expect(page.getByTestId("build-frame")).toBeVisible();
  116 |   await lockIdle(page, `composer.experimental.restore.${id}`);
  117 |   await toProjects(page);
  118 | }
  119 | 
  120 | 
  121 | import { appendFileSync } from "node:fs";
  122 | /* ---- verification hooks (untracked copy only); no-ops unless N7_MODE is set ---- */
  123 | const MODE = process.env.N7_MODE ?? "";
  124 | const OBS_OUT = process.env.N7_OBS ?? "/tmp/claude-0/s/011906504873/scratchpad/n7c/obs.jsonl";
  125 | /** In a document whose tab's sessionStorage has n7probe = ms: its first ifAvailable look at a restore lock runs its callback ms later. */
  126 | function slowFirstLook() {
  127 |   const ms = Number(sessionStorage.getItem("n7probe") || 0);
  128 |   const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  129 |   if (!ms || !locks) return;
  130 |   const orig = locks.request.bind(locks);
  131 |   let done = false;
  132 |   locks.request = (name: unknown, a: unknown, b?: unknown) => {
  133 |     if (!done && typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) {
  134 |       done = true;
  135 |       const cb = b as (lock: unknown) => unknown;
  136 |       return orig(name, a, async (lock: unknown) => {
  137 |         if (lock) await new Promise((r) => setTimeout(r, ms));
  138 |         return cb(lock);
  139 |       });
  140 |     }
  141 |     return orig(name, a, b);
  142 |   };
  143 | }
  144 | /** NC2: in a document whose tab's sessionStorage has n7refuse, every ifAvailable look at a restore lock is refused without asking. */
  145 | function refuseRestoreLooks() {
  146 |   const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  147 |   if (!sessionStorage.getItem("n7refuse") || !locks) return;
  148 |   const orig = locks.request.bind(locks);
  149 |   locks.request = (name: unknown, a: unknown, b?: unknown) => {
  150 |     if (typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) return Promise.resolve().then(() => (b as (l: unknown) => unknown)(null));
  151 |     return orig(name, a, b);
  152 |   };
  153 | }
  154 | /** OBS: observation only; every restore-lock request, grant and callback end, with the browser's shared clock. */
  155 | function observe() {
  156 |   const w = window as unknown as Record<string, unknown>;
  157 |   const docId = Math.random().toString(36).slice(2, 8);
  158 |   w.__docId = docId;
  159 |   const now = () => Math.round((performance.timeOrigin + performance.now()) * 1000) / 1000;
  160 |   const log = (e: Record<string, unknown>) => console.log("LOCKLOG " + JSON.stringify({ t: now(), doc: docId, ...e }));
  161 |   w.__mark = (what: string) => log({ ev: "mark", what });
  162 |   const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  163 |   if (!locks) return;
  164 |   const orig = locks.request.bind(locks);
  165 |   locks.request = (name: unknown, a: unknown, b?: unknown) => {
  166 |     const cb = (typeof a === "function" ? a : b) as (lock: unknown) => unknown;
  167 |     const seq = Math.random().toString(36).slice(2, 7);
  168 |     const mine = typeof name === "string" && name.startsWith("composer.experimental.restore.");
  169 |     if (mine) log({ ev: "request", name, seq });
  170 |     const wrapped = (lock: unknown) => {
  171 |       if (mine) log({ ev: lock ? "granted" : "not-granted", name, seq });
  172 |       const r = cb(lock);
  173 |       if (mine) Promise.resolve(r).finally(() => log({ ev: "ended", name, seq })).catch(() => {});
  174 |       return r;
  175 |     };
  176 |     return typeof a === "function" ? orig(name, wrapped) : orig(name, a, wrapped);
  177 |   };
  178 | }
  179 | const LOG: Array<Record<string, unknown>> = [];
  180 | let FROM = 0;
  181 | async function injectStart(page: Page, context: BrowserContext) {
  182 |   await context.addInitScript(slowFirstLook);
  183 |   await context.addInitScript(refuseRestoreLooks);
  184 |   if (MODE.startsWith("OBS")) {
  185 |     await context.addInitScript(observe);
  186 |     context.on("console", (m) => {
  187 |       const t = m.text();
  188 |       if (t.startsWith("LOCKLOG ")) LOG.push(JSON.parse(t.slice(8)));
  189 |     });
  190 |   }
  191 | }
  192 | async function beforeBReload(b: Page) {
  193 |   if (MODE === "A4") await b.evaluate(() => sessionStorage.setItem("n7probe", "4000"));
  194 |   FROM = LOG.at(-1)?.t as number ?? 0;
  195 | }
  196 | async function beforePageShowing(b: Page, page: Page, staged: string) {
  197 |   if (MODE === "B15") await page.evaluate(() => sessionStorage.setItem("n7probe", "1500"));
  198 |   if (MODE === "NC1") await page.evaluate((id) => Object.keys(localStorage).filter((k) => k.includes(id)).forEach((k) => localStorage.removeItem(k)), staged);
  199 |   if (MODE === "NC2") await page.evaluate(() => sessionStorage.setItem("n7refuse", "1"));
  200 |   if (MODE === "NC3") await hold(b, `composer.experimental.restore.${staged}`);
  201 | }
  202 | async function afterPageShowing(page: Page) {
  203 |   await page.evaluate(() => {
  204 |     sessionStorage.removeItem("n7probe");
```