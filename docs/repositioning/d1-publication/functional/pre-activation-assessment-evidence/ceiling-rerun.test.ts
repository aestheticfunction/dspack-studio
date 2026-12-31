// Scratch: what the accepted harness does when an arm is run again after its stage stopped at the ceiling. The stub answers; nothing leaves this process.
import { mkdtempSync, readFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { it } from "vitest";
import { ARMS } from "../../../../../packages/block-bench/live/benchmark/plan"; import { runArm, stageDir } from "../../../../../packages/block-bench/live/benchmark/run"; import { stubWorker } from "../../../../../packages/block-bench/live/benchmark/stub"; import { loadReference } from "../../../../../packages/block-bench/live/references";
it("ceiling, then again", async () => {
  const root = mkdtempSync(join(tmpdir(), "ceil-")); const reference = await loadReference("astryx"); let sent = 0; const stub = stubWorker({ reference, model: ARMS.H0.model });
  const fetchImpl = (async (...a: Parameters<typeof fetch>) => (sent++, stub(...a))) as typeof fetch;
  for (let i = 1; i <= 4; i++) { const before = sent; const r = await runArm({ stage: "a", arm: "H0", root, repetitions: 1, capUsd: 0.4, baseUrl: "https://stub.invalid", fetchImpl, synthetic: true, spacingMs: 0, sleep: async () => undefined, log: () => undefined, reference }); console.log(`run ${i}: requests sent ${sent - before}, stopped ${r.stopped?.reason ?? "no"}, committed ${r.usd.toFixed(4)} of 0.4`); }
  console.log(readFileSync(join(stageDir(root, "a"), "builds.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.kind === "build" && l.outcome === "interrupted").map((l) => l.build).join(" "));
}, 120000);
