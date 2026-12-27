# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rv-connected.spec.ts >> C2 withdraw 390x844 letters 1.2 px further apart
- Location: e2e/rv-connected.spec.ts:128:5

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('[data-testid="connected-dialog"]')
Expected: 0
Received: 1
Timeout:  30000ms

Call log:
  - Expect "toHaveCount" with timeout 30000ms
  - waiting for locator('[data-testid="connected-dialog"]')
    64 × locator resolved to 1 element
       - unexpected value "1"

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
        - button "Projects" [ref=e7] [cursor=pointer]
        - generic [ref=e9]:
          - generic [ref=e10]: Astryx sample
          - generic [ref=e11]: ·
          - generic [ref=e12]:
            - generic [ref=e13]: Local test authority (synthetic)
            - generic [ref=e14]: ·
            - generic "Chosen in the demonstration harness, outside the product" [ref=e15]: signed in as Ana
      - navigation "Primary" [ref=e16]:
        - group "Workspace" [ref=e18]:
          - button "Compositions" [ref=e19] [cursor=pointer]
          - button "Playground" [ref=e20] [cursor=pointer]
          - button "Agents" [ref=e21] [cursor=pointer]
      - button "Settings" [ref=e24] [cursor=pointer]:
        - img [ref=e25]
    - main [ref=e28]:
      - generic [ref=e30]:
        - generic [ref=e32]:
          - generic [ref=e33]:
            - heading "Hotel results" [level=1] [ref=e34]
            - button "Version v4, Published" [ref=e36] [cursor=pointer]:
              - generic [ref=e37]: Version v4, Published
              - generic [ref=e38]: v4
              - img [ref=e39]
          - button "Published to concierge-test" [ref=e41] [cursor=pointer]:
            - generic [ref=e43]: Published to concierge-test
          - button "See what agents get" [ref=e44] [cursor=pointer]
          - generic [ref=e45]:
            - button "All compositions" [ref=e46] [cursor=pointer]:
              - img [ref=e47]
            - group "Panels" [ref=e52]:
              - button "Compositions" [ref=e53] [cursor=pointer]:
                - img [ref=e54]
                - generic [ref=e56]: Compositions
              - button "Inspector" [expanded] [ref=e57] [cursor=pointer]:
                - img [ref=e58]
                - generic [ref=e60]: Inspector
        - region "Hotel results" [ref=e61]:
          - generic [ref=e62]:
            - generic [ref=e63]:
              - generic [ref=e64]: Example data
              - generic [ref=e65]:
                - group "Example data" [ref=e66]:
                  - button "Three hotels" [pressed] [ref=e67] [cursor=pointer]
                  - button "Two hotels" [ref=e68] [cursor=pointer]
                  - button "One hotel · should be refused" [ref=e69] [cursor=pointer]:
                    - text: One hotel
                    - generic [ref=e70]: · should be refused
                  - button "No hotels found" [ref=e71] [cursor=pointer]
                  - button "Confirm a reservation" [ref=e72] [cursor=pointer]
                - text: ›
              - button "Select" [ref=e73] [cursor=pointer]:
                - img [ref=e74]
                - generic [ref=e76]: Select
            - generic [ref=e77]:
              - generic [ref=e78]:
                - generic [ref=e79]: ✓
                - generic [ref=e80]: Passes the design rules
              - 'generic "Switching starts new sessions in that version: nothing on screen is carried over" [ref=e82]':
                - generic [ref=e83]: A2UI
                - 'combobox "A2UI Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for." [ref=e84]':
                  - option "0.9.1 (default)" [selected]
                  - option "1.0 (experimental)"
                - generic [ref=e85]: "Switching starts new sessions in that version: nothing on screen is carried over, and agents use a composition only in an A2UI version it is approved for."
          - generic [ref=e96]:
            - heading "Hotels in Lisbon" [level=1] [ref=e100]
            - generic [ref=e104]: 3 nights. Compare and choose one.
            - list [ref=e108]:
              - listitem [ref=e109]:
                - generic [ref=e112] [cursor=pointer]:
                  - checkbox "Casa do Rio" [ref=e113]
                  - generic [ref=e114]: Casa do Rio
                  - generic [ref=e118]:
                    - term [ref=e119]: Area
                    - definition [ref=e120]: Alfama
                    - term [ref=e121]: Price per night
                    - definition [ref=e122]: $142
                    - term [ref=e123]: Guest rating
                    - definition [ref=e124]: 8.9 / 10
                  - button "Choose Casa do Rio" [ref=e127]:
                    - generic [ref=e129]: Choose Casa do Rio
                    - status
              - listitem [ref=e130]:
                - generic [ref=e133] [cursor=pointer]:
                  - checkbox "Hotel Miradouro" [ref=e134]
                  - generic [ref=e135]: Hotel Miradouro
                  - generic [ref=e139]:
                    - term [ref=e140]: Area
                    - definition [ref=e141]: Graça
                    - term [ref=e142]: Price per night
                    - definition [ref=e143]: $188
                    - term [ref=e144]: Guest rating
                    - definition [ref=e145]: 9.2 / 10
                  - button "Choose Hotel Miradouro" [ref=e148]:
                    - generic [ref=e150]: Choose Hotel Miradouro
                    - status
              - listitem [ref=e151]:
                - generic [ref=e154] [cursor=pointer]:
                  - checkbox "Lumen Chiado" [ref=e155]
                  - generic [ref=e156]: Lumen Chiado
                  - generic [ref=e160]:
                    - term [ref=e161]: Area
                    - definition [ref=e162]: Chiado
                    - term [ref=e163]: Price per night
                    - definition [ref=e164]: $231
                    - term [ref=e165]: Guest rating
                    - definition [ref=e166]: 9.0 / 10
                  - button "Choose Lumen Chiado" [ref=e169]:
                    - generic [ref=e171]: Choose Lumen Chiado
                    - status
            - button "New search" [ref=e175] [cursor=pointer]:
              - generic [ref=e177]: New search
              - status
        - dialog "Inspector" [ref=e178]:
          - generic [ref=e179]:
            - heading "Inspector" [level=2] [ref=e180]
            - button "Close" [ref=e181] [cursor=pointer]
          - paragraph [ref=e182]: Hotel results · v4
          - tablist "Inspector views" [ref=e183]:
            - tab "Design" [ref=e184] [cursor=pointer]
            - tab "Checks" [ref=e185] [cursor=pointer]
            - tab "Publish" [selected] [ref=e186] [cursor=pointer]
          - tabpanel "Publish" [ref=e187]:
            - generic [ref=e188]:
              - paragraph [ref=e189]: Signed in as Ana · viewer, author, approver and publisher (as last reported), chosen in the demonstration harness.
              - generic [ref=e190]:
                - heading "This version" [level=3] [ref=e191]
                - paragraph [ref=e192]: v4 is stored on the authority with exactly this content. It can’t change; a further change needs a new draft.
                - list [ref=e193]:
                  - listitem [ref=e194]:
                    - generic [ref=e195]: v4
                    - text: Published (shown)
                  - listitem [ref=e196]:
                    - generic [ref=e197]: v3
                    - text: In the sample · not sent
                  - listitem [ref=e198]:
                    - generic [ref=e199]: v1
                    - text: In the sample · not sent
                - group [ref=e200]:
                  - generic "Technical details" [ref=e201] [cursor=pointer]
              - generic [ref=e202]:
                - heading "Approved for" [level=3] [ref=e203]
                - generic [ref=e204]:
                  - generic [ref=e205]:
                    - term [ref=e206]: A2UI 0.9.1
                    - definition [ref=e207]:
                      - text: Approved on the authority
                      - generic [ref=e208]: "· the authority’s checks: not held in this session"
                  - generic [ref=e209]:
                    - term [ref=e210]: A2UI 1.0
                    - definition [ref=e211]:
                      - text: Not approved
                      - generic [ref=e212]: "· the authority’s checks: not held in this session"
                - paragraph [ref=e213]: "Each A2UI version is approved separately. An approval on this device is not shown while connected: it is not the authority’s."
                - generic [ref=e214]:
                  - button "Approve for A2UI 1.0…" [ref=e215] [cursor=pointer]
                  - button "Withdraw approval…" [ref=e216] [cursor=pointer]
              - generic [ref=e217]:
                - heading "Published to" [level=3] [ref=e218]
                - paragraph [ref=e219]: From the authority’s publication records, read at 08:19. A record says what is published, not what an agent is offered.
                - list [ref=e220]:
                  - listitem [ref=e221]:
                    - generic [ref=e222]: Record
                    - text: Published to concierge-test for A2UI 0.9.1
                    - button "Stop publishing…" [ref=e223] [cursor=pointer]
                  - listitem [ref=e224]:
                    - generic [ref=e225]: Record
                    - text: Not published to concierge-test for A2UI 1.0
                  - listitem [ref=e226]:
                    - generic [ref=e227]: Record
                    - text: Not published to concierge-staging for A2UI 0.9.1
                  - listitem [ref=e228]:
                    - generic [ref=e229]: Record
                    - text: Not published to concierge-staging for A2UI 1.0
                - button "Publish to an agent group for A2UI 0.9.1…" [ref=e231] [cursor=pointer]
              - generic [ref=e232]:
                - heading "Confirmation step" [level=3] [ref=e233]
                - paragraph [ref=e234]: This screen commits something. Engineering reviews the confirmation step of every exact version, outside Composer, before agents may run a task with it. Every new version needs its own review, even for a wording change. Composer can’t review it, and approval doesn’t cover it.
                - paragraph [ref=e235]: Composer can’t see the reviewed list. The authority says whether this version’s confirmation step is reviewed only in its answer to an agent’s key, for a version it selects for a task.
                - button "Copy request for engineering" [ref=e236] [cursor=pointer]
              - generic [ref=e237]:
                - heading "What agents get" [level=3] [ref=e238]
                - paragraph [ref=e239]: Asked by the runner with a test key it keeps; the page never sees a key. Each answer is gathered through several requests in turn, not as one snapshot, and holds only for when it was asked. Whether an agent may start and act holds for that key only.
                - generic [ref=e240]:
                  - generic [ref=e241]:
                    - generic [ref=e242]: Agent group
                    - combobox "Agent group" [ref=e243]:
                      - option "concierge-test" [selected]
                      - option "concierge-staging"
                  - generic [ref=e244]:
                    - generic [ref=e245]: Test key
                    - combobox "Test key" [ref=e246]:
                      - option "concierge-test-full (may find, start and act)" [selected]
                      - option "concierge-test-find-only (may only find)"
                  - button "Ask now, in A2UI 0.9.1" [ref=e247] [cursor=pointer]
                - paragraph [ref=e248]: Not asked for concierge-test with this key in A2UI 0.9.1 in this session.
                - paragraph [ref=e249]:
                  - text: This shows only the tasks this version can fill.
                  - button "See every task for concierge-test in Agents" [ref=e250] [cursor=pointer]
              - group [ref=e251]:
                - generic "How a version reaches agents" [ref=e252] [cursor=pointer]
          - group [ref=e253]:
            - generic "Technical details" [ref=e254] [cursor=pointer]
        - dialog "Withdraw v4’s approval on the authority?" [ref=e255]:
          - generic [ref=e256]:
            - heading "Withdraw v4’s approval on the authority?" [level=2] [ref=e257]
            - generic [ref=e258]:
              - paragraph [ref=e259]: Local test authority (synthetic) · signed in as Ana
              - list [ref=e260]:
                - listitem [ref=e261]: It covers every A2UI version.
                - listitem [ref=e262]: Every publication of v4 ends now (1 live), and none comes back by itself.
                - listitem [ref=e263]: v4 itself doesn’t change.
                - listitem [ref=e264]: Restoring it needs the authority’s checks again, one A2UI version at a time.
              - generic [ref=e265]:
                - generic [ref=e266]: Reason (the authority requires one)
                - combobox "Reason (the authority requires one)" [active] [ref=e267]:
                  - option "Choose a reason" [selected]
                  - option "It is incorrect"
                  - option "A newer version replaces it"
                  - option "A safety problem"
                  - option "Someone asked for it"
                  - option "Another reason"
          - generic [ref=e268]:
            - button "Cancel" [ref=e269] [cursor=pointer]
            - button "Withdraw approval" [disabled] [ref=e270]
        - generic [ref=e271]: The Publish panel is open in the inspector.
