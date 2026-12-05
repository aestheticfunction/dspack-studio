/**
 * The local demonstration runner (D1.1b, PD4), within PUBLICATION.md §6:
 *
 *   1. Two HTTP servers, each bound to 127.0.0.1 explicitly: the product (the local-only Composer artifact and the
 *      runner's API, same origin) and the harness (the demonstration's chrome, outside the product frame). Every
 *      request's Host must name the server it reached; the API's Origin, when sent, must be the product's own.
 *   2. The API forwards only the entries in allowlist.ts, each to one authority route in the demonstration's project.
 *   3. No agent route is forwarded. One runner operation asks discovery and the task checks with a key it holds.
 *   4. Keys and the issuer's signing key stay in this process. Every response the product server sends is scanned for
 *      them, and refused if one appears.
 *   5. Every start, and every reset, seeds a new demonstration in a new temporary directory.
 *   6. The page makes same-origin relative requests only; nothing here tells it an address.
 *   8. The test person is chosen in the harness, never in the product.
 *
 * Writes from the page must carry the demonstration's instance and the person generation they were made under, so a
 * page left open across a reset or a person switch cannot act as someone it does not show.
 *
 * The fault switch (harness only): lose the answer to the next write after the authority applied it, or before it
 * was sent; or stop answering the API altogether, as if the runner had stopped.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { rmSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import sidecar from "../../../packages/contracts/astryx.compositions.json";
import { SCHEMA } from "../../authority/test/harness";
import { match, readBody, type Entry } from "./allowlist";
import { dispose, GROUPS, PEOPLE, seed, storeOtherV5, type Demo, type PersonId } from "./demo";
import { HARNESS_CSS, HARNESS_HTML, HARNESS_JS } from "./harness-page";

type Json = Record<string, any>;

export type Lose = "after-forwarding" | "before-forwarding" | null;
/** The writes the fault switch can be narrowed to (allowlist.ts entry names). */
export const WRITES = ["send", "validate", "approve", "withdraw", "restore", "publish", "stop-publishing"] as const;
export type Write = (typeof WRITES)[number];
export interface Faults {
  /** The next write only: lose its answer after the authority applied it, or before it was ever sent. */
  lose: Lose;
  /** Narrows `lose` to the next write of this kind (Approve runs the authority's checks first: this skips them). */
  loseOnly: Write | null;
  /** Every API request goes unanswered, as when the runner has stopped. The page itself is still served. */
  offline: boolean;
}

export interface RunnerOptions {
  productDir: string;
  productPort: number;
  harnessPort: number;
  log?: (line: string) => void;
}

export interface Runner {
  productOrigin: string;
  harnessOrigin: string;
  /** The current demonstration (null while one is being seeded). For tests; the page never sees it. */
  demo(): Demo | null;
  person(): PersonId;
  faults(): Faults;
  reset(): Promise<void>;
  stop(): Promise<void>;
}

/** The runner's own refusal codes, closed. The page translates each (connected/codes.ts). */
export const RUNNER_CODES = ["runner-forbidden", "runner-not-found", "runner-invalid", "runner-session-changed", "runner-unavailable", "runner-refused"] as const;
type RunnerCode = (typeof RUNNER_CODES)[number];

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

const COMMON = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin" };

