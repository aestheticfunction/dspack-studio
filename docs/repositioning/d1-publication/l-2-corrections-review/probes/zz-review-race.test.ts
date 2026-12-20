/**
 * L-2 targeted review only (not part of any suite). The interleaving of withdrawal.test.ts's "through the authority, the
 * same interleaving keeps both…" (a test and code that L-2 does not touch), repeated: which of the two concurrent
 * withdrawals takes generation 1, and whether both are always kept. REVIEW_RACE_N sets the repetitions.
 */
import { describe, expect, it } from "vitest";
import { memoryAuthority, sharedMemory } from "./authority";
import { checkVersion, governorFor, hostFor, loadLibrary } from "./runtime";
import type { KeyValueStore } from "./storage";
import { withdrawApproval } from "./withdrawal";

process.env.NEXT_PUBLIC_COMPOSER_TOOLCHAIN ??= JSON.stringify({ lint: "0.0.0-test", emit: "0.0.0-test", runtime: "test" });
function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe("REVIEW: the order of two concurrent withdrawals", () => {
  it("counts which withdrawal takes generation 1", async () => {
    const n = Number(process.env.REVIEW_RACE_N ?? 300);
    const governor = await governorFor();
    const seen: Record<string, number> = {};
    let bothKept = 0;
    for (let i = 0; i < n; i++) {
      const store = memory();
      const loaded = await loadLibrary(store);
      const v1 = loaded.library.get("hotel-results", 1)!;
      const search = loaded.library.get("hotel-search", 1)!;
      const host = await hostFor(governor, await checkVersion(governor, v1, store));
      const searchHost = await hostFor(governor, await checkVersion(governor, search, store));
      const shared = sharedMemory();
      const [a, b] = await Promise.all([
        withdrawApproval({ definition: search, host: searchHost, authority: memoryAuthority(shared), origin: "packaged" }),
        withdrawApproval({ definition: v1, host, authority: memoryAuthority(shared), origin: "packaged" }),
      ]);
      const order = shared.record.withdrawn.map((w) => `${w.composition}@${w.generation}`).sort().join(",");
      seen[order] = (seen[order] ?? 0) + 1;
      if (a.ok && b.ok && shared.record.withdrawn.length === 2 && shared.record.generation === 2) bothKept++;
    }
    console.log(`REVIEW-RACE n=${n} bothKept=${bothKept} orders=${JSON.stringify(seen)}`);
    expect(bothKept).toBe(n);
  }, 900_000);
});
