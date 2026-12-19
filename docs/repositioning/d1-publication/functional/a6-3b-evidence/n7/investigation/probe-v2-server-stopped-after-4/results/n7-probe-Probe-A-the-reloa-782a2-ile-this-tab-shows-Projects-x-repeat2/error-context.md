# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: n7-probe.spec.ts >> Probe A: the reloaded tab's own look is slow (2 s) while this tab shows Projects
- Location: ../../../tmp/claude-0/s/011906504873/scratchpad/pw/n7-probe.spec.ts:193:1

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByTestId('app-bar')
Expected: "true"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for getByTestId('app-bar')

```

```yaml
- 'heading "Application error: a client-side exception has occurred while loading localhost (see the browser console for more information)." [level=2]'
```

# Test source

```ts
  37  |     locks.request = (name: unknown, a: unknown, b?: unknown) => {
  38  |       const opts = (typeof a === "function" ? {} : (a ?? {})) as { ifAvailable?: boolean };
  39  |       const cb = (typeof a === "function" ? a : b) as (lock: unknown) => unknown;
  40  |       const seq = Math.random().toString(36).slice(2, 7);
  41  |       log({ ev: "request", name, ifAvailable: !!opts.ifAvailable, seq });
  42  |       const wrapped = (lock: unknown) => {
  43  |         log({ ev: lock ? "granted" : "not-granted", name, seq });
  44  |         let r: unknown;
  45  |         try {
  46  |           r = cb(lock);
  47  |         } catch (e) {
  48  |           log({ ev: "callback-ended", name, seq });
  49  |           throw e;
  50  |         }
  51  |         Promise.resolve(r)
  52  |           .finally(() => log({ ev: "callback-ended", name, seq }))
  53  |           .catch(() => {});
  54  |         return r;
  55  |       };
  56  |       return typeof a === "function" ? orig(name, wrapped) : orig(name, a, wrapped);
  57  |     };
  58  |   }
  59  |   const set = Storage.prototype.setItem;
  60  |   const remove = Storage.prototype.removeItem;
  61  |   const watched = (k: string) => k === "composer.projects.v1" || /\.restoring$/.test(k);
  62  |   Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
  63  |     if (this === localStorage && watched(k)) {
  64  |       let detail: unknown;
  65  |       try {
  66  |         const parsed = JSON.parse(v);
  67  |         detail = k === "composer.projects.v1" ? (parsed as Array<{ id: string }>).map((p) => p.id) : parsed.data?.stage;
  68  |       } catch {
  69  |         detail = "unparsed";
  70  |       }
  71  |       log({ ev: "set", key: k, detail });
  72  |     }
  73  |     return set.call(this, k, v);
  74  |   };
  75  |   Storage.prototype.removeItem = function (this: Storage, k: string) {
  76  |     if (this === localStorage && watched(k)) log({ ev: "remove", key: k });
  77  |     return remove.call(this, k);
  78  |   };
  79  |   addEventListener("pagehide", () => log({ ev: "pagehide" }));
  80  |   log({ ev: "boot", href: location.href });
  81  | }
  82  | 
  83  | const mark = (p: Page, what: string) => p.evaluate((w) => (window as unknown as { __mark: (s: string) => void }).__mark(w), what);
  84  | const docOf = (p: Page) => p.evaluate(() => (window as unknown as { __docId: string }).__docId);
  85  | 
  86  | async function second(context: BrowserContext): Promise<Page> {
  87  |   const page = await context.newPage();
  88  |   await start(page, { blocks: true });
  89  |   await toProjects(page);
  90  |   return page;
  91  | }
  92  | async function holdBeforeStaged(page: Page) {
  93  |   await page.evaluate(() => {
  94  |     const w = window as unknown as Record<string, any>;
  95  |     const known = new Set(Object.keys(localStorage).filter((k) => k.endsWith(".restoring")));
  96  |     const digest = crypto.subtle.digest.bind(crypto.subtle);
  97  |     w.__gate = new Promise((open) => (w.__open = open));
  98  |     w.__held = false;
  99  |     crypto.subtle.digest = (async (...args: Parameters<SubtleCrypto["digest"]>) => {
  100 |       if (Object.keys(localStorage).some((k) => k.endsWith(".restoring") && !known.has(k))) {
  101 |         w.__held = true;
  102 |         await w.__gate;
  103 |       }
  104 |       return digest(...args);
  105 |     }) as SubtleCrypto["digest"];
  106 |   });
  107 | }
  108 | const held = (page: Page) => expect.poll(() => page.evaluate(() => (window as unknown as { __held: boolean }).__held), { timeout: 30_000 }).toBe(true);
  109 | const hold = (page: Page, name: string) =>
  110 |   page.evaluate(
  111 |     (n) =>
  112 |       new Promise<void>((granted) => {
  113 |         void navigator.locks.request(n, () => {
  114 |           granted();
  115 |           return new Promise<void>((free) => ((window as unknown as Record<string, unknown>).__free = free));
  116 |         });
  117 |       }),
  118 |     name,
  119 |   );
  120 | const free = (page: Page) => page.evaluate(() => (window as unknown as { __free: () => void }).__free());
  121 | const journalOf = async (page: Page, id: string) => {
  122 |   const text = (await local(page))[`${WORKSPACE}project.${id}.restoring`];
  123 |   return text ? (JSON.parse(text) as { data: { stage: string } }).data : null;
  124 | };
  125 | const newJournal = async (page: Page, before: string[]) => {
  126 |   let id = "";
  127 |   await expect
  128 |     .poll(async () => {
  129 |       id = newIds(before, (await storedKeys(page)).filter((k) => k.endsWith(".restoring")))[0] ?? "";
  130 |       return id;
  131 |     }, { timeout: 30_000 })
  132 |     .not.toBe("");
  133 |   return id;
  134 | };
  135 | async function reshow(page: Page) {
  136 |   await page.reload();
> 137 |   await expect(page.getByTestId("app-bar")).toHaveAttribute("data-settled", "true");
      |                                             ^ Error: expect(locator).toHaveAttribute(expected) failed
  138 |   await toProjects(page);
  139 | }
  140 | const rowsOf = (p: Page) => p.locator('[data-testid^="restore-row-"]').evaluateAll((els) => els.map((e) => ({ kind: e.getAttribute("data-testid"), id: e.getAttribute("data-id") })));
  141 | 
  142 | 
  143 | /** In a document whose tab's sessionStorage has n7probe = ms: its first ifAvailable look at a restore lock runs its callback ms later. */
  144 | function slowFirstLook() {
  145 |   const ms = Number(sessionStorage.getItem("n7probe") || 0);
  146 |   const locks = (navigator as unknown as { locks?: { request: (...a: unknown[]) => Promise<unknown> } }).locks;
  147 |   if (!ms || !locks) return;
  148 |   const orig = locks.request.bind(locks);
  149 |   let done = false;
  150 |   locks.request = (name: unknown, a: unknown, b?: unknown) => {
  151 |     if (!done && typeof name === "string" && name.startsWith("composer.experimental.restore.") && a && typeof a === "object" && (a as { ifAvailable?: boolean }).ifAvailable) {
  152 |       done = true;
  153 |       const cb = b as (lock: unknown) => unknown;
  154 |       return orig(name, a, async (lock: unknown) => {
  155 |         if (lock) await new Promise((r) => setTimeout(r, ms));
  156 |         return cb(lock);
  157 |       });
  158 |     }
  159 |     return orig(name, a, b);
  160 |   };
  161 | }
  162 | 
  163 | async function upToStaged(page: Page, context: BrowserContext, log: Array<Record<string, unknown>>) {
  164 |   await context.addInitScript(observe);
  165 |   await context.addInitScript(slowFirstLook);
  166 |   context.on("console", (m) => {
  167 |     const t = m.text();
  168 |     if (t.startsWith("LOCKLOG ")) log.push(JSON.parse(t.slice(8)));
  169 |   });
  170 |   const pilot = await seededCopy(page, NAME);
  171 |   const b = await second(context);
  172 |   await hold(page, PROJECTS_KEY);
  173 |   const before = await storedKeys(page);
  174 |   await restoreThroughChooser(b, asUpload(NAME, pilot.text));
  175 |   const staged = await newJournal(page, before);
  176 |   await expect.poll(async () => (await journalOf(page, staged))?.stage, { timeout: 30_000 }).toBe("staged");
  177 |   return { b, staged };
  178 | }
  179 | async function state(page: Page, b: Page, staged: string) {
  180 |   return {
  181 |     journal: (await journalOf(page, staged))?.stage ?? null,
  182 |     listed: (await listedIds(page)).includes(staged),
  183 |     contentIntact: JSON.stringify((await keysOf(page, staged)).filter((k) => !k.endsWith(".restoring"))) === JSON.stringify(contentOf(staged)),
  184 |     pageRows: await rowsOf(page),
  185 |     bRows: await rowsOf(b),
  186 |   };
  187 | }
  188 | const looksAt = (log: Array<Record<string, unknown>>, staged: string, from: number) =>
  189 |   log.filter((e) => e.name === `composer.experimental.restore.${staged}` && (e.t as number) >= from && e.ev !== "request").map((e) => `${e.doc}:${e.ev}@${Math.round((e.t as number) - from)}`);
  190 | const rowWithin5s = (page: Page, staged: string) =>
  191 |   expect(page.getByTestId("restore-row-did-not-finish")).toHaveAttribute("data-id", staged, { timeout: 5_000 }).then(() => true, () => false);
  192 | 
  193 | test("Probe A: the reloaded tab's own look is slow (2 s) while this tab shows Projects", async ({ page, context }) => {
  194 |   test.setTimeout(300_000);
  195 |   const log: Array<Record<string, unknown>> = [];
  196 |   const { b, staged } = await upToStaged(page, context, log);
  197 |   await b.evaluate(() => sessionStorage.setItem("n7probe", "2000"));
  198 |   const from = log.at(-1)!.t as number;
  199 |   await b.reload();
  200 |   const bDoc = await docOf(b);
  201 |   const bLooked = await expect.poll(() => log.some((e) => e.doc === bDoc && e.name === `composer.experimental.restore.${staged}` && e.ev === "granted"), { timeout: 10_000 }).toBe(true).then(() => true, () => false);
  202 |   const bOnProjects = await b.getByTestId("import-project").isVisible();
  203 |   await free(page);
  204 |   await reshow(page);
  205 |   const found = await rowWithin5s(page, staged);
  206 |   const after = await state(page, b, staged);
  207 |   const pageDocs = await docOf(page);
  208 |   await reshow(page);
  209 |   const nextShowing = await rowWithin5s(page, staged);
  210 |   const result = { probe: "A", precondition: { bLooked, bOnProjects }, rowWithinTheTests5s: found, ...after, nextShowingRow: nextShowing, pageDoc: pageDocs, bDoc: await docOf(b), looks: looksAt(log, staged, from) };
  211 |   appendFileSync(OUT, JSON.stringify(result) + "\n");
  212 |   test.info().annotations.push({ type: "probe", description: JSON.stringify(result) });
  213 | });
  214 | 
  215 | test("Probe B: this tab's first look is slow (1.5 s) when its second look, after the Projects click, asks", async ({ page, context }) => {
  216 |   test.setTimeout(300_000);
  217 |   const log: Array<Record<string, unknown>> = [];
  218 |   const { b, staged } = await upToStaged(page, context, log);
  219 |   const from = log.at(-1)!.t as number;
  220 |   await b.reload();
  221 |   // Let the reloaded tab's own look finish first, so that only this tab's two looks meet.
  222 |   await expect.poll(() => log.filter((e) => e.name === `composer.experimental.restore.${staged}` && e.ev === "callback-ended" && (e.t as number) >= from).length, { timeout: 30_000 }).toBeGreaterThan(0);
  223 |   await free(page);
  224 |   await page.evaluate(() => sessionStorage.setItem("n7probe", "1500"));
  225 |   await reshow(page);
  226 |   await page.evaluate(() => sessionStorage.removeItem("n7probe"));
  227 |   const found = await rowWithin5s(page, staged);
  228 |   const after = await state(page, b, staged);
  229 |   const pageDoc = await docOf(page);
  230 |   await reshow(page);
  231 |   const nextShowing = await rowWithin5s(page, staged);
  232 |   const thisTabLooks = log.filter((e) => e.doc === pageDoc && e.name === `composer.experimental.restore.${staged}` && e.ev === "request").length;
  233 |   const result = { probe: "B", precondition: { thisTabLooks }, rowWithinTheTests5s: found, ...after, nextShowingRow: nextShowing, pageDoc, bDoc: await docOf(b), looks: looksAt(log, staged, from) };
  234 |   appendFileSync(OUT, JSON.stringify(result) + "\n");
  235 |   test.info().annotations.push({ type: "probe", description: JSON.stringify(result) });
  236 | });
  237 | 
```