export async function startRunner(o: RunnerOptions): Promise<Runner> {
  const log = o.log ?? (() => {});
  const productOrigin = `http://127.0.0.1:${o.productPort}`;
  const harnessOrigin = `http://127.0.0.1:${o.harnessPort}`;
  const productDir = resolve(o.productDir);
  if (!(await stat(join(productDir, "index.html")).catch(() => null))) throw new Error(`${productDir}/index.html is missing: run pnpm --filter composer build:local first`);

  let demo: Demo | null = null;
  let seeding: Promise<void> | null = null;
  let current: PersonId = "ana";
  let personGeneration = 1;
  const faults: Faults = { lose: null, loseOnly: null, offline: false };

  /**
   * The last step, whatever ends the process: remove the demonstration's state, synchronously. Ctrl-C ends the process
   * at once through the local runtime's own exit hook, before an asynchronous stop could run, so this is what removes
   * the state then. It is added again after every seed, so it runs after the runtime's own hook has stopped it.
   */
  const removeState = () => {
    if (demo) rmSync(demo.world.dir, { recursive: true, force: true });
  };
  const reseed = async () => {
    const old = demo;
    demo = null;
    await dispose(old);
    current = "ana";
    personGeneration += 1;
    faults.lose = null;
    faults.loseOnly = null;
    faults.offline = false;
    demo = await seed(productOrigin);
    process.removeListener("exit", removeState);
    process.on("exit", removeState);
    log(`seeded demonstration ${demo.instance.slice(0, 8)} at ${demo.seededAt}`);
  };
  const reset = () => (seeding ??= reseed().finally(() => (seeding = null)));

  const send = (res: ServerResponse, status: number, body: Json, extra: Record<string, string> = {}) => {
    const text = JSON.stringify(body);
    // Boundary 4: nothing a key or the signing key consists of ever leaves this process.
    if (demo && demo.secrets.some((s) => text.includes(s))) {
      log("refused a response that held key material");
      const refused = JSON.stringify({ ok: false, refusal: { code: "runner-refused" } });
      res.writeHead(500, { ...COMMON, "content-type": "application/json", "cache-control": "no-store" }).end(refused);
      return;
    }
    res.writeHead(status, { ...COMMON, "content-type": "application/json", "cache-control": "no-store", ...extra }).end(text);
  };
  const refuse = (res: ServerResponse, status: number, code: RunnerCode) => send(res, status, { ok: false, refusal: { code } });
  /**
   * The answer is lost: it starts, and the connection closes before it is complete, so the page reads no answer. Not a
   * close before any byte: a browser re-sends a request by itself when a reused connection closes that early, which
   * would forward a write the switch says was lost before it was sent.
   */
  const lose = (res: ServerResponse) => {
    res.writeHead(200, { ...COMMON, "content-type": "application/json", "cache-control": "no-store", "content-length": "1024" });
    res.write('{"ok":', () => res.socket?.destroy());
  };

  /**
   * The body, or null when it is larger than the entry allows. A body somewhat over the limit is read to its end and
   * discarded, so the page gets the refusal; one far over it closes the connection without reading further.
   */
  const readText = (req: IncomingMessage, limit: number) =>
    new Promise<string | null>((done) => {
      const chunks: Buffer[] = [];
      let size = 0;
      req.on("data", (c: Buffer) => {
        size += c.length;
        if (size > limit * 4 + 65_536) {
          done(null);
          req.destroy();
        } else if (size <= limit) chunks.push(c);
      });
      req.on("end", () => done(size > limit ? null : Buffer.concat(chunks).toString("utf8")));
      req.on("error", () => done(null));
    });

  async function forward(d: Demo, entry: Entry, params: Record<string, string>, body: Json | undefined) {
    if (entry.target.kind !== "admin") throw new Error("not an admin entry");
    const who = d.people[current];
    const path = `/admin/v1/t/${d.tenant.tenantId}/p/${d.projectId}/${entry.target.path(params)}`;
    const headers: Record<string, string> = { "Cf-Access-Jwt-Assertion": await who.token() };
    if (entry.method !== "GET") {
      headers["X-Composer-Request"] = "1";
      // The authority's accepted-origin path: the product origin is the one ALLOWED_ORIGINS names.
      headers.Origin = productOrigin;
    }
    let payload: string | undefined;
    if (body !== undefined) {
      const fields = entry.name === "send" ? { sidecarVersion: (sidecar as Json).compositionsSidecar, reference: (sidecar as Json).reference, baseSha256: (sidecar as Json).baseSha256, definition: body.definition } : body;
      payload = JSON.stringify({ schema: SCHEMA, ...fields });
      headers["content-type"] = "application/json";
    }
    const r = await d.world.a.mf.dispatchFetch(`http://authority.local${path}`, { method: entry.target.method, headers, body: payload });
    const text = await r.text();
    let json: Json;
    try {
      json = JSON.parse(text);
    } catch {
      json = { ok: false, refusal: { code: "runner-refused" } };
    }
    return { status: r.status, json };
  }

  /**
   * Who is signed in, as one consistent answer (N12): the demonstration, the person and the generation are taken
   * together before the authority is asked, and the answer is used only if none of them changed meanwhile. Otherwise
   * it is asked again, a few times at most; then the runner says it is unavailable rather than mix two answers.
   */
  async function session() {
    for (let attempt = 0; attempt < 3; attempt++) {
      const d = demo;
      if (!d) return null;
      const who = current;
      const generation = personGeneration;
      const r = await d.world.call(d.people[who], "GET", "/admin/v1/whoami");
      if (demo !== d || current !== who || personGeneration !== generation) continue;
      return sessionOf(d, who, generation, r.json);
    }
    return null;
  }

  function sessionOf(d: Demo, who: PersonId, generation: number, whoami: Json | undefined) {
    const me = (whoami?.result?.people as Json[] | undefined)?.find((p) => p.tenantId === d.tenant.tenantId);
    const roles = (me?.projects as Json[] | undefined)?.find((p) => p.projectId === d.projectId)?.roles ?? [];
    return {
      ok: true,
      result: {
        instance: d.instance,
        personGeneration: generation,
        person: { id: who, name: PEOPLE[who].name },
        roles,
        seededAt: d.seededAt,
        groups: d.groups.map((g) => ({ slug: g.slug, keys: Object.entries(g.keys).map(([kind, k]) => ({ kind, label: k.label, scopes: k.scopes })) })),
      },
    };
  }

  async function observe(d: Demo, body: Json) {
    const group = d.groups.find((g) => g.slug === body.group);
    if (!group) return { status: 400, json: { ok: false, refusal: { code: "runner-invalid" } } };
    const key = group.keys[body.key as "full" | "find-only"];
    const askedAt = new Date().toISOString();
    const agent = async (method: string, path: string, b?: Json) => {
      const r = await d.world.a.mf.dispatchFetch(`http://authority.local/agent/v1/${path}`, {
        method,
        headers: { Authorization: `Bearer ${key.text}`, ...(b ? { "content-type": "application/json" } : {}) },
        body: b ? JSON.stringify({ schema: SCHEMA, ...b }) : undefined,
      });
      const text = await r.text();
      try {
        return { status: r.status, ...JSON.parse(text) } as Json;
      } catch {
        return { status: r.status, ok: false, refusal: { code: "runner-refused" } } as Json;
      }
    };
    const compositions = await agent("GET", "compositions");
    const tasks = await agent("GET", "tasks");
    const checks: Json[] = [];
    for (const t of (tasks.result?.tasks as Json[] | undefined) ?? []) checks.push({ task: t.id, title: t.title ?? null, answer: await agent("POST", `tasks/${t.id}/check`, { protocolVersion: body.protocolVersion, version: t.version }) });
    return {
      status: 200,
      json: { ok: true, result: { source: "local-test-authority", askedAt, protocolVersion: body.protocolVersion, group: group.slug, key: { kind: body.key, label: key.label, scopes: key.scopes }, compositions, tasks: checks } },
    };
  }

  async function api(req: IncomingMessage, res: ServerResponse, url: URL) {
    if (faults.offline) return lose(res);
    const origin = req.headers.origin;
    const site = req.headers["sec-fetch-site"];
    if (req.headers["x-composer-runner"] !== "1" || (origin !== undefined && origin !== productOrigin) || (site !== undefined && site !== "same-origin")) return refuse(res, 403, "runner-forbidden");
    if (url.search !== "") return refuse(res, 400, "runner-invalid");
    const m = match(req.method ?? "", url.pathname);
    if (!m.ok) return refuse(res, m.status, "runner-not-found");
    const { entry, params } = m;
    if (entry.method !== "GET") {
      if (origin !== productOrigin) return refuse(res, 403, "runner-forbidden");
      if (entry.body && !/^application\/json(\s*;\s*charset=utf-8)?$/i.test(req.headers["content-type"] ?? "")) return refuse(res, 400, "runner-invalid");
    }
    const text = await readText(req, entry.limit ?? 4_096);
    if (text === null) return refuse(res, 400, "runner-invalid");
    const parsed = readBody(entry, text);
    if (!parsed.ok) return refuse(res, 400, "runner-invalid");
    const d = demo;
    if (!d) return refuse(res, 503, "runner-unavailable");
    if (entry.method !== "GET" && (req.headers["x-runner-instance"] !== d.instance || req.headers["x-runner-person"] !== String(personGeneration))) return refuse(res, 409, "runner-session-changed");
    if (entry.target.kind === "runner") {
      if (entry.target.op === "session") {
        const answer = await session();
        return answer ? send(res, 200, answer) : refuse(res, 503, "runner-unavailable");
      }
      const r = await observe(d, parsed.body!);
      return send(res, r.status, r.json);
    }
    const armed = entry.write && faults.lose !== null && (faults.loseOnly === null || faults.loseOnly === entry.name);
    const lost = armed ? faults.lose : null;
    if (armed) {
      faults.lose = null;
      faults.loseOnly = null;
    }
    if (lost === "before-forwarding") {
      log(`lost ${entry.name} before forwarding (fault switch)`);
      return lose(res);
    }
    const r = await forward(d, entry, params, parsed.body);
    if (lost === "after-forwarding") {
      log(`lost the answer to ${entry.name}, which the authority answered ${r.status} (fault switch)`);
      return lose(res);
    }
    return send(res, r.status, r.json);
  }

  async function staticFile(req: IncomingMessage, res: ServerResponse, url: URL) {
    if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405, COMMON).end();
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
    if (path === "" || path.endsWith(sep) || path.endsWith("/")) path += "index.html";
    const within = (p: string) => {
      const full = resolve(productDir, p);
      return full === productDir || full.startsWith(productDir + sep) ? full : null;
    };
    const candidates = [path, `${path}.html`].map(within).filter((p): p is string => p !== null);
    let file: Buffer | null = null;
    let served = path;
    for (const c of candidates) {
      file = await readFile(c).catch(() => null);
      if (file) {
        served = c;
        break;
      }
    }
    if (!file && extname(path) === "") {
      file = await readFile(join(productDir, "index.html"));
      served = "index.html";
    }
    if (!file) return res.writeHead(404, { ...COMMON, "content-type": "text/plain" }).end("not found");
    res.writeHead(200, {
      ...COMMON,
      "content-type": MIME[extname(served)] ?? "application/octet-stream",
      // Only the harness may frame the product (person switching is harness chrome, outside the product), and the
      // page may connect to nothing but this origin: the browser itself refuses any other request (boundary 2).
      "Content-Security-Policy": `frame-ancestors ${harnessOrigin}; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'`,
      "cache-control": "no-store",
    });
    res.end(req.method === "HEAD" ? undefined : file);
  }

  const product = createServer((req, res) => {
    const url = new URL(req.url ?? "/", productOrigin);
    if (req.headers.host !== `127.0.0.1:${o.productPort}`) return void refuse(res, 421, "runner-forbidden");
    // The product's own server routes (/api/*, such as hosted AI) do not exist here: refused as JSON, never answered
    // with the page, so nothing in the product mistakes this runner for the hosted service.
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return void refuse(res, 404, "runner-not-found");
    (url.pathname.startsWith("/runner/") ? api(req, res, url) : staticFile(req, res, url)).catch((error) => {
      log(`product: ${(error as Error).message}`);
      if (!res.headersSent) refuse(res, 500, "runner-refused");
    });
  });

  async function harnessApi(req: IncomingMessage, res: ServerResponse, url: URL) {
    const origin = req.headers.origin;
    const site = req.headers["sec-fetch-site"];
    if (req.headers["x-composer-harness"] !== "1" || (origin !== undefined && origin !== harnessOrigin) || (site !== undefined && site !== "same-origin")) return refuse(res, 403, "runner-forbidden");
    if (req.method !== "GET" && origin !== harnessOrigin) return refuse(res, 403, "runner-forbidden");
    const text = await readText(req, 1_024);
    let body: Json = {};
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      return refuse(res, 400, "runner-invalid");
    }
    switch (`${req.method} ${url.pathname}`) {
      case "GET /harness/v1/state":
        return send(res, 200, { ok: true, result: { instance: demo?.instance ?? null, seededAt: demo?.seededAt ?? null, person: current, people: PEOPLE, faults, groups: GROUPS } });
      case "POST /harness/v1/person":
        if (!(body.person in PEOPLE)) return refuse(res, 400, "runner-invalid");
        current = body.person;
        personGeneration += 1;
        log(`test person: ${PEOPLE[current].name}`);
        return send(res, 200, { ok: true, result: { person: current } });
      case "POST /harness/v1/reset":
        await reset();
        return send(res, 200, { ok: true, result: { instance: demo?.instance } });
      case "POST /harness/v1/faults": {
        const lose = body.lose === undefined ? faults.lose : body.lose;
        const only = body.loseOnly === undefined ? faults.loseOnly : body.loseOnly;
        if (![null, "after-forwarding", "before-forwarding"].includes(lose) || !(only === null || (WRITES as readonly string[]).includes(only)) || (body.offline !== undefined && typeof body.offline !== "boolean")) return refuse(res, 400, "runner-invalid");
        faults.lose = lose;
        faults.loseOnly = lose === null ? null : only;
        if (body.offline !== undefined) faults.offline = body.offline;
        log(`faults: ${JSON.stringify(faults)}`);
        return send(res, 200, { ok: true, result: { faults } });
      }
      case "POST /harness/v1/scenarios/other-v5": {
        if (!demo) return refuse(res, 503, "runner-unavailable");
        const r = await storeOtherV5(demo);
        return send(res, r.status, { ok: r.status === 200, result: r.json });
      }
      default:
        return refuse(res, 404, "runner-not-found");
    }
  }

  const harness = createServer((req, res) => {
    const url = new URL(req.url ?? "/", harnessOrigin);
    if (req.headers.host !== `127.0.0.1:${o.harnessPort}`) return void refuse(res, 421, "runner-forbidden");
    if (url.pathname.startsWith("/harness/v1/")) {
      harnessApi(req, res, url).catch((error) => {
        log(`harness: ${(error as Error).message}`);
        if (!res.headersSent) refuse(res, 500, "runner-refused");
      });
      return;
    }
    const page: Record<string, [string, string]> = { "/": [HARNESS_HTML(productOrigin), MIME[".html"]!], "/harness.js": [HARNESS_JS, MIME[".js"]!], "/harness.css": [HARNESS_CSS, MIME[".css"]!] };
    const found = req.method === "GET" ? page[url.pathname] : undefined;
    if (!found) return void res.writeHead(404, COMMON).end();
    res.writeHead(200, { ...COMMON, "content-type": found[1], "cache-control": "no-store", "Content-Security-Policy": `default-src 'self'; frame-src ${productOrigin}; frame-ancestors 'none'` }).end(found[0]);
  });

  const listen = (server: Server, port: number) =>
    new Promise<void>((done, fail) => {
      server.once("error", fail);
      // Boundary 1: loopback, explicitly.
      server.listen(port, "127.0.0.1", () => done());
    });
  const closeAll = () => Promise.all([product, harness].map((s) => new Promise<void>((done) => (s.listening ? s.close(() => done()) : done()))));
  // Both ports first, then the seed: a port already in use stops the start before anything is seeded, so nothing is
  // left behind. A failed seed closes both servers and removes what it made.
  try {
    await listen(product, o.productPort);
    await listen(harness, o.harnessPort);
    await reset();
  } catch (error) {
    product.closeAllConnections();
    harness.closeAllConnections();
    await closeAll();
    await dispose(demo);
    demo = null;
    throw error;
  }
  log(`product on ${productOrigin}, harness on ${harnessOrigin}`);

  return {
    productOrigin,
    harnessOrigin,
    demo: () => demo,
    person: () => current,
    faults: () => ({ ...faults }),
    reset: () => reset(),
    async stop() {
      const closed = closeAll();
      product.closeAllConnections();
      harness.closeAllConnections();
      await closed;
      await seeding?.catch(() => {});
      await dispose(demo);
      demo = null;
      process.removeListener("exit", removeState);
    },
  };
}
