/**
 * S1c's small pieces, exactly: the credential format and its secrets, the constant-time comparison, the scope check,
 * the closed lists of barred and agent operations, and the drain floor's formula.
 */
import { describe, expect, it, vi } from "vitest";
import { newSecret, parseBearer, sameDigest, secretDigest } from "../src/credential";
import { AGENT_OPS, BARRIER_OPS, OPS } from "../src/internal";
import { Refusal } from "../src/refusals";
import { check, read, SCOPES } from "../src/schema";
import { DRAIN_MARGIN_MS, drainFloorMs } from "../src/toolchain";

describe("the credential format (O13)", () => {
  it("a secret is 32 random bytes, written as 43 base64url characters, never repeated", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2_000; i++) {
      const s = newSecret();
      expect(s).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(Buffer.from(s, "base64url").length).toBe(32);
      seen.add(s);
    }
    expect(seen.size).toBe(2_000);
  });

  it("the bearer header is parsed exactly, or not at all", () => {
    const id = "0123456789abcdef0123456789abcdef";
    const secret = newSecret();
    expect(parseBearer(`Bearer afc_${id}.${secret}`)).toEqual({ credentialId: id, secret });
    for (const h of [null, "", `Bearer afc_${id}.${secret}x`, `Bearer afc_${id.toUpperCase()}.${secret}`, `Bearer afc_${id}.${secret.slice(1)}=`, `Bearer afc_${id}:${secret}`, `bearer afc_${id}.${secret}`, `Bearer afc_${id}.${secret.replace(/^./, "+")}`, `Bearer  afc_${id}.${secret.slice(1)}`]) expect(parseBearer(h)).toBeNull();
  });

  it("digests are compared in constant time, with the runtime's own comparison when it has one", async () => {
    const a = await secretDigest("one");
    const b = await secretDigest("two");
    expect(sameDigest(a, a)).toBe(true);
    expect(sameDigest(a, b)).toBe(false);
    expect(sameDigest(a, a.slice(1))).toBe(false);
    expect(sameDigest(a.toUpperCase(), a)).toBe(false);
    const subtle = crypto.subtle as SubtleCrypto & { timingSafeEqual?: (p: ArrayBufferView, q: ArrayBufferView) => boolean };
    const spy = vi.fn((p: ArrayBufferView, q: ArrayBufferView) => Buffer.from(p.buffer).equals(Buffer.from(q.buffer)));
    subtle.timingSafeEqual = spy;
    try {
      expect(sameDigest(a, a)).toBe(true);
      expect(sameDigest(a, b)).toBe(false);
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      Reflect.deleteProperty(subtle, "timingSafeEqual");
    }
  });

  it("scopes are one or more distinct names from the closed set, never a wildcard", () => {
    expect(SCOPES).toEqual(["discover", "session", "act"]);
    const refused = (scopes: unknown) => {
      try {
        read({ scopes }, { scopes: check.scopes });
        return null;
      } catch (e) {
        return (e as Refusal).fields[0]!.code;
      }
    };
    expect(refused(["discover"])).toBeNull();
    expect(refused(["act", "session", "discover"])).toBeNull();
    for (const bad of [[], ["*"], ["discover", "discover"], ["discover", "session", "act", "admin"], "discover", [1]]) expect(refused(bad)).not.toBeNull();
  });
});

describe("the closed lists", () => {
  it("the barrier stops everything that creates authority, and nothing that stops it", () => {
    expect([...BARRIER_OPS].sort()).toEqual(["approve", "credential-issue", "credential-rotate", "publish", "restore", "submit", "submit-packaged", "validate"]);
    for (const op of ["withdraw", "unpublish", "credential-revoke", "revoke-role", "agent-whoami", "fence"]) expect(BARRIER_OPS).not.toContain(op);
  });

  it("an agent's credential reaches only the agent operations (S1c's whoami, S2b's execution routes and S3's read-only discovery), none of them a person's", () => {
    expect(AGENT_OPS).toEqual([
      "agent-whoami", "agent-versions", "agent-catalog", "session-open", "session-end", "surface-issue", "tool-call", "action-submit", "commitment-read", "completeness-read",
      "discovery-compositions", "discovery-reference", "discovery-tasks", "discovery-task", "mcp-standing", "mcp-completeness",
    ]);
    for (const op of AGENT_OPS) expect(OPS).toContain(op);
  });
});

describe("the drain floor's formula", () => {
  it("takes the longest lifetime and the widest tolerance of the two epochs, twice the tolerance, and the margin", () => {
    expect(DRAIN_MARGIN_MS).toBe(1_000);
    expect(drainFloorMs({ lifetimeMs: 1_000, toleranceMs: 0 }, { lifetimeMs: 1_000, toleranceMs: 0 })).toBe(2_000);
    expect(drainFloorMs({ lifetimeMs: 10_000, toleranceMs: 2_000 }, { lifetimeMs: 1_000, toleranceMs: 0 })).toBe(15_000);
    expect(drainFloorMs({ lifetimeMs: 1_000, toleranceMs: 0 }, { lifetimeMs: 10_000, toleranceMs: 2_000 })).toBe(15_000);
    expect(drainFloorMs({ lifetimeMs: 4_000, toleranceMs: 2_000 }, { lifetimeMs: 9_000, toleranceMs: 500 })).toBe(9_000 + 4_000 + 1_000);
  });
});
