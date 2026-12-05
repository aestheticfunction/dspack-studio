/**
 * The runner's boundary (PUBLICATION.md §6; AC3, AC12), against a running runner and a real local test authority:
 * loopback with Host checked, same-origin only, exact routes and bodies, writes tied to the demonstration and the
 * person they were made under, no key material in any answer, the fault switch, and a fresh demonstration on reset.
 * The product directory is a fixture; the local-only artifact itself is exercised by the browser suite.
 */
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hotelResultsV3 } from "../../authority/test/candidates";
import { startRunner, type Runner } from "../src/server";
import { fixtureProduct, freePort, raw, type Raw } from "./helpers";

let runner: Runner;
let pp: number;
let hp: number;
let product: ReturnType<typeof fixtureProduct>;

const API = { "X-Composer-Runner": "1" };
const get = (path: string, headers: Record<string, string> = API) => raw(pp, { path, headers });
const harness = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  raw(hp, { method, path, headers: { "X-Composer-Harness": "1", ...(method === "GET" ? {} : { Origin: runner.harnessOrigin, "content-type": "application/json" }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
const session = async () => (await get("/runner/v1/session")).json.result as { instance: string; personGeneration: number; person: { id: string }; roles: string[] };
/** A write as the page makes it: same origin, JSON, the demonstration's instance and the person generation it shows. */
const write = async (method: string, path: string, body: unknown, over: Record<string, string> = {}) => {
  const s = await session();
  return raw(pp, {
    method,
    path,
    headers: { ...API, Origin: runner.productOrigin, "content-type": "application/json", "X-Runner-Instance": s.instance, "X-Runner-Person": String(s.personGeneration), ...over },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};
const stored = async () => ((await get("/runner/v1/definitions")).json.result.definitions as Array<{ composition: string; version: number; definitionSha256: string }>).map((d) => `${d.composition}@${d.version}`).sort();
const noSecrets = (r: Raw) => {
  const secrets = runner.demo()!.secrets;
  expect(secrets.length).toBeGreaterThanOrEqual(4 + 6);
  for (const s of secrets) expect(r.text.includes(s)).toBe(false);
};

beforeAll(async () => {
  product = fixtureProduct();
  [pp, hp] = [await freePort(), await freePort()];
  runner = await startRunner({ productDir: product.dir, productPort: pp, harnessPort: hp });
});
afterAll(async () => {
  const dir = runner?.demo()?.world.dir;
  await runner?.stop();
  if (dir) expect(existsSync(dir)).toBe(false);
});

describe("loopback, Host and origin (AC3)", () => {
  it("listens on 127.0.0.1 and refuses a request whose Host names anything else", async () => {
    expect(runner.productOrigin).toBe(`http://127.0.0.1:${pp}`);
    expect(runner.harnessOrigin).toBe(`http://127.0.0.1:${hp}`);
    for (const host of [`localhost:${pp}`, "evil.example", `127.0.0.1:${hp}`, `127.0.0.1`, `[::1]:${pp}`]) {
      const r = await raw(pp, { path: "/runner/v1/session", headers: API, host });
      expect([host, r.status, r.json?.refusal?.code]).toEqual([host, 421, "runner-forbidden"]);
      const page = await raw(pp, { path: "/", host });
      expect([host, page.status]).toEqual([host, 421]);
    }
    for (const host of [`localhost:${hp}`, `127.0.0.1:${pp}`]) expect((await raw(hp, { path: "/", host })).status).toBe(421);
  });

  it("refuses the API without its header, from another origin, or from another site", async () => {
    expect((await get("/runner/v1/session", {})).json.refusal.code).toBe("runner-forbidden");
    expect((await get("/runner/v1/session", { "X-Composer-Runner": "0" })).status).toBe(403);
    for (const origin of ["http://localhost:" + pp, "https://example.com", "null", runner.harnessOrigin]) {
      const r = await get("/runner/v1/session", { ...API, Origin: origin });
      expect([origin, r.status, r.json.refusal.code]).toEqual([origin, 403, "runner-forbidden"]);
    }
    for (const site of ["cross-site", "same-site", "none"]) expect((await get("/runner/v1/session", { ...API, "Sec-Fetch-Site": site })).status).toBe(403);
    expect((await get("/runner/v1/session", { ...API, Origin: runner.productOrigin, "Sec-Fetch-Site": "same-origin" })).status).toBe(200);
  });

  it("a write needs the product's own origin, sent; a missing Origin is refused", async () => {
    const s = await session();
    const r = await raw(pp, { method: "POST", path: "/runner/v1/observations", headers: { ...API, "content-type": "application/json", "X-Runner-Instance": s.instance, "X-Runner-Person": String(s.personGeneration) }, body: JSON.stringify({ protocolVersion: "0.9.1", group: "concierge-test", key: "full" }) });
    expect([r.status, r.json.refusal.code]).toEqual([403, "runner-forbidden"]);
  });

  it("serves the page with a policy that lets it frame only in the harness and connect only to itself", async () => {
    const r = await raw(pp, { path: "/" });
    expect(r.status).toBe(200);
    expect(r.text).toContain("FIXTURE-PAGE");
    expect(r.headers["content-security-policy"]).toBe(`frame-ancestors ${runner.harnessOrigin}; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'`);
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
    expect(r.headers["referrer-policy"]).toBe("no-referrer");
    expect(r.headers["cache-control"]).toBe("no-store");
    const h = await raw(hp, { path: "/" });
    expect(h.status).toBe(200);
    expect(h.headers["content-security-policy"]).toBe(`default-src 'self'; frame-src ${runner.productOrigin}; frame-ancestors 'none'`);
    expect(h.text).toContain(runner.productOrigin);
  });
});

describe("exact routes and bodies (AC12)", () => {
  it("answers an unknown route 404 and a known route's other method 405, as the runner's own refusal", async () => {
    expect((await get("/runner/v1/nothing")).status).toBe(404);
    expect((await get("/runner/v1/candidates")).status).toBe(405);
    expect((await raw(pp, { method: "PUT", path: "/runner/v1/publications", headers: { ...API, Origin: runner.productOrigin } })).status).toBe(405);
    expect((await get("/runner/v1/definitions?all=1")).json.refusal.code).toBe("runner-invalid");
  });

  it("never reaches a credential, agent or tenant route, under any spelling", async () => {
    for (const path of [
      "/runner/v1/credentials",
      "/runner/v1/audiences",
      "/runner/v1/whoami",
      "/runner/v1/agent/v1/compositions",
      "/runner/v1/definitions/..%2f..%2fcredentials",
      "/runner/v1/%2e%2e/admin/v1/whoami",
      "/runner/v1/publications/..",
    ]) {
      const r = await get(path);
      expect([path, r.status, r.json?.ok]).toEqual([path, 404, false]);
    }
    // Outside /runner/, an authority path is only ever the page (the static fallback), never forwarded.
    for (const path of ["/admin/v1/whoami", "/agent/v1/compositions", "/agent/v1/tasks", "/mcp"]) {
      const r = await get(path);
      expect([path, r.text.includes("FIXTURE-PAGE"), r.json]).toEqual([path, true, null]);
    }
  });

  it("answers the product's own server routes (/api/*) with a JSON refusal, never the page", async () => {
    for (const path of ["/api/models", "/api/generate", "/api", "/api/"]) {
      const r = await raw(pp, { path });
      expect([path, r.status, r.json?.refusal?.code]).toEqual([path, 404, "runner-not-found"]);
    }
  });

  it("serves files inside the artifact only", async () => {
    expect((await raw(pp, { path: "/_next/app.js" })).text).toContain("fixture");
    for (const path of ["/..%2foutside.txt", "/%2e%2e/outside.txt", "/_next/..%2f..%2foutside.txt", "/../outside.txt"]) {
      const r = await raw(pp, { path });
      expect([path, r.text.includes("OUTSIDE-THE-ARTIFACT")]).toEqual([path, false]);
    }
    expect((await raw(pp, { method: "POST", path: "/", headers: { "content-type": "text/plain" }, body: "x" })).status).toBe(405);
  });

  it("refuses a body that is not exactly its entry's: wrong media type, extra field, too large", async () => {
    const body = { protocolVersion: "0.9.1", group: "concierge-test", key: "full" };
    expect((await write("POST", "/runner/v1/observations", body, { "content-type": "text/plain" })).json.refusal.code).toBe("runner-invalid");
    expect((await write("POST", "/runner/v1/observations", { ...body, extra: true })).json.refusal.code).toBe("runner-invalid");
    expect((await write("POST", "/runner/v1/observations", { ...body, group: "someone-else" })).json.refusal.code).toBe("runner-invalid");
    const big = await write("POST", "/runner/v1/candidates", { definition: { pad: "x".repeat(300_000) } });
    expect([big.status, big.json?.refusal?.code]).toEqual([400, "runner-invalid"]);
    // Far over the limit, the connection closes without the runner reading on; nothing is stored either way.
    const huge = await write("POST", "/runner/v1/candidates", { definition: { pad: "x".repeat(2_000_000) } });
    expect(huge.status === 200).toBe(false);
    expect(await stored()).toEqual(["hotel-results@4", "hotel-search@2"]);
  });
});

describe("what the page is told", () => {
  it("the session names the test person, their roles and the groups' key labels, never a key", async () => {
    const r = await get("/runner/v1/session");
    expect(r.json.result).toMatchObject({ person: { id: "ana", name: "Ana" }, roles: expect.arrayContaining(["author", "approver", "publisher"]) });
    expect(r.json.result.groups.map((g: { slug: string }) => g.slug)).toEqual(["concierge-test", "concierge-staging"]);
    expect(r.json.result.groups[0].keys).toEqual([
      { kind: "full", label: "concierge-test-full", scopes: ["discover", "session", "act"] },
      { kind: "find-only", label: "concierge-test-find-only", scopes: ["discover"] },
    ]);
    noSecrets(r);
  });

  it("no answer the page or the harness can get holds key material (AC12)", async () => {
    const answers = [
      await get("/runner/v1/session"),
      await get("/runner/v1/definitions"),
      await get("/runner/v1/authority"),
      await get("/runner/v1/publications"),
      await write("POST", "/runner/v1/observations", { protocolVersion: "0.9.1", group: "concierge-test", key: "full" }),
      await write("POST", "/runner/v1/observations", { protocolVersion: "1.0", group: "concierge-test", key: "find-only" }),
      await harness("GET", "/harness/v1/state"),
      await raw(hp, { path: "/" }),
      await raw(hp, { path: "/harness.js" }),
    ];
    for (const a of answers) {
      expect(a.status).toBe(200);
      noSecrets(a);
      expect(a.text).not.toMatch(/Bearer |privateKey|-----BEGIN/);
    }
    expect(await stored()).toEqual(["hotel-results@4", "hotel-search@2"]);
  });

  it("an observation is the runner's: the source, the time asked, and the key it was asked with, by label", async () => {
    const r = await write("POST", "/runner/v1/observations", { protocolVersion: "0.9.1", group: "concierge-test", key: "find-only" });
    expect(r.json.result).toMatchObject({ source: "local-test-authority", protocolVersion: "0.9.1", group: "concierge-test", key: { kind: "find-only", label: "concierge-test-find-only", scopes: ["discover"] } });
    expect(Date.parse(r.json.result.askedAt)).toBeGreaterThan(Date.now() - 60_000);
    expect(r.json.result.compositions.ok).toBe(true);
  });

  it("negative control: a response that would carry key material is refused whole", async () => {
    const d = runner.demo()!;
    d.secrets.push(d.instance);
    try {
      const r = await get("/runner/v1/session");
      expect([r.status, r.json.refusal.code]).toEqual([500, "runner-refused"]);
      expect(r.text).not.toContain(d.instance);
    } finally {
      d.secrets.pop();
    }
    expect((await get("/runner/v1/session")).status).toBe(200);
  });
});

describe("writes are tied to the demonstration and the person shown", () => {
  it("a write naming another demonstration, or an earlier person, is refused before it reaches the authority", async () => {
    const body = { protocolVersion: "0.9.1", group: "concierge-test", key: "full" };
    expect((await write("POST", "/runner/v1/observations", body, { "X-Runner-Instance": "0".repeat(32) })).json.refusal.code).toBe("runner-session-changed");
    const s = await session();
    expect((await write("POST", "/runner/v1/observations", body, { "X-Runner-Person": String(s.personGeneration - 1) })).json.refusal.code).toBe("runner-session-changed");
    expect((await write("POST", "/runner/v1/observations", body)).status).toBe(200);
  });

  it("a person switch in the harness changes who the authority sees, and ends the page's earlier person", async () => {
    const before = await session();
    expect((await harness("POST", "/harness/v1/person", { person: "ben" })).status).toBe(200);
    const after = await session();
    expect(after.person.id).toBe("ben");
    expect([...after.roles].sort()).toEqual(["author", "viewer"]);
    expect(after.personGeneration).toBeGreaterThan(before.personGeneration);
    const stale = await write("POST", "/runner/v1/observations", { protocolVersion: "0.9.1", group: "concierge-test", key: "full" }, { "X-Runner-Person": String(before.personGeneration) });
    expect(stale.json.refusal.code).toBe("runner-session-changed");
    expect((await harness("POST", "/harness/v1/person", { person: "ana" })).status).toBe(200);
  });

  it("N12: a session read racing a person switch never pairs one person's roles with another's name or generation", async () => {
    const base = await session();
    expect(base.person.id).toBe("ana");
    const roles = { ana: ["approver", "author", "publisher", "viewer"], ben: ["author", "viewer"] } as Record<string, string[]>;
    const answers: Array<{ personGeneration: number; person: { id: string }; roles: string[] }> = [];
    // Each switch starts while a session read is waiting on the authority: the person changes under it.
    for (let i = 1; i <= 12; i++) {
      const read = session();
      const to = i % 2 === 1 ? "ben" : "ana";
      expect((await harness("POST", "/harness/v1/person", { person: to })).status).toBe(200);
      answers.push(await read);
    }
    expect(answers).toHaveLength(12);
    for (const a of answers) {
      // Persons alternate from Ana at the base generation, so the generation says who it was.
      const who = (a.personGeneration - base.personGeneration) % 2 === 1 ? "ben" : "ana";
      expect({ generation: a.personGeneration, person: a.person.id, roles: [...a.roles].sort() }).toEqual({ generation: a.personGeneration, person: who, roles: roles[who] });
    }
    expect((await session()).person.id).toBe("ana");
  });

  it("the harness is chrome only: its header and its own origin are required, and the page cannot reach it", async () => {
    expect((await raw(hp, { path: "/harness/v1/state" })).status).toBe(403);
    expect((await harness("POST", "/harness/v1/person", { person: "ben" }, { Origin: runner.productOrigin })).status).toBe(403);
    // A harness write with no Origin at all is refused too.
    const bare = await raw(hp, { method: "POST", path: "/harness/v1/person", headers: { "X-Composer-Harness": "1", "content-type": "application/json" }, body: JSON.stringify({ person: "ben" }) });
    expect([bare.status, bare.json.refusal.code]).toEqual([403, "runner-forbidden"]);
    expect((await harness("POST", "/harness/v1/person", { person: "mallory" })).json.refusal.code).toBe("runner-invalid");
    expect((await get("/harness/v1/state")).text).toContain("FIXTURE-PAGE");
    expect(runner.person()).toBe("ana");
  });
});

describe("the fault switch and reset", () => {
  const v5 = () => ({ definition: hotelResultsV3(5) });

  it("lost before forwarding: no answer, and nothing stored", async () => {
    expect((await harness("POST", "/harness/v1/faults", { lose: "before-forwarding" })).status).toBe(200);
    const r = await write("POST", "/runner/v1/candidates", v5());
    expect(r.lost).toBe(true);
    expect(runner.faults().lose).toBe(null);
    expect(await stored()).not.toContain("hotel-results@5");
  });

  it("lost after forwarding: no answer, but the authority applied it", async () => {
    await harness("POST", "/harness/v1/faults", { lose: "after-forwarding" });
    const r = await write("POST", "/runner/v1/candidates", v5());
    expect(r.lost).toBe(true);
    expect(await stored()).toContain("hotel-results@5");
    // Sent again, the same content is the same version: the authority answers it as already stored.
    const again = await write("POST", "/runner/v1/candidates", v5());
    expect(again.status).toBe(200);
  });

  it("narrowed to one kind of write, the fault passes the others and takes that one", async () => {
    await harness("POST", "/harness/v1/faults", { lose: "before-forwarding", loseOnly: "approve" });
    const r = await write("POST", "/runner/v1/candidates", { definition: hotelResultsV3(6) });
    expect(r.status).toBe(200);
    expect(runner.faults()).toMatchObject({ lose: "before-forwarding", loseOnly: "approve" });
    expect(await stored()).toContain("hotel-results@6");
    const auth = (await get("/runner/v1/authority")).json.result;
    const sha = (await get("/runner/v1/definitions")).json.result.definitions.find((d: { composition: string; version: number }) => d.composition === "hotel-results" && d.version === 6).definitionSha256;
    const v = await write("POST", "/runner/v1/definitions/hotel-results/6/validations", { definitionSha256: sha, protocolVersion: "0.9.1" });
    expect(v.status).toBe(200);
    const a = await write("POST", "/runner/v1/definitions/hotel-results/6/approvals", { definitionSha256: sha, protocolVersion: "0.9.1", validationId: v.json.result.validationId, expectedGeneration: auth.generation });
    expect(a.lost).toBe(true);
    expect(runner.faults()).toMatchObject({ lose: null, loseOnly: null });
    const after = (await get("/runner/v1/authority")).json.result;
    expect(after.definitions.find((d: { composition: string; version: number }) => d.composition === "hotel-results" && d.version === 6).protocols["0.9.1"].state).not.toBe("approved");
    expect((await harness("POST", "/harness/v1/faults", { lose: "after-forwarding", loseOnly: "credentials" })).status).toBe(400);
  });

  it("offline: the API goes unanswered, the page is still served, and it answers again when back", async () => {
    await harness("POST", "/harness/v1/faults", { offline: true });
    expect((await get("/runner/v1/session")).lost).toBe(true);
    expect((await raw(pp, { path: "/" })).status).toBe(200);
    await harness("POST", "/harness/v1/faults", { offline: false });
    expect((await get("/runner/v1/session")).status).toBe(200);
    expect((await harness("POST", "/harness/v1/faults", { lose: "sideways" })).status).toBe(400);
  });

  it("reset seeds a new demonstration: new instance, the seeded versions only, Ana, no faults, the old state removed", async () => {
    const before = await session();
    const oldDir = runner.demo()!.world.dir;
    await harness("POST", "/harness/v1/person", { person: "ben" });
    await harness("POST", "/harness/v1/faults", { lose: "after-forwarding" });
    const r = await harness("POST", "/harness/v1/reset");
    expect(r.status).toBe(200);
    const after = await session();
    expect(after.instance).not.toBe(before.instance);
    expect(after.person.id).toBe("ana");
    expect(runner.faults()).toEqual({ lose: null, loseOnly: null, offline: false });
    expect(await stored()).toEqual(["hotel-results@4", "hotel-search@2"]);
    expect(existsSync(oldDir)).toBe(false);
    // A page still showing the old demonstration cannot write into the new one.
    const stale = await write("POST", "/runner/v1/observations", { protocolVersion: "0.9.1", group: "concierge-test", key: "full" }, { "X-Runner-Instance": before.instance });
    expect(stale.json.refusal.code).toBe("runner-session-changed");
  });

  it("another person storing a different v5 is a harness scenario, made through the authority's own route", async () => {
    const r = await harness("POST", "/harness/v1/scenarios/other-v5");
    expect(r.status).toBe(200);
    expect(r.json.result.definitionSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(await stored()).toContain("hotel-results@5");
    await harness("POST", "/harness/v1/reset");
  });
});
