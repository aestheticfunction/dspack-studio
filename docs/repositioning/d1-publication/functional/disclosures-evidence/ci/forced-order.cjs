// The usefulness-sheet spec's rater test, with the sheet's screens standing in a chosen order instead of a drawn one.
//
//   node <this file> <spec file> [extra playwright arguments]          (from the repository's root)
//
// A copy of the spec is written to e2e/, run and removed. The copy differs from the spec only in what puts it in an
// order: the screens are sorted by the build that made each (the same on every run; their codes and order are drawn).
// The third and the last place are where the spec reads the sheet's message, so both are set: the screen under test
// stands in one, and a screen that holds no Spinner in the other (a swap alone left that place to whatever sorted there,
// and one of the two screens with a spinner sorts last). The rater test is repeated for each screen in each place.
// Its body and assertions, the 30 s test timeout, the 5 s assertion timeout and no retries are as the exhibit suite has
// them. Each edit must apply exactly once, or nothing runs.
const { execFileSync, spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");

const [specFile, ...rest] = process.argv.slice(2);
const root = process.cwd();
const COPY = "zz-usefulness-forced.spec.ts";
let spec = readFileSync(specFile, "utf8");
const edit = (from, to) => {
  if (spec.split(from).length !== 2) throw new Error(`not exactly once in the spec: ${from}`);
  spec = spec.replace(from, () => to);
};
edit(
  'test.describe.configure({ mode: "serial" });',
  `test.describe.configure({ mode: "parallel" });
/** Where screen \`nth\` of the builds, sorted, is put. */
let forced = { nth: 0, at: "third" };
const MATRIX = Array.from({ length: 24 }, (_, nth) => ["third", "last"].map((at) => [nth, at] as const)).flat();
// One worker's sheet takes one set of ratings; each repetition starts without the last one's.
test.beforeEach(() => rmSync(join(out, "stage-b", "usefulness-ratings.json"), { force: true }));`,
);
edit(
  '  await page.goto(`file://${join(out, "stage-b", "usefulness", "index.html")}`);',
  `  const key = JSON.parse(readFileSync(join(out, "stage-b", "usefulness-key.json"), "utf8")) as { codes: Record<string, { build: string }> };
  const builds = Object.fromEntries(Object.entries(key.codes).map(([code, k]) => [code, k.build]));
  console.log(\`screen \${forced.nth} is build \${Object.values(builds).sort()[forced.nth]}, standing \${forced.at}\`);
  await page.addInitScript(
    ([builds, nth, at]) => {
      let sheet: { cases: Array<{ code: string; screen: unknown; before?: unknown }> };
      Object.defineProperty(window, "SHEET", {
        configurable: true,
        get: () => sheet,
        set: (v: typeof sheet) => {
          const sorted = [...v.cases].sort((a, b) => (builds[a.code]! < builds[b.code]! ? -1 : 1));
          if (sorted.length !== 24) throw new Error(\`the sheet has \${sorted.length} screens, not 24\`);
          const wanted = sorted[nth]!;
          const plain = sorted[nth === 0 ? 1 : 0]!;
          if (JSON.stringify([plain.screen, plain.before ?? null]).includes('"Spinner"')) throw new Error("the other place's screen holds a Spinner");
          const order = sorted.filter((c) => c !== wanted && c !== plain);
          const [third, last] = at === "third" ? [wanted, plain] : [plain, wanted];
          order.splice(2, 0, third);
          order.push(last);
          v.cases.splice(0, 24, ...order);
          sheet = v;
        },
      });
    },
    [builds, forced.nth, forced.at] as const,
  );
  await page.goto(\`file://\${join(out, "stage-b", "usefulness", "index.html")}\`);`,
);
edit(
  `test("a rater goes through it, and the harness accepts what it saves", async ({ page }) => {
  await open(page);`,
  `for (const [nth, at] of MATRIX) test(\`rater: screen \${nth} stands \${at}\`, async ({ page }) => {
  forced = { nth, at };
  await open(page);`,
);

const config = join(mkdtempSync(join(tmpdir(), "forced-order-")), "forced.config.cjs");
writeFileSync(config, `module.exports = { testDir: ${JSON.stringify(resolve(root, "e2e"))}, testMatch: ${JSON.stringify(COPY)}, timeout: 30_000, retries: 0, workers: 4, reporter: "list" };\n`);
const copy = join(root, "e2e", COPY);
writeFileSync(copy, spec, { flag: "wx" });
let status;
try {
  execFileSync("pnpm", ["--filter", "@dspack-studio/shadcn-renderers", "--filter", "@dspack-studio/shadcn-form-renderers", "build:css"], { cwd: join(root, "apps/composer"), stdio: "pipe" });
  status = spawnSync("pnpm", ["exec", "playwright", "test", "--config", config, "--trace", "off", "-g", "rater:", ...rest], { cwd: root, stdio: "inherit" }).status;
} finally {
  rmSync(copy, { force: true });
}
process.exit(status ?? 1);
