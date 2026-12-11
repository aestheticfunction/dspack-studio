/**
 * V6 close (D4): Composer's experimental artifact with a synthetic model, for the manual Safari and VoiceOver checks
 * (docs/repositioning/d1-publication/v6/V6-SAFARI.md and V6-VOICEOVER.md).
 *
 * It serves apps/composer/out-experimental on 127.0.0.1 only, and answers the two routes Build asks a hosted model
 * through, as the browser tests' stub does (e2e/composer-v6-close.spec.ts):
 *
 * - GET /api/models offers Example replay and the hosted model;
 * - POST /api/propose answers a plan, or a draft taken from shadcn/ui's packaged examples.
 *
 * Nothing leaves the machine: no model is called and no key is read. Every other /api/ route answers 503, as on a
 * static deploy. Each draft waits DRAFT_MS (4000 by default), so a person can type, open the Inspector or move focus
 * while it is being made. DRAFTS names the drafts given in turn, cycling:
 *
 * - good: the expense report form;
 * - other: notification preferences;
 * - refused: the expense report form with its submit button's text removed, which shadcn/ui's rules refuse.
 *
 *   pnpm --filter composer build:experimental
 *   node e2e/manual/serve-synthetic-model.mjs
 *   DRAFTS=refused,good DRAFT_MS=6000 PORT=3316 node e2e/manual/serve-synthetic-model.mjs
 */
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "..", "..", "apps", "composer", "out-experimental");
if (!existsSync(join(root, "index.html"))) {
  console.error(`serve-synthetic-model: ${root}/index.html is missing; run pnpm --filter composer build:experimental first`);
  process.exit(1);
}
const port = Number(process.env.PORT ?? 3316);
const draftMs = Math.max(0, Number(process.env.DRAFT_MS ?? 4000));
const drafts = (process.env.DRAFTS ?? "good,other").split(",").map((d) => d.trim());
for (const d of drafts)
  if (!["good", "other", "refused"].includes(d)) {
    console.error(`serve-synthetic-model: DRAFTS takes good, other and refused, not "${d}"`);
    process.exit(1);
  }

const contract = JSON.parse(readFileSync(join(here, "..", "..", "packages", "contracts", "shadcn-v3.dspack.json"), "utf8"));
const surfaceOf = (id) => structuredClone(contract.examples.find((e) => e.id === id).surface);
const SURFACES = {
  good: () => surfaceOf("ex.expense-report-form"),
  other: () => surfaceOf("ex.notification-preferences"),
  refused: () => {
    const surface = surfaceOf("ex.expense-report-form");
    delete surface.root.children.at(-1).text;
    return surface;
  },
};
let turn = 0;

const reply = (json) => ({
  json,
  raw: JSON.stringify(json),
  model: "synthetic",
  usage: { inputTokens: 0, outputTokens: 0 },
  calls: [{ inputTokens: 0, outputTokens: 0, outcome: "ok", durationMs: draftMs }],
});
const PLAN = { intent: "structured-input", feasible: true, restated: "A structured-input surface.", reason: "it fits", block: null, blockReason: "nothing fits" };

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2" };
const json = (res, status, body) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
const bodyOf = (req) =>
  new Promise((resolve) => {
    let text = "";
    req.on("data", (chunk) => (text += chunk));
    req.on("end", () => resolve(text));
  });

createServer(async (req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  try {
    if (path === "/api/models") return json(res, 200, { models: ["scripted", "hosted-ai"] });
    if (path === "/api/propose" && req.method === "POST") {
      const body = JSON.parse((await bodyOf(req)) || "{}");
      const generation = !!body.jsonSchema && typeof body.jsonSchema === "object" && "$defs" in body.jsonSchema;
      if (!generation) return json(res, 200, reply(PLAN));
      const which = drafts[turn++ % drafts.length];
      await new Promise((resolve) => setTimeout(resolve, draftMs));
      console.log(`draft ${turn}: ${which}`);
      return json(res, 200, reply(SURFACES[which]()));
    }
    if (path.startsWith("/api/")) return json(res, 503, { error: "unavailable" });
    let file = normalize(decodeURIComponent(path)).replace(/^([/\\])+/, "");
    if (file.split(/[/\\]/).includes("..")) return res.writeHead(404).end("not found");
    if (file === "" || file.endsWith("/")) file += "index.html";
    let bytes;
    try {
      bytes = await readFile(join(root, file));
    } catch {
      bytes = await readFile(join(root, `${file}.html`)).catch(() => readFile(join(root, "index.html")));
    }
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" }).end(bytes);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Composer (experimental) with a synthetic model on http://127.0.0.1:${port}; drafts ${drafts.join(", ")}, ${draftMs} ms each`));
