// S0 feasibility probe (throwaway, scratch only): does the governed pipeline run inside workerd?
import { lintSurface } from "@aestheticfunction/dspack-gen/core";
import { createGovernor, loadCompositions, recheck, pinsFor } from "../src/compositions";
import contractDoc from "../../../apps/composer/astryx-project/astryx.dspack.json";
import profileDoc from "../../../apps/composer/astryx-project/astryx.profile.json";
import sidecar from "../../../apps/composer/experimental/compositions/astryx.compositions.json";

declare const MODE: string;
const toolchain = { lint: "0.5.0", emit: "0.9.0" };
const lint = (s: unknown, c: any) => lintSurface(s as never, c as never) as any;
const VERSIONS = ["0.9.1", "1.0"] as const;
(globalThis as any).__EAGER_BRANCHES__ = MODE.includes("eager");

async function governors() {
  const out: Record<string, any> = {};
  if (MODE.includes("par")) {
    // both governors' synchronous parts (all schema compilation) run before the first await
    const ps = VERSIONS.map((v) => createGovernor({ contract: contractDoc as any, profileJson: profileDoc as any, lintSurface: lint, toolchain, messageVersion: v }));
    const gs = await Promise.all(ps);
    VERSIONS.forEach((v, i) => (out[v] = gs[i]));
    return out;
  }
  for (const v of VERSIONS) out[v] = await createGovernor({ contract: contractDoc as any, profileJson: profileDoc as any, lintSurface: lint, toolchain, messageVersion: v });
  return out;
}

async function run(govs: Record<string, any>) {
  const loaded = await loadCompositions(sidecar as any, { baseContract: contractDoc as any });
  const out: Record<string, unknown> = { usable: loaded.usable.length, loadIssues: loaded.issues };
  for (const v of VERSIONS) for (const c of loaded.usable) {
    const k = `${c.id}@${c.version}/${v}`;
    try {
      const r = await recheck(govs[v], c);
      out[k] = { ok: r.ok, scenarios: r.scenarios.map((s) => ({ id: s.id, outcome: s.outcome, matches: s.matches, stage: s.stage, rules: s.rules, reason: s.outcome === 'refused' && s.stage !== 'lint' ? String(s.reason).slice(0, 220) : undefined })), pins: r.approval?.pins ?? (await pinsFor(govs[v], c)) };
    } catch (e: any) {
      out[k] = { error: String(e?.message ?? e).slice(0, 300) };
    }
  }
  return out;
}

let startup: Record<string, any> | null = null;
let startupError: string | null = null;
let startupMs: number | null = null;
if (MODE !== "request") {
  const t = Date.now();
  try {
    startup = await governors();
    if (MODE === "startup-warm") await run(startup);
  } catch (e: any) {
    startupError = String(e?.stack ?? e).slice(0, 600);
  }
  startupMs = Date.now() - t;
}

export default {
  async fetch(_req: Request): Promise<Response> {
    let result: unknown;
    try {
      const govs = MODE === "request" ? await governors() : startup;
      if (!govs) throw new Error("no governors: startup failed");
      result = await run(govs);
    } catch (e: any) {
      result = { fatal: String(e?.stack ?? e).slice(0, 600) };
    }
    return new Response(JSON.stringify({ mode: MODE, startupError, startupMs, result }, null, 1), { headers: { "content-type": "application/json" } });
  },
};