```

# Test source

```ts
  10  | import { aimed } from "./confirm-dialogs";
  11  | import { chooseVersion, openSample } from "./workspace";
  12  | 
  13  | const PRODUCT = "http://127.0.0.1:4517";
  14  | const HARNESS = "http://127.0.0.1:4518";
  15  | const OUT = process.env.RV_OUT ?? "/tmp/rv-connected.jsonl";
  16  | const note = (o: Record<string, unknown>) => appendFileSync(OUT, JSON.stringify({ build: "candidate", project: "rv-local", motion: "no-preference", fonts: process.env.RV_FONTS ?? "machine", cpu: 1, ...o }) + "\n");
  17  | test.use({ actionTimeout: 15_000, contextOptions: { reducedMotion: "no-preference" } });
  18  | 
  19  | const held = async (request: APIRequestContext) => {
  20  |   const get = async (path: string) => (await (await request.get(`${PRODUCT}/runner/v1/${path}`, { headers: { "X-Composer-Runner": "1" } })).json()).result;
  21  |   return JSON.stringify([await get("authority"), await get("publications")], (k, v) => (/^(readAt|now|asOf|expiresAt|requestId)$/.test(k) ? undefined : v));
  22  | };
  23  | async function connected(page: Page, size: string, composition: string, version: number) {
  24  |   const [width, height] = size.split("x").map(Number);
  25  |   await page.setViewportSize({ width: width!, height: height! });
  26  |   await page.addInitScript(() => localStorage.setItem("composer.experimental.workspace.onboarding", JSON.stringify({ schema: "composer.experimental.workspace/onboarding", version: 1, data: { dismissed: true } })));
  27  |   await page.goto("/");
  28  |   await openSample(page);
  29  |   const status = page.getByTestId("version-status");
  30  |   const quiet = () => expect.poll(async () => /loading|Asking/.test(`${await status.getAttribute("data-standing")} ${await status.textContent()}`), { timeout: 60_000 }).toBe(false);
  31  |   await quiet();
  32  |   const item = page.getByTestId(`library-item-${composition}`);
  33  |   if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  34  |   if (!(await item.isVisible())) await page.getByTestId("toggle-library").click();
  35  |   await item.click();
  36  |   await quiet();
  37  |   await chooseVersion(page, version);
  38  |   await quiet();
  39  |   if (!(await page.getByTestId("tabpanel-publish").isVisible())) await status.click();
  40  |   await expect(page.getByTestId("connected-panel")).toBeVisible();
  41  |   await frames(page, 4);
  42  | }
  43  | /** Every request that asks the authority to change something, with its body. */
  44  | const writes = (page: Page) => {
  45  |   const sent: Array<{ what: string; body: string | null }> = [];
  46  |   page.on("request", (r) => {
  47  |     const { pathname } = new URL(r.url());
  48  |     if (pathname.startsWith("/runner/v1/") && r.method() !== "GET" && !/\/(observations|validations)$/.test(pathname)) sent.push({ what: `${r.method()} ${pathname}`, body: r.postData() });
  49  |   });
  50  |   return sent;
  51  | };
  52  | const id = (t: string) => `[data-testid="${t}"]`;
  53  | const KINDS: Record<string, { opener: string; first?: (p: Page) => Promise<void>; path: RegExp }> = {
  54  |   approve: { opener: id("authority-approve-1.0"), path: /\/definitions\/hotel-results\/4\/approvals$/ },
  55  |   publish: { opener: id("authority-publish"), path: /\/publications$/, first: async (p) => void (await p.getByTestId("publish-group").selectOption("concierge-staging")) },
  56  |   stop: { opener: id("stop-concierge-test-0.9.1"), path: /\/publications\/[^/]+$/ },
  57  |   withdraw: { opener: id("authority-withdraw"), path: /\/definitions\/hotel-results\/4\/withdrawals$/, first: async (p) => void (await p.getByTestId("withdraw-reason").selectOption("incorrect")) },
  58  | };
  59  | const [DIALOG, ACT, SAFE] = [id("connected-dialog"), id("connected-confirm"), id("connected-cancel")];
  60  | 
  61  | const frames = (page: Page, n = 3) => page.evaluate((k) => new Promise<void>((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
  62  | const box = (page: Page, q: string) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, q);
  63  | const view = (page: Page) => page.evaluate(() => { const v = window.visualViewport!; return { ox: v.offsetLeft, oy: v.offsetTop, w: v.width, h: v.height, px: v.pageLeft, py: v.pageTop }; });
  64  | const within = (b: { left: number; right: number; top: number; bottom: number }, v: { ox: number; oy: number; w: number; h: number }) => b.left >= v.ox - 0.5 && b.right <= v.ox + v.w + 0.5 && b.top >= v.oy - 0.5 && b.bottom <= v.oy + v.h + 0.5;
  65  | async function instrument(page: Page) {
  66  |   await page.evaluate(() => {
  67  |     const w = window as any;
  68  |     w.rv = { clicks: [] as string[], min: null as any, stop: () => {} };
  69  |     document.addEventListener("click", (e) => { const c = (e.target as Element).closest("button, a, input, select, textarea, summary, label, [role=menuitem], [role=tab]"); w.rv.clicks.push(!c ? "-" : (c.getAttribute("data-testid") ?? (c.textContent ?? "").trim().slice(0, 30))); }, true);
  70  |     w.rv.watch = (acting: string, p: { left: number; right: number; top: number; bottom: number }) => {
  71  |       w.rv.stop();
  72  |       w.rv.min = null;
  73  |       let on = true;
  74  |       const at = () => {
  75  |         const e = document.querySelector(acting);
  76  |         if (!on || !e) return;
  77  |         const r = e.getBoundingClientRect();
  78  |         const sep = Math.max(Math.max(p.left - r.right, r.left - p.right), Math.max(p.top - r.bottom, r.top - p.bottom));
  79  |         if (w.rv.min === null || sep < w.rv.min) w.rv.min = sep;
  80  |       };
  81  |       const mo = new MutationObserver(at);
  82  |       mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true });
  83  |       const frame = () => on && (at(), requestAnimationFrame(frame));
  84  |       requestAnimationFrame(frame);
  85  |       w.rv.stop = () => { on = false; mo.disconnect(); };
  86  |     };
  87  |   });
  88  | }
  89  | const clicks = (page: Page) => page.evaluate(() => (window as any).rv.clicks.splice(0) as string[]);
  90  | const least = (page: Page) => page.evaluate(() => { const w = window as any; w.rv.stop(); return w.rv.min as number | null; });
  91  | async function tap(page: Page, cdp: CDPSession, x: number, y: number, n: number, gap: number, radius = 16) {
  92  |   const down = () => cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, radiusX: radius, radiusY: radius, force: 1, id: 7 }] });
  93  |   const up = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  94  |   if (!gap) return void (await Promise.all(Array.from({ length: n }, () => [down(), up()]).flat()));
  95  |   for (let i = 0; i < n; i++) { if (i) await page.waitForTimeout(gap); await down(); await up(); }
  96  | }
  97  | async function bring(page: Page, q: string, down: number) {
  98  |   await page.evaluate(([s, f]) => {
  99  |     const e = document.querySelector(s as string)!;
  100 |     let p = e.parentElement;
  101 |     while (p && !(p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
  102 |     const root = !p || p === document.body || p === document.documentElement;
  103 |     const b = root ? { top: 0, bottom: innerHeight } : p!.getBoundingClientRect();
  104 |     const r = e.getBoundingClientRect();
  105 |     const by = r.top - (Math.max(0, b.top) + (f as number) * (Math.min(innerHeight, b.bottom) - Math.max(0, b.top) - r.height));
  106 |     if (root) scrollBy({ top: by, behavior: "instant" as ScrollBehavior }); else p!.scrollTop += by;
  107 |   }, [q, down] as const);
  108 |   await frames(page, 2);
  109 | }
> 110 | const cancel = async (page: Page) => { if (await page.locator(DIALOG).count()) await page.keyboard.press("Escape"); await expect(page.locator(DIALOG)).toHaveCount(0); await frames(page, 3); };
      |                                                                                                                                                        ^ Error: expect(locator).toHaveCount(expected) failed
  111 | 
  112 | test.beforeEach(async ({ request }) => {
  113 |   const r = await request.post(`${HARNESS}/harness/v1/reset`, { headers: { "X-Composer-Harness": "1", Origin: HARNESS }, data: {} });
  114 |   expect(r.status()).toBe(200);
  115 | });
  116 | test.use({ hasTouch: true });
  117 | 
  118 | /** One case: the control pressed again and again at several places, in the stated condition; then, once, the acting button pressed six times. */
  119 | const CASES: Array<{ p: string; label: string; size: string; pinch: number; spacing?: string; cpu?: number }> = [
  120 |   { p: "C1", label: "pinched to 2", size: "390x844", pinch: 2 },
  121 |   { p: "C1", label: "pinched to 3", size: "390x844", pinch: 3 },
  122 |   { p: "C2", label: "letters 1.2 px further apart", size: "390x844", pinch: 1, spacing: "1.2px" },
  123 |   { p: "C3", label: "processor slowed four times", size: "390x844", pinch: 1, cpu: 4 },
  124 | ];
  125 | const ONLY = process.env.RV_ONLY;
  126 | for (const c of CASES.filter((x) => !ONLY || ONLY.includes(x.p)))
  127 |   for (const [kind, k] of Object.entries(KINDS))
  128 |     test(`${c.p} ${kind} ${c.size} ${c.label}`, async ({ page, request }) => {
  129 |       test.setTimeout(300_000);
  130 |       const sent = writes(page);
  131 |       await connected(page, c.size, "hotel-results", 4);
  132 |       const before = await held(request);
  133 |       const cdp = await page.context().newCDPSession(page);
  134 |       if (c.spacing) await page.addStyleTag({ content: `* { letter-spacing: ${c.spacing} !important; }` });
  135 |       if (c.cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: c.cpu });
  136 |       await instrument(page);
  137 |       if (c.pinch > 1) await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: c.pinch });
  138 |       await frames(page, 3);
  139 |       const rows: unknown[] = [];
  140 |       let i = 0;
  141 |       const places: Array<[number, number, number, number]> = c.pinch > 1 ? [[0.2, 0.2, 0, 0], [0.5, 0.5, 0, 0], [0.8, 0.8, 0, 0], [0.2, 0.8, 0, 0]] : [[0, 0.15, 0, 0], [0, 0.5, 0, 0], [0, 0.85, 0, 0], [0, 0.5, -1, 0], [0, 0.5, 1, 0], [0, 0.5, 0, 1]];
  142 |       for (const [across, down, ex, ey] of places) {
  143 |         if (c.pinch > 1) await aimed(page, k.opener, across, down);
  144 |         else await bring(page, k.opener, down);
  145 |         const p = await box(page, k.opener);
  146 |         const v0 = await view(page);
  147 |         if (!p) { rows.push({ across, down, skipped: "no opener" }); continue; }
  148 |         // The middle; or 1 px inside its left or right edge; or 1 px inside its foot.
  149 |         const [x, y] = [(ex < 0 ? p.left + 1 : ex > 0 ? p.right - 1 : (p.left + p.right) / 2) - v0.ox, (ey > 0 ? p.bottom - 1 : (p.top + p.bottom) / 2) - v0.oy];
  150 |         if (x < 3 || y < 3 || x > v0.w - 3 || y > v0.h - 3 || !(await page.evaluate(([s, a, b]) => !!document.elementFromPoint(a as number, b as number)?.closest(s as string), [k.opener, x + v0.ox, y + v0.oy] as const))) { rows.push({ across, down, skipped: "not in what is seen, or covered" }); continue; }
  151 |         const [n, gap] = [[2, 3, 6][i % 3]!, [0, 20, 40, 90, 150, 350][i % 6]!];
  152 |         i++;
  153 |         await clicks(page);
  154 |         await page.evaluate(([a, b]) => (window as any).rv.watch(a, b), [ACT, p] as const);
  155 |         await tap(page, cdp, x, y, n, gap, 16 / c.pinch);
  156 |         await frames(page, 4);
  157 |         await page.waitForTimeout(c.cpu ? 400 : 100);
  158 |         const got = await clicks(page);
  159 |         const sep = await least(page);
  160 |         const asked = (await page.locator(DIALOG).count()) > 0;
  161 |         const v1 = await view(page);
  162 |         const row: Record<string, unknown> = { across, down, edge: [ex, ey], n, gap, asked, clicks: got, sep: sep === null ? null : Math.round(sep * 100) / 100, writes: sent.length, moved: Math.round((Math.abs(v1.ox - v0.ox) + Math.abs(v1.oy - v0.oy) + Math.abs(v1.px - v0.px) + Math.abs(v1.py - v0.py)) * 10) / 10 };
  163 |         if (asked) {
  164 |           const [a, s] = [(await box(page, ACT))!, (await box(page, SAFE))!];
  165 |           row.actingSeen = within(a, v1);
  166 |           row.safeSeen = within(s, v1);
  167 |           row.where = await page.evaluate((q) => { const e = document.querySelector(`${q} .cf__where`) as HTMLElement | null; return e && !e.hidden ? e.textContent : null; }, DIALOG);
  168 |           row.actDisabled = await page.locator(ACT).isDisabled();
  169 |         }
  170 |         rows.push(row);
  171 |         if (sent.length) break;
  172 |         await cancel(page);
  173 |       }
  174 |       const unchanged = (await held(request)) === before;
  175 |       // Then aimed at: the acting button pressed six times asks the authority once.
  176 |       let once: Record<string, unknown> = {};
  177 |       if (!sent.length) {
  178 |         if (c.pinch > 1) await aimed(page, k.opener, 0.5, 0.5); else await bring(page, k.opener, 0.5);
  179 |         const p = (await box(page, k.opener))!;
  180 |         const v = await view(page);
  181 |         await tap(page, cdp, (p.left + p.right) / 2 - v.ox, (p.top + p.bottom) / 2 - v.oy, 1, 0, 16 / c.pinch);
  182 |         await expect(page.locator(DIALOG)).toHaveCount(1);
  183 |         await frames(page, 3);
  184 |         if (kind === "withdraw") {
  185 |           // No reason, no withdrawal: six taps on the acting button while it is not ready.
  186 |           const a0 = (await box(page, ACT))!;
  187 |           const v0 = await view(page);
  188 |           const disabled = await page.locator(ACT).isDisabled();
  189 |           if (within(a0, v0)) await tap(page, cdp, (a0.left + a0.right) / 2 - v0.ox, (a0.top + a0.bottom) / 2 - v0.oy, 6, 40, 16 / c.pinch);
  190 |           await page.locator(ACT).evaluate((e) => (e as HTMLElement).click());
  191 |           await page.waitForTimeout(300);
  192 |           once.withoutReason = { disabled, writes: sent.length, stillOpen: (await page.locator(DIALOG).count()) > 0 };
  193 |         }
  194 |         await k.first?.(page);
  195 |         await frames(page, 3);
  196 |         once.enabled = await page.locator(ACT).isEnabled();
  197 |         await page.locator(ACT).scrollIntoViewIfNeeded();
  198 |         const a = (await box(page, ACT))!;
  199 |         const v2 = await view(page);
  200 |         await clicks(page);
  201 |         await tap(page, cdp, (a.left + a.right) / 2 - v2.ox, (a.top + a.bottom) / 2 - v2.oy, 6, i % 2 ? 0 : 60, 16 / c.pinch);
  202 |         await expect(page.locator(DIALOG)).toHaveCount(0, { timeout: 60_000 });
  203 |         await page.waitForTimeout(c.cpu ? 1500 : 600);
  204 |         for (let j = 0; j < 4; j++) await tap(page, cdp, (a.left + a.right) / 2 - v2.ox, (a.top + a.bottom) / 2 - v2.oy, 1, 0, 16 / c.pinch);
  205 |         await page.waitForTimeout(500);
  206 |         once = { ...once, clicks: await clicks(page), writes: sent.map((s) => s.what), pathOk: sent.length === 1 && k.path.test(sent[0]!.what.split(" ")[1]!), body: sent[0]?.body?.slice(0, 200) ?? null, said: ((await page.getByTestId("authoring-notice").textContent().catch(() => null)) ?? "").slice(0, 90), heldChanged: (await held(request)) !== before, dialogAgain: (await page.locator("dialog[open]").count()) > 0 };
  207 |       }
  208 |       note({ p: c.p, kind, size: c.size, label: c.label, rows, writesWhileAsking: rows.length ? (rows.at(-1) as any).writes ?? 0 : 0, authorityUnchangedWhileAsking: unchanged, once });
  209 |     });
  210 | 
```