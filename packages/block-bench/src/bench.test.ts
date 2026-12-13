/**
 * The bench drift test: recompute everything and compare with the committed
 * results.json. Any change to what Composer sends, to the contracts, the
 * drafts, the goldens, or the pinned dspack packages shows up here as a
 * readable diff; regenerate on purpose with
 * `pnpm --filter @dspack-studio/block-bench bench` and review it.
 *
 * The request hashes in results.json are the flag-off byte-identity oracle:
 * later phases must leave them unchanged.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { REFERENCES, a2uiGatesAllPass, computeResults, drafts, goldenPath, loadReference, type BenchResults } from "./bench";
import { renderMarkdown } from "./report";

type Json = Record<string, any>;

const committed = JSON.parse(readFileSync(fileURLToPath(new URL("../results.json", import.meta.url)), "utf8")) as BenchResults;
let fresh: BenchResults;

/** Every JSON path whose value differs, as "path: committed -> now" (first 40). */
function diffPaths(a: unknown, b: unknown, at = "$", out: string[] = []): string[] {
  if (out.length >= 40) return out;
  const isObj = (v: unknown) => v !== null && typeof v === "object";
  if (isObj(a) && isObj(b) && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const k of keys) diffPaths((a as Json)[k], (b as Json)[k], `${at}.${k}`, out);
  } else if (JSON.stringify(a) !== JSON.stringify(b)) {
    out.push(`${at}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  }
  return out;
}

beforeAll(async () => {
  fresh = await computeResults();
}, 180_000);

describe("block-bench", () => {
  it("matches the committed results.json exactly (regenerate with the bench script and review the diff)", () => {
    // Path-level diff first, so a failure names exactly what moved.
    expect(diffPaths(committed, fresh)).toEqual([]);
    expect(fresh).toEqual(committed);
  });

  it("RESULTS.md is exactly the rendered view of results.json", () => {
    const rendered = readFileSync(fileURLToPath(new URL("../RESULTS.md", import.meta.url)), "utf8");
    expect(renderMarkdown(committed)).toBe(rendered);
  });

  it("captures a hashed request for every governed context, fresh and refine, plus planning", () => {
    for (const ref of fresh.references as Json[]) {
      const intents = new Set((ref.requests.generation as Json[]).map((g) => g.intent));
      expect(intents.size).toBeGreaterThan(0);
      for (const g of ref.requests.generation as Json[]) expect(g.bodySha256).toMatch(/^[0-9a-f]{64}$/);
      expect((ref.requests.planning as Json[]).map((p) => p.kind)).toEqual(["plan", "plan", "plan", "flow-plan"]);
    }
  });

  it("every draft golden passes S1-S3, emits on both A2UI versions and json-render, and dispatches only declared actions", () => {
    for (const ref of fresh.references as Json[]) {
      for (const d of ref.drafts as Json[]) {
        const at = `${ref.reference}/${d.block}`;
        expect(d.lint, at).toEqual({ S1: "PASS", S2: "PASS", S3: "PASS" });
        expect(d.a2ui.refusal, at).toBeUndefined();
        // Every gate ran and passed at each version: a gate that never ran is not a pass (F2-BB1).
        expect(d.a2ui.gates, at).toEqual({ "0.9.1": { A1: true, A2: true, A3: true }, "1.0": { A1: true, A2: true, A3: true } });
        expect(a2uiGatesAllPass(d.a2ui.gates as Json), at).toBe(true);
        expect(d.jsonRender.J2J3, at).toBe(true);
        for (const action of d.a2ui.actions as string[]) expect(d.declaredActions, at).toContain(action);
      }
    }
  });

  it("B0's ported generation view agrees with the real generation schema", () => {
    for (const ref of fresh.references as Json[]) {
      expect(ref.parity.componentsMatch, ref.reference).toBe(true);
      expect(ref.parity.idRequiredMatch, ref.reference).toBe(true);
    }
  });

  it("states the leak table's scope and denominator explicitly", () => {
    const astryx = (fresh.references as Json[]).find((r) => r.reference === "astryx") as Json;
    expect(astryx.leak.scope).toMatch(/not hosted evidence/);
    expect(astryx.leak.summary.s3FailingRecomputed).toBe((astryx.leak.rows as Json[]).filter((r) => r.recomputed.S3 === "FAIL").length);
  });
});

describe("approval status", () => {
  it("a block is approved only when it and its sidecar both are, as the live gate holds (live/preflight.ts), and the RESULTS.md heading follows", () => {
    const ref = REFERENCES.find((r) => r.id === "astryx")!;
    const { contract, profile, sidecar } = loadReference(ref);
    const flags = (s: typeof sidecar) => drafts(ref, s, contract, profile, []).map((d) => d.provisional);
    expect(flags(sidecar).every((p) => p === false)).toBe(true);
    // A draft sidecar over approved blocks is a draft: every row of it is provisional.
    expect(flags({ ...sidecar, status: "draft" }).every((p) => p === true)).toBe(true);
    const oneDraft = { ...sidecar, blocks: sidecar.blocks.map((b, i) => (i === 0 ? { ...b, status: "draft" as const } : b)) };
    expect(flags(oneDraft)).toEqual(sidecar.blocks.flatMap((b, i) => b.examples.map(() => i === 0)));
    const heading = (rows: Json[]) => renderMarkdown({ ...committed, references: [{ ...committed.references[0], drafts: rows }] } as BenchResults);
    const rows = committed.references[0]!.drafts as Json[];
    expect(heading(rows)).toContain("### Blocks (owner-approved)");
    expect(heading(rows.map((d) => ({ ...d, provisional: true })))).toContain("### Draft blocks (provisional: drafts, not owner-approved)");
  });
});

describe("goldens", () => {
  it("one golden per example: two examples of one block with the same intent never share a file", () => {
    const signIn = { id: "blk.sign-in", intent: "structured-input" };
    const signUp = { id: "blk.sign-up", intent: "structured-input" };
    expect(goldenPath("shadcn-v3", "auth-form", signIn)).not.toBe(goldenPath("shadcn-v3", "auth-form", signUp));
  });

  it("every draft example reads its own golden", () => {
    const paths = fresh.references.flatMap((r) => (r.drafts as Json[]).map((d) => d.golden as string));
    expect(new Set(paths).size).toBe(paths.length);
  });
});
