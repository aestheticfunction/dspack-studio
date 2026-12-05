/**
 * The runner's allowlist (PUBLICATION.md §6, boundary 2), as pure rules: exact routes and methods, checked path
 * parameters, bodies with exactly their entry's fields. Nothing here starts a server.
 */
import { describe, expect, it } from "vitest";
import { ENTRIES, match, readBody } from "../src/allowlist";

const SHA = "a".repeat(64);
/** The authority's opaque ids: 32 lowercase hex characters. */
const ID = "0123456789abcdef".repeat(2);
const entry = (name: string) => ENTRIES.find((e) => e.name === name)!;

describe("the runner's allowlist", () => {
  it("names exactly the entries the connected workspace needs, and no agent, credential or tenant route", () => {
    expect(ENTRIES.map((e) => `${e.method} ${e.path.join("/")}`)).toEqual([
      "GET session",
      "GET definitions",
      "GET authority",
      "GET publications",
      "POST candidates",
      "POST definitions/:composition/:version/validations",
      "POST definitions/:composition/:version/approvals",
      "POST definitions/:composition/:version/withdrawals",
      "POST definitions/:composition/:version/restorations",
      "POST publications",
      "DELETE publications/:publication",
      "POST observations",
    ]);
    for (const e of ENTRIES) {
      if (e.target.kind !== "admin") continue;
      const path = e.target.path({ composition: "hotel-results", version: "4", publication: ID });
      expect(path).not.toMatch(/credential|audience|member|tenant|agent|grant|role|transition|toolchain|session/);
    }
    expect(ENTRIES.filter((e) => e.target.kind === "runner").map((e) => e.name)).toEqual(["session", "observe"]);
  });

  it("matches exact segments and methods: an unknown path is 404, a known path with another method is 405", () => {
    expect(match("GET", "/runner/v1/definitions")).toMatchObject({ ok: true, entry: { name: "definitions" } });
    expect(match("POST", "/runner/v1/definitions/hotel-results/4/approvals")).toMatchObject({ ok: true, params: { composition: "hotel-results", version: "4" } });
    expect(match("DELETE", `/runner/v1/publications/${ID}`)).toMatchObject({ ok: true, params: { publication: ID } });
    expect(match("DELETE", "/runner/v1/publications/pub_abc")).toEqual({ ok: false, status: 404 });
    expect(match("POST", "/runner/v1/definitions")).toEqual({ ok: false, status: 405 });
    expect(match("GET", "/runner/v1/candidates")).toEqual({ ok: false, status: 405 });
    expect(match("PUT", "/runner/v1/publications")).toEqual({ ok: false, status: 405 });
    for (const path of [
      "/runner/v1/",
      "/runner/v1/credentials",
      "/runner/v1/audiences",
      "/runner/v1/whoami",
      "/runner/v1/agent/v1/compositions",
      "/runner/v1/definitions/",
      "/runner/v1/definitions/hotel-results",
      "/runner/v1/definitions/hotel-results/4/approvals/extra",
      "/runner/v1/definitions/Hotel Results/4/approvals",
      "/runner/v1/definitions/hotel-results/04/approvals",
      "/runner/v1/definitions/hotel-results/0/approvals",
      "/runner/v1/definitions/hotel-results/1e3/approvals",
      "/runner/v1/definitions/../authority",
      "/runner/v1//definitions",
      "/runner/v2/definitions",
      "/admin/v1/whoami",
      "/agent/v1/compositions",
    ]) {
      expect([path, match("GET", path)]).toEqual([path, { ok: false, status: 404 }]);
      expect([path, match("POST", path).ok]).toEqual([path, false]);
    }
  });

  it("accepts a body with exactly its entry's fields, each valid, and nothing else", () => {
    const approve = entry("approve");
    const good = { definitionSha256: SHA, protocolVersion: "0.9.1", validationId: ID, expectedGeneration: 3 };
    expect(readBody(approve, JSON.stringify(good))).toEqual({ ok: true, body: good });
    for (const bad of [
      { ...good, extra: 1 },
      { ...good, definitionSha256: "A".repeat(64) },
      { ...good, protocolVersion: "0.8" },
      { ...good, expectedGeneration: -1 },
      { ...good, expectedGeneration: 1.5 },
      { ...good, expectedGeneration: "3" },
      { ...good, validationId: "val_1" },
      { definitionSha256: SHA, protocolVersion: "0.9.1", validationId: ID },
      [good],
      null,
    ]) {
      expect(readBody(approve, JSON.stringify(bad)).ok).toBe(false);
    }
    expect(readBody(approve, "{not json").ok).toBe(false);
    expect(readBody(approve, "").ok).toBe(false);
    expect(readBody(approve, JSON.stringify(good) + " ".repeat(4_096)).ok).toBe(false);
    // A body on a route that takes none.
    expect(readBody(entry("definitions"), "{}").ok).toBe(false);
    expect(readBody(entry("definitions"), "")).toEqual({ ok: true, body: undefined });
    expect(readBody(entry("stop-publishing"), "{}").ok).toBe(false);
  });

  it("checks every body field against the authority's own formats", () => {
    expect(readBody(entry("withdraw"), JSON.stringify({ definitionSha256: SHA, reasonCode: "made-up" })).ok).toBe(false);
    expect(readBody(entry("restore"), JSON.stringify({ definitionSha256: SHA, protocolVersion: "1.0", validationId: ID, withdrawalIds: [] })).ok).toBe(false);
    expect(readBody(entry("restore"), JSON.stringify({ definitionSha256: SHA, protocolVersion: "1.0", validationId: ID, withdrawalIds: [ID] })).ok).toBe(true);
    expect(readBody(entry("publish"), JSON.stringify({ composition: "hotel-results", version: 0, definitionSha256: SHA, protocolVersion: "0.9.1", approvalId: ID, approvalGeneration: 1, audienceId: ID })).ok).toBe(false);
    expect(readBody(entry("observe"), JSON.stringify({ protocolVersion: "0.9.1", group: "concierge-test", key: "full" })).ok).toBe(true);
    expect(readBody(entry("observe"), JSON.stringify({ protocolVersion: "0.9.1", group: "concierge-test", key: "admin" })).ok).toBe(false);
    expect(readBody(entry("observe"), JSON.stringify({ protocolVersion: "0.9.1", group: "Concierge Test", key: "full" })).ok).toBe(false);
    expect(readBody(entry("send"), JSON.stringify({ definition: [] })).ok).toBe(false);
    expect(readBody(entry("send"), JSON.stringify({ definition: {}, sidecarVersion: "x" })).ok).toBe(false);
    expect(entry("send").limit).toBe(262_144);
  });
});
