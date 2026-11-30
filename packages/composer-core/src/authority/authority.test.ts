/**
 * S1a: the authority's shared rules in composer-core. The experimental workspace's own suites (unchanged) prove
 * that the browser behaves exactly as before on these rules. These cases prove what makes them fit for a server:
 * no approval is counted unless the caller passes it, the findings are codes, and the module touches no browser
 * or app state.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createGovernor } from "../compositions/governance";
import { recheck } from "../compositions/host";
import { loadCompositions } from "../compositions/load";
import type { CompositionDefinition } from "../compositions/schema";
import { contract, lint, profileJson, readJson, TOOLCHAIN } from "../compositions/spike/fixtures";
import * as authority from "./index";
import { approvedProtocols, approveProtocolChange, EMPTY_AUTHORITY, evaluateEligibility, protocolApproval, restoreChange, safetyIssues, withdrawalsFor, withdrawChange, type AuthorityRecord } from "./index";

const SHA = "a".repeat(64);
const c = { id: "hotel-results", version: 1 };
const apply = (r: AuthorityRecord, change: (r: AuthorityRecord) => AuthorityRecord | null) => change(r) ?? r;

describe("the packaged approval is explicit (S1a)", () => {
  it("with none passed, nothing is approved that the record does not hold", () => {
    for (const v of ["0.9.1", "1.0"] as const) expect(protocolApproval(EMPTY_AUTHORITY, c, SHA, v, null)).toEqual({ approved: false, messageVersion: v, why: "none" });
    expect(approvedProtocols(EMPTY_AUTHORITY, c, SHA, null)).toEqual([]);
  });

  it("passed, it stands in its own protocol only, at generation 0, until a withdrawal", () => {
    expect(protocolApproval(EMPTY_AUTHORITY, c, SHA, "0.9.1", "0.9.1")).toMatchObject({ approved: true, generation: 0, source: "packaged" });
    expect(protocolApproval(EMPTY_AUTHORITY, c, SHA, "1.0", "0.9.1")).toEqual({ approved: false, messageVersion: "1.0", why: "none" });
    const withdrawn = apply(EMPTY_AUTHORITY, withdrawChange(c, SHA, "packaged", "t"));
    const restored = apply(withdrawn, restoreChange(c, SHA, withdrawalsFor(withdrawn, c, SHA), undefined, "t"));
    expect(protocolApproval(restored, c, SHA, "0.9.1", "0.9.1")).toEqual({ approved: false, messageVersion: "0.9.1", why: "voided" });
  });

  it("an approval recorded by a person counts with or without it", () => {
    const r = apply(EMPTY_AUTHORITY, approveProtocolChange(c, SHA, "1.0", null, "t"));
    expect(protocolApproval(r, c, SHA, "1.0", null)).toMatchObject({ approved: true, source: "person-here" });
    expect(approvedProtocols(r, c, SHA, null)).toEqual(["1.0"]);
  });

  it("has no default: the parameter is required, and the module names no packaged protocol", () => {
    expect(protocolApproval.length).toBe(5);
    expect(approvedProtocols.length).toBe(4);
    expect(Object.keys(authority).filter((k) => /packaged/i.test(k))).toEqual([]);
  });
});

describe("findings are codes (S1a)", () => {
  async function packaged(): Promise<CompositionDefinition[]> {
    return (await loadCompositions(readJson("apps/composer/experimental/compositions/astryx.compositions.json"), { baseContract: contract() })).usable;
  }

  it("safety issues name the node and the declared input, never a value", async () => {
    const search = (await packaged()).find((d) => d.id === "hotel-search" && d.version === 1)!;
    expect(safetyIssues(search)).toEqual([{ code: "private-unmasked", node: "member-number", input: "memberNumber" }]);
  });

  it("without the packaged approval, an approved packaged version whose checks pass is not eligible: a person must approve it", async () => {
    const results = (await packaged()).find((d) => d.id === "hotel-results" && d.version === 1)!;
    const governor = await createGovernor({ contract: contract(), profileJson: profileJson(), lintSurface: lint, toolchain: TOOLCHAIN });
    const check = { definition: results, approval: (await recheck(governor, results)).approval ?? null };
    const ask = (packagedApproval: "0.9.1" | null, record: AuthorityRecord = EMPTY_AUTHORITY) =>
      evaluateEligibility({ definition: results, host: undefined, check, governor, authority: { available: true }, record, approvalGeneration: 0, promotionBlockers: [], packagedApproval });
    expect((await ask("0.9.1")).eligible).toBe(true);
    const none = await ask(null);
    expect(none.eligible).toBe(false);
    expect(none.findings).toEqual([{ kind: "protocol", why: "none", messageVersion: "0.9.1" }]);
    // A person's recorded approval makes it eligible, with no packaged approval counted.
    const approved = apply(EMPTY_AUTHORITY, approveProtocolChange(results, none.technical.compositionSha256, "0.9.1", null, "t"));
    expect((await ask(null, approved)).eligible).toBe(true);
  });
});

describe("the module is pure (S1a boundary)", () => {
  const dir = fileURLToPath(new URL(".", import.meta.url));
  const sources = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));

  it("imports only composer-core's compositions and the supported-version definition", () => {
    for (const f of sources) {
      const text = readFileSync(`${dir}${f}`, "utf8");
      const imports = [...text.matchAll(/from "([^"]+)"/g)].map((m) => m[1]!);
      for (const i of imports) expect(i, `${f} imports ${i}`).toMatch(/^(\.\/(record|safety|eligibility)|\.\.\/compositions\/[a-z-]+|@dspack-studio\/a2ui-versions)$/);
    }
  });

  it("reads no browser, storage, environment or network API", () => {
    for (const f of sources) {
      const code = readFileSync(`${dir}${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(code, f).not.toMatch(/\b(indexedDB|localStorage|sessionStorage|BroadcastChannel|window|document|navigator|process\.env|fetch\(|XMLHttpRequest)\b/);
    }
  });
});